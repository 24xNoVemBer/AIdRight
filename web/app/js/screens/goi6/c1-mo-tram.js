/**
 * Màn C1 — Mở trạm: Quét QR, Chọn trạm + PIN, QR hết hạn (dọc 390×844).
 * Figma: 82:6 (quet-qr) · 82:16 (chon-tram-pin) · 82:47 (qr-het-han).
 *
 * Hành vi:
 * - Quét QR bằng camera sau (`facingMode: "environment"`) nếu trình duyệt có `BarcodeDetector`.
 * - Nếu không có `BarcodeDetector` (hoặc mở camera lỗi), hiển thị ô nhập mã lớp thủ công.
 * - Mã QR hết hạn -> hiển thị nguyên văn "Mã QR đã hết hạn" & "Xin mã mới từ giảng viên rồi quét lại.".
 * - Chọn trạm 1..6 -> mỗi trạm có tiếng bíp riêng (Bíp A..F), âm lượng mặc định thấp; đặt PIN 4 chữ số.
 */

import { el } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { createInput } from "../../components/input.js";
import { createStatusChip } from "../../components/status-chip.js";
import { GOI6_COPY, STATION_CLASSES } from "../../fixtures/goi6.js";
import {
  getStationBeepConfig,
  openStationSession,
  verifyStationQr,
} from "./station-api.js";
import {
  createBackNavButton,
  ensureGoi6Stylesheet,
  isStaticStatePreview,
  playStationBeep,
} from "./shared.js";

const VALID_STATES = ["quet-qr", "chon-tram-pin", "qr-het-han"];

