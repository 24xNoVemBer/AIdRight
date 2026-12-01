/**
 * Màn B4 — Căn chỉnh camera trước phiên tập (ngang 844×390).
 * Figma: 80:59 (chưa đạt) · 80:84 (đang khoá) · 80:109 (Cầm máu).
 *
 * Quy tắc bắt buộc:
 * - Nền: luồng camera thật (lật gương) + lớp tối 74%; khi chụp ảnh / ?fake=1 dùng camera-room-neutral.svg + 74%.
 * - CPR: mở camera trước, chạy createVision(), đo độ sáng khung hình; đủ 3 điều kiện liên tục 2s thì khoá rồi sang B5.
 * - Câu nhắc sửa tư thế đọc bằng giọng nói (speechSynthesis, vi-VN nếu có) mỗi 6 giây.
 * - Cầm máu: dựng giao diện, điều kiện để người tập tự xác nhận.
 */

import { el } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { createIcon } from "../../components/icons.js";
import { createSessionTopBar } from "../../components/session-topbar.js";
import { createSetupCondition } from "../../components/setup-condition.js";
import { B4_CAN_CHINH_FIXTURES } from "../../fixtures/goi3.js";
import {
  createSessionCameraBackdrop,
  isStaticStatePreview,
  pickSessionFlowParams,
  speakVietnamese,
  stopSpeaking,
} from "./shared.js";
import {
  createCprAlignmentTracker,
  createFakeVisionSession,
  createVideoBrightnessMeter,
  getCprPropCopy,
  wrapSharedVisionHandle,
} from "./alignment-logic.js";

const VALID_STATES = ["chua-dat", "dang-khoa", "cam-mau"];