export async function render(ctx) {
  const { params = {}, store, go } = ctx || {};
  const doc = globalThis.document;
  await ensureGoi6Stylesheet(doc);

  const isStatic = isStaticStatePreview(params, VALID_STATES);
  let activeState = VALID_STATES.includes(params.state) ? params.state : "quet-qr";

  const initialClassKey =
    params.classKey && STATION_CLASSES[params.classKey] ? params.classKey : "ctd-07-tap";
  let scannedClassKey = initialClassKey;
  let scannedClassInfo = STATION_CLASSES[initialClassKey];

  let selectedStation = Math.max(
    1,
    Math.min(6, Number(params.station) || scannedClassInfo.defaultStationNumber || 2)
  );
  let pinValue = String(params.pin || "");
  let pinError = "";
  let manualCodeValue = String(params.code || "");
  let manualCodeError = "";

  let destroyed = false;
  let mediaStream = null;
  let detectTimer = null;
  let cameraFailed = false;

  const frame = el("section", {
    className: "app-frame",
    dataset: {
      screen: "c1-mo-tram",
      state: activeState,
    },
  });

  function stopScanner() {
    if (detectTimer !== null) {
      clearTimeout(detectTimer);
      detectTimer = null;
    }
    if (mediaStream) {
      for (const track of mediaStream.getTracks?.() || []) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      mediaStream = null;
    }
  }

  async function handleQrCandidate(rawCode) {
    const res = await verifyStationQr(rawCode);
    if (destroyed) {
      return;
    }
    if (res.ok) {
      stopScanner();
      scannedClassKey = res.classKey;
      scannedClassInfo = res.classInfo;
      selectedStation = res.classInfo.defaultStationNumber || 2;
      manualCodeError = "";
      activeState = "chon-tram-pin";
      renderBody();
      return;
    }
    if (res.reason === "expired") {
      stopScanner();
      manualCodeError = "";
      activeState = "qr-het-han";
      renderBody();
      return;
    }
    manualCodeError = res.message || GOI6_COPY.c1.qrInvalidError;
    renderBody();
  }

  async function startBarcodeScanner(videoNode) {
    const DetectorCtor = globalThis.BarcodeDetector;
    if (
      destroyed ||
      isStatic ||
      typeof DetectorCtor !== "function" ||
      !globalThis.navigator?.mediaDevices?.getUserMedia
    ) {
      return;
    }

    try {
      const detector = new DetectorCtor({ formats: ["qr_code"] });
      mediaStream = await globalThis.navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });
      if (destroyed || activeState !== "quet-qr") {
        stopScanner();
        return;
      }
      videoNode.srcObject = mediaStream;
      if (typeof videoNode.play === "function") {
        await videoNode.play().catch(() => {});
      }

      const poll = async () => {
        if (destroyed || activeState !== "quet-qr" || !mediaStream) {
          return;
        }
        try {
          const barcodes = await detector.detect(videoNode);
          if (Array.isArray(barcodes) && barcodes.length > 0 && barcodes[0]?.rawValue) {
            await handleQrCandidate(barcodes[0].rawValue);
            return;
          }
        } catch {
          // Bỏ qua khung hình chưa đọc được
        }
        if (!destroyed && activeState === "quet-qr") {
          detectTimer = setTimeout(poll, 220);
        }
      };

      detectTimer = setTimeout(poll, 220);
    } catch {
      if (!destroyed && activeState === "quet-qr") {
        cameraFailed = true;
        stopScanner();
        renderBody();
      }
    }
  }

  function buildScanView() {
    const hasBarcodeDetector =
      typeof globalThis.BarcodeDetector === "function" &&
      params.forceManual !== "1" &&
      !cameraFailed;

    const videoEl =
      hasBarcodeDetector && !isStatic
        ? el("video", {
            className: "goi6-qr-viewport__video",
            autoplay: true,
            playsinline: true,
            muted: true,
          })
        : null;

    const viewportNode = el(
      "div",
      {
        className: hasBarcodeDetector
          ? "goi6-qr-viewport"
          : "goi6-qr-viewport goi6-qr-viewport--compact",
        role: "region",
        "aria-label": GOI6_COPY.c1.scanFrameHint,
      },
      [
        videoEl,
        videoEl ? el("div", { className: "goi6-qr-viewport__scrim", "aria-hidden": "true" }) : null,
        el("div", { className: "goi6-qr-viewport__frame", "aria-hidden": "true" }),
        el("p", { className: "goi6-qr-viewport__hint" }, GOI6_COPY.c1.scanFrameHint),
      ]
    );

    let manualFormNode = null;
    if (!hasBarcodeDetector) {
      const codeInputField = createInput({
        id: "c1-manual-code-input",
        label: GOI6_COPY.c1.manualCodeLabel,
        value: manualCodeValue,
        placeholder: GOI6_COPY.c1.manualCodePlaceholder,
        error: manualCodeError,
        onInput: (ev) => {
          manualCodeValue = ev.target?.value ?? "";
        },
      });

      manualFormNode = el(
        "form",
        {
          className: "goi6-manual-code-form",
          dataset: { manualQrForm: "true" },
          onSubmit: async (ev) => {
            ev?.preventDefault?.();
            const inputNode = codeInputField.querySelector("input");
            const currentVal = inputNode ? inputNode.value : manualCodeValue;
            manualCodeValue = currentVal;
            await handleQrCandidate(currentVal);
          },
        },
        [
          codeInputField,
          createButton({
            label: GOI6_COPY.c1.manualSubmitLabel,
            kind: "primary",
            size: "lg",
            type: "submit",
          }),
        ]
      );
    }

    const bodyNode = el("main", { className: "goi6-portrait-body" }, [
      el("div", { className: "goi6-nav-row" }, [
        createBackNavButton({
          label: GOI6_COPY.c1.backLabel,
          onClick: () => go?.("a3-ca-nhan"),
        }),
      ]),
      el("h1", { className: "goi6-portrait-title" }, GOI6_COPY.c1.scanTitle),
      viewportNode,
      el("p", { className: "goi6-caption" }, GOI6_COPY.c1.scanSourceHint),
      manualFormNode,
    ]);

    if (videoEl) {
      startBarcodeScanner(videoEl);
    }

    return bodyNode;
  }

  function buildExpiredView() {
    return el("main", { className: "goi6-portrait-body" }, [
      el("div", { className: "goi6-nav-row" }, [
        createBackNavButton({
          label: GOI6_COPY.c1.backLabel,
          onClick: () => go?.("a3-ca-nhan"),
        }),
      ]),
      el("h1", { className: "goi6-portrait-title" }, GOI6_COPY.c1.scanTitle),
      el("div", { className: "clinical-panel goi6-info-card" }, [
        createStatusChip({
          status: "warn",
          label: GOI6_COPY.c1.expiredChip,
        }),
        el("p", { className: "goi6-info-card__body" }, GOI6_COPY.c1.expiredMessage),
      ]),
      el("div", { className: "goi6-portrait-actions" }, [
        createButton({
          label: GOI6_COPY.c1.rescanLabel,
          kind: "primary",
          size: "lg",
          onClick: () => {
            manualCodeValue = "";
            manualCodeError = "";
            activeState = "quet-qr";
            renderBody();
          },
        }),
      ]),
    ]);
  }

  function buildStationPinView() {
    const beep = getStationBeepConfig(selectedStation);
    const totalStations = scannedClassInfo.stationCount || 6;

    const pillButtons = Array.from({ length: totalStations }, (_, idx) => {
      const num = idx + 1;
      const isSelected = num === selectedStation;
      return el(
        "button",
        {
          type: "button",
          className: "goi6-station-pill",
          "aria-pressed": isSelected ? "true" : "false",
          "aria-label": `Trạm ${num}`,
          dataset: { stationPill: String(num) },
          onClick: () => {
            selectedStation = num;
            const nextBeep = getStationBeepConfig(num);
            playStationBeep({
              frequencyHz: nextBeep.frequencyHz,
              volumePct: nextBeep.defaultVolumePct,
            });
            renderBody();
          },
        },
        String(num)
      );
    });

    const pinInputField = createInput({
      id: "c1-station-pin-input",
      label: GOI6_COPY.c1.pinLabel,
      value: pinValue,
      placeholder: GOI6_COPY.c1.pinPlaceholder,
      type: "password",
      inputMode: "numeric",
      maxLength: 4,
      error: pinError,
      onInput: (ev) => {
        pinValue = ev.target?.value ?? "";
        if (pinError) {
          pinError = "";
        }
      },
    });

    const handleSubmitStationPin = async (ev) => {
      ev?.preventDefault?.();
      const inputEl = pinInputField.querySelector("input");
      const effectivePin = inputEl ? inputEl.value : pinValue;
      pinValue = effectivePin;

      const res = await openStationSession(store, {
        classKey: scannedClassKey,
        stationNumber: selectedStation,
        pin: effectivePin,
      });

      if (!res.ok) {
        pinError = res.error || GOI6_COPY.c1.pinInvalidError;
        renderBody();
        return;
      }

      pinError = "";
      go?.("c2-thiet-lap-tram");
    };

    return el(
      "form",
      {
        className: "goi6-portrait-body",
        onSubmit: handleSubmitStationPin,
      },
      [
        el(
          "h1",
          { className: "goi6-portrait-title" },
          scannedClassInfo.setupHeaderTitle || "Lớp CTĐ-07 · Buổi Tập"
        ),
        el("h2", { className: "goi6-portrait-subheading" }, GOI6_COPY.c1.stationQuestion),
        el(
          "div",
          {
            className: "goi6-pill-row",
            role: "group",
            "aria-label": GOI6_COPY.c1.stationQuestion,
          },
          pillButtons
        ),
        el("div", { className: "clinical-panel goi6-info-card" }, [
          el("h3", { className: "clinical-panel__heading" }, GOI6_COPY.c1.beepCardHeading),
          el(
            "p",
            { className: "goi6-info-card__body" },
            `${beep.label}, ${GOI6_COPY.c1.beepCardBodySuffix}`
          ),
        ]),
        el("div", { className: "goi6-pin-field-wrap" }, [pinInputField]),
        el(
          "ul",
          { className: "goi6-bullet-list" },
          GOI6_COPY.c1.setupTips.map((tip) =>
            el("li", { className: "goi6-bullet-list__item" }, tip)
          )
        ),
        el("div", { className: "goi6-portrait-actions" }, [
          createButton({
            label: GOI6_COPY.c1.nextButton,
            kind: "primary",
            size: "lg",
            type: "submit",
          }),
        ]),
      ]
    );
  }

  function renderBody() {
    stopScanner();
    frame.setAttribute("data-state", activeState);

    if (activeState === "chon-tram-pin") {
      frame.replaceChildren(buildStationPinView());
      return;
    }
    if (activeState === "qr-het-han") {
      frame.replaceChildren(buildExpiredView());
      return;
    }
    frame.replaceChildren(buildScanView());
  }

  renderBody();

  frame.destroy = () => {
    destroyed = true;
    stopScanner();
  };

  return frame;
}

export default {
  id: "c1-mo-tram",
  orientation: "portrait",
  render,
};