export function render(ctx) {
  const { params = {}, store, go, back } = ctx;
  const isFake =
    params.fake !== undefined &&
    params.fake !== null &&
    String(params.fake).trim() !== "" &&
    params.fake !== false &&
    params.fake !== "0" &&
    params.fake !== "false";
  const isStatic = !isFake && isStaticStatePreview(params, VALID_STATES);
  const moduleKey =
    params.state === "cam-mau" || params.module === "cam-mau" ? "cam-mau" : "cpr";
  const propKey =
    params.prop || store?.getProfile?.()?.lastProp?.[moduleKey] || "goi";

  let destroyed = false;
  let forwardingVision = false;
  let lockAdvanceTimer = null;
  let ownedVisionHandle = null;

  const settings = store?.getSettings?.() || { voiceVolume: 80 };

  const initialFixtureKey = VALID_STATES.includes(params.state)
    ? params.state
    : moduleKey === "cam-mau"
      ? "cam-mau"
      : "chua-dat";
  const baseSpec = B4_CAN_CHINH_FIXTURES[initialFixtureKey];

  let viewState = {
    contextText: baseSpec.contextText,
    timerText: baseSpec.timerText,
    locked: Boolean(baseSpec.locked),
    frameLabel:
      !isStatic && moduleKey === "cpr"
        ? getCprPropCopy(propKey).frameBox
        : baseSpec.frameLabel,
    privacyLabel: baseSpec.privacyLabel,
    conditions: baseSpec.conditions.map((c) => ({ ...c })),
    prompt: baseSpec.prompt,
  };

  if (!isStatic && moduleKey === "cpr" && propKey !== "goi") {
    viewState.conditions = viewState.conditions.map((c) =>
      c.id === "prop" ? { ...c, label: getCprPropCopy(propKey).inFrameMet } : c
    );
  }

  const frame = el("section", {
    className: "session-frame goi3-session",
    "data-v2-mode": "practice",
    dataset: {
      screen: "b4-can-chinh",
      state: initialFixtureKey,
      locked: String(viewState.locked),
    },
    "aria-labelledby": "b4-topbar-heading",
  });

  let backdropNode = createSessionCameraBackdrop();
  const topBarNode = createSessionTopBar({
    contextText: viewState.contextText,
    timerText: viewState.timerText,
    onPause: () => {
      forwardingVision = false;
      back();
    },
  });
  const h1El = topBarNode.querySelector(".session-topbar__context");
  if (h1El) {
    h1El.id = "b4-topbar-heading";
  }

  const targetLabelEl = el(
    "span",
    { className: "goi3-align-target__label" },
    viewState.frameLabel
  );
  const targetBoxEl = el(
    "div",
    {
      className: viewState.locked
        ? "goi3-align-target goi3-align-target--locked"
        : "goi3-align-target",
    },
    [targetLabelEl]
  );

  const previewBoxEl = el("div", { className: "goi3-align-box" }, [
    targetBoxEl,
    el("p", { className: "goi3-align-box__caption" }, viewState.privacyLabel),
  ]);

  const conditionsListEl = el("div", { className: "goi3-condition-list" });
  const promptEl = el("p", {
    className: "goi3-align-prompt",
    "aria-live": "polite",
  });
  const bleedActionWrap = el("div", { className: "goi3-bleed-actions" });

  const rightPanelEl = el("div", { className: "goi3-align-panel" }, [
    conditionsListEl,
    promptEl,
    bleedActionWrap,
  ]);

  const mainStageEl = el("main", { className: "goi3-b4-main" }, [
    previewBoxEl,
    rightPanelEl,
  ]);

  frame.appendChild(backdropNode);
  frame.appendChild(topBarNode);
  frame.appendChild(mainStageEl);

  function advanceToB5() {
    if (destroyed) {
      return;
    }
    forwardingVision = true;
    go(
      "b5-muc-tieu",
      pickSessionFlowParams(params, {
        module: moduleKey,
        prop: propKey,
      })
    );
  }

  function confirmBleedAndAdvance() {
    if (destroyed || viewState.locked) {
      return;
    }
    viewState = {
      ...viewState,
      locked: true,
      conditions: viewState.conditions.map((c) => ({
        ...c,
        met: true,
        label: c.metLabel || c.label,
      })),
      prompt: B4_CAN_CHINH_FIXTURES["cam-mau"].lockedPrompt,
    };
    syncAlignmentDom();
    const delayMs = isFake || params.fast === "1" ? 80 : 450;
    lockAdvanceTimer = setTimeout(advanceToB5, delayMs);
  }

  function syncAlignmentDom() {
    frame.setAttribute("data-locked", String(viewState.locked));
    targetLabelEl.textContent = viewState.frameLabel;
    targetBoxEl.setAttribute(
      "class",
      viewState.locked
        ? "goi3-align-target goi3-align-target--locked"
        : "goi3-align-target"
    );

    const conditionNodes = viewState.conditions.map((cond, index) => {
      const chip = createSetupCondition({
        met: cond.met,
        label: cond.label,
      });

      if (moduleKey === "cam-mau") {
        return el(
          "button",
          {
            type: "button",
            className: "goi3-condition-btn",
            "aria-pressed": cond.met ? "true" : "false",
            onClick: () => {
              const nextMet = !cond.met;
              viewState.conditions[index] = {
                ...cond,
                met: nextMet,
                label: nextMet
                  ? cond.metLabel || cond.label
                  : cond.unmetLabel || cond.label,
              };
              const allMet = viewState.conditions.every((c) => c.met);
              if (allMet) {
                confirmBleedAndAdvance();
              } else {
                viewState.locked = false;
                viewState.prompt = B4_CAN_CHINH_FIXTURES["cam-mau"].prompt;
                syncAlignmentDom();
              }
            },
          },
          [chip]
        );
      }

      return chip;
    });

    conditionsListEl.replaceChildren(...conditionNodes);

    if (viewState.locked) {
      promptEl.setAttribute("class", "goi3-align-prompt goi3-align-prompt--locked");
      promptEl.replaceChildren(
        createIcon("check", { size: 20, className: "goi3-align-prompt__check" }),
        el("span", {}, viewState.prompt)
      );
    } else {
      promptEl.setAttribute("class", "goi3-align-prompt");
      promptEl.replaceChildren(el("span", {}, viewState.prompt));
    }

    if (!isStatic && moduleKey === "cam-mau" && !viewState.locked) {
      bleedActionWrap.replaceChildren(
        createButton({
          label: B4_CAN_CHINH_FIXTURES["cam-mau"].confirmLabel,
          kind: "inverse",
          fullWidth: false,
          onClick: () => confirmBleedAndAdvance(),
        })
      );
    } else {
      bleedActionWrap.replaceChildren();
    }
  }

  function mountVideoBackdrop(videoEl) {
    const nextBackdrop = createSessionCameraBackdrop({ videoEl });
    frame.replaceChild(nextBackdrop, backdropNode);
    backdropNode = nextBackdrop;
  }

  async function startLiveOrFakeAlignment() {
    if (destroyed) {
      return;
    }

    // 1. Luồng Cầm máu: tự xác nhận (mở camera nền nếu có, hoặc nền phòng trung tính khi fake có giá trị)
    if (moduleKey === "cam-mau") {
      if (isFake) {
        const existing = store?.getActiveVision?.();
        if (existing && (!existing.isFake || existing.video)) {
          existing.close?.();
        }
        const fakeHandle =
          existing && existing.isFake && !existing.video
            ? existing
            : createFakeVisionSession();
        ownedVisionHandle = fakeHandle;
        store?.setActiveVision?.(fakeHandle);
        return;
      }

      if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 360 } },
            audio: false,
          });
          if (destroyed) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          const videoEl = globalThis.document.createElement("video");
          videoEl.srcObject = stream;
          videoEl.muted = true;
          videoEl.playsInline = true;
          await videoEl.play().catch(() => {});
          mountVideoBackdrop(videoEl);

          const camOnlyHandle = wrapSharedVisionHandle({
            rawVision: {
              meter: { reset() {}, resetCount() {} },
              process() {
                return null;
              },
              async restart() {},
              async attach() {},
              stop() {},
              close() {},
            },
            video: videoEl,
            stream,
            isFake: false,
          });
          ownedVisionHandle = camOnlyHandle;
          store?.setActiveVision?.(camOnlyHandle);
        } catch {
          // Giữ nền phòng sáng trung tính nếu máy tính không có webcam
        }
      }
      return;
    }

    // 2. Luồng CPR: đo thật 3 điều kiện liên tục 2 giây + đọc giọng nói mỗi 6 giây
    const holdMs = params.fast === "1" ? 120 : 2000;
    const tracker = createCprAlignmentTracker({
      prop: propKey,
      holdMs,
      voiceIntervalMs: 6000,
      onSpeak: (text) => {
        if (!isFake) {
          speakVietnamese(text, { volumePct: settings.voiceVolume });
        }
      },
      onLocked: (lockedSnap) => {
        if (destroyed) {
          return;
        }
        viewState = {
          ...viewState,
          locked: true,
          frameLabel: lockedSnap.frameLabel,
          conditions: lockedSnap.conditions,
          prompt: lockedSnap.prompt,
        };
        syncAlignmentDom();
        const afterLockDelay = isFake || params.fast === "1" ? 80 : 450;
        lockAdvanceTimer = setTimeout(advanceToB5, afterLockDelay);
      },
    });

    if (isFake) {
      const existing = store?.getActiveVision?.();
      if (existing && (!existing.isFake || existing.video)) {
        existing.close?.();
      }
      const fakeHandle =
        existing && existing.isFake && !existing.video
          ? existing
          : createFakeVisionSession({
              unmetDurationMs: params.fast === "1" ? 30 : 220,
            });
      ownedVisionHandle = fakeHandle;
      store?.setActiveVision?.(fakeHandle);

      fakeHandle.setOnFrame((msg) => {
        if (destroyed || tracker.isLocked()) {
          return;
        }
        const snap = tracker.update(msg, { brightness: 130 });
        if (!snap.locked) {
          viewState = {
            ...viewState,
            locked: false,
            frameLabel: snap.frameLabel,
            conditions: snap.conditions,
            prompt: snap.prompt,
          };
          syncAlignmentDom();
        }
      });
      return;
    }

    // Mở camera trước + khởi chạy MediaPipe Pose thật từ web/vision/pose.js
    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        throw new Error("Thiết bị không hỗ trợ camera trên trình duyệt.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 360 },
        },
        audio: false,
      });

      if (destroyed) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      await store?.updateProfile?.({ cameraPermission: "granted" });

      const videoEl = globalThis.document.createElement("video");
      videoEl.srcObject = stream;
      videoEl.muted = true;
      videoEl.playsInline = true;
      await videoEl.play();

      if (destroyed) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      mountVideoBackdrop(videoEl);

      const measureBrightness = createVideoBrightnessMeter();
      const { createVision } = await import("../../../../vision/pose.js");

      let sharedHandle = null;
      const rawVision = await createVision({
        model: "full",
        onFrame: (msg) => {
          if (sharedHandle) {
            sharedHandle._emitFrame(msg);
          }
        },
      });

      if (destroyed) {
        rawVision.close();
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      sharedHandle = wrapSharedVisionHandle({
        rawVision,
        video: videoEl,
        stream,
        isFake: false,
      });
      ownedVisionHandle = sharedHandle;
      store?.setActiveVision?.(sharedHandle);

      sharedHandle.setOnFrame((msg) => {
        if (destroyed || tracker.isLocked()) {
          return;
        }
        const brightness = measureBrightness(videoEl);
        const snap = tracker.update(msg, { brightness });
        if (!snap.locked) {
          viewState = {
            ...viewState,
            locked: false,
            frameLabel: snap.frameLabel,
            conditions: snap.conditions,
            prompt: snap.prompt,
          };
          syncAlignmentDom();
        }
      });

      await sharedHandle.attach(videoEl);
    } catch (err) {
      if (destroyed) {
        return;
      }
      if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
        await store?.updateProfile?.({ cameraPermission: "denied" });
        const ua = String(globalThis.navigator?.userAgent || "");
        const deniedState = /iPhone|iPad|iPod/i.test(ua)
          ? "tu-choi-ios"
          : "tu-choi-android";
        go("a0c-quyen-camera", { state: deniedState });
        return;
      }
      viewState = {
        ...viewState,
        locked: false,
        prompt: "Chưa có quyền camera",
      };
      syncAlignmentDom();
    }
  }

  syncAlignmentDom();

  if (!isStatic) {
    queueMicrotask(() => {
      startLiveOrFakeAlignment();
    });
  }

  frame.destroy = () => {
    destroyed = true;
    stopSpeaking();
    if (lockAdvanceTimer !== null) {
      clearTimeout(lockAdvanceTimer);
      lockAdvanceTimer = null;
    }
    if (ownedVisionHandle) {
      ownedVisionHandle.setOnFrame(null);
      if (!forwardingVision) {
        ownedVisionHandle.close();
        store?.clearActiveVision?.();
      }
    }
  };

  return frame;
}

export default {
  id: "b4-can-chinh",
  orientation: "landscape",
  render,
};
