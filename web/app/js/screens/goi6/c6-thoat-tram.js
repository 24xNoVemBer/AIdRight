/**
 * Màn C6 — Thoát chế độ trạm bằng mã PIN giảng viên (ngang 844×390).
 * Figma:
 * - 92:941 (`mac-dinh`): nhập mã PIN giảng viên, nút "Thoát trạm" / "Ở lại"
 * - 92:955 (`con-ket-qua-chua-gui`): cảnh báo còn kết quả chưa gửi khi mất mạng,
 *   nút "Thử gửi lại" / "Vẫn thoát" (giữ kết quả trong store chờ gửi lần mở sau).
 */

import { el } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { createInput } from "../../components/input.js";
import { createStatusChip } from "../../components/status-chip.js";
import { GOI6_COPY } from "../../fixtures/goi6.js";
import {
  exitStationMode,
  getPendingStationResults,
  retrySyncPendingResults,
} from "./station-api.js";
import { ensureGoi6Stylesheet, isStaticStatePreview } from "./shared.js";

const VALID_STATES = ["mac-dinh", "con-ket-qua-chua-gui"];

export async function render(ctx) {
  const { params = {}, store, go } = ctx || {};
  const doc = globalThis.document;
  await ensureGoi6Stylesheet(doc);

  const isStatic = isStaticStatePreview(params, VALID_STATES);
  let activeState = VALID_STATES.includes(params.state) ? params.state : "mac-dinh";

  const initialPending = await getPendingStationResults(store);
  let pendingCount = isStatic ? 3 : initialPending === null ? null : initialPending.length || 3;
  let pinValue = "";
  let pinError = "";

  const frame = el("section", {
    className: "goi6-station-frame",
    dataset: {
      screen: "c6-thoat-tram",
      state: activeState,
    },
  });

  function buildPinEntryView() {
    const pinField = createInput({
      id: "c6-instructor-pin-input",
      label: GOI6_COPY.c6.pinLabel,
      value: pinValue,
      placeholder: GOI6_COPY.c6.pinPlaceholder,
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

    const exitBtn = createButton({
      label: GOI6_COPY.c6.exitButton,
      kind: "secondary",
      size: "lg",
      fullWidth: false,
      type: "submit",
    });
    exitBtn.classList.add("goi6-btn-graphite");

    const stayBtn = createButton({
      label: GOI6_COPY.c6.stayButton,
      kind: "text",
      size: "lg",
      fullWidth: false,
      onClick: () => go?.("c3-chon-ten"),
    });

    const handleSubmitPin = async (ev) => {
      ev?.preventDefault?.();
      const inputEl = pinField.querySelector("input");
      const enteredPin = inputEl ? inputEl.value : pinValue;
      pinValue = enteredPin;

      const res = await exitStationMode(store, {
        pin: enteredPin,
        forceWithPending: false,
      });

      if (res.ok) {
        pinError = "";
        go?.("a3-ca-nhan");
        return;
      }

      if (res.reason === "pending_results" || res.reason === "storage_read_failed") {
        pinError = "";
        pendingCount = res.pendingCount;
        activeState = "con-ket-qua-chua-gui";
        renderView();
        return;
      }

      pinError = res.error || GOI6_COPY.c6.pinWrongError;
      renderView();
    };

    const aside = el("aside", { className: "goi6-station-aside" }, [
      el(
        "h1",
        { className: "goi6-station-heading goi6-station-heading--top" },
        GOI6_COPY.c6.title
      ),
      el("p", { className: "goi6-station-aside-desc" }, GOI6_COPY.c6.subtitle),
    ]);

    const main = el("main", { className: "goi6-station-main" }, [
      el(
        "form",
        {
          className: "goi6-pin-exit-form",
          onSubmit: handleSubmitPin,
        },
        [
          pinField,
          el("div", { className: "goi6-action-row" }, [exitBtn, stayBtn]),
        ]
      ),
    ]);

    return [aside, main];
  }

  function buildPendingWarningView() {
    const chipLabel = `${GOI6_COPY.c6.pendingChipPrefix} ${pendingCount} ${GOI6_COPY.c6.pendingChipSuffix}`;

    const retryBtn = createButton({
      label: GOI6_COPY.c6.retrySendButton,
      kind: "primary",
      size: "lg",
      fullWidth: false,
      onClick: async () => {
        const res = await retrySyncPendingResults(store);
        if (res.ok && res.remainingCount === 0) {
          go?.("c3-chon-ten");
          return;
        }
        pendingCount = res.remainingCount ?? pendingCount;
        renderView();
      },
    });

    const forceExitBtn = createButton({
      label: GOI6_COPY.c6.forceExitButton,
      kind: "secondary",
      size: "lg",
      fullWidth: false,
      onClick: async () => {
        const res = await exitStationMode(store, {
          forceWithPending: true,
        });
        if (!res.ok && res.reason === "storage_read_failed") {
          pendingCount = null;
          renderView();
          return;
        }
        if (!res.ok && res.reason === "wrong_pin") {
          pinError = res.error || GOI6_COPY.c6.pinWrongError;
          activeState = "mac-dinh";
          renderView();
          return;
        }
        go?.("a3-ca-nhan");
      },
    });
    forceExitBtn.classList.add("goi6-btn-graphite");

    const aside = el("aside", { className: "goi6-station-aside" }, [
      el(
        "h1",
        { className: "goi6-station-heading goi6-station-heading--top" },
        GOI6_COPY.c6.title
      ),
      el("div", { className: "goi6-aside-art", "aria-hidden": "true" }, [
        el("img", {
          src: "./assets/illustrations/mat-mang.webp",
          alt: "",
          width: 220,
          height: 165,
        }),
      ]),
    ]);

    const main = el("main", { className: "goi6-station-main" }, [
      el("div", { className: "goi6-pin-exit-form" }, [
        el("div", { className: "clinical-panel goi6-pending-card" }, [
          pendingCount === null ? null : createStatusChip({
            status: "warn",
            label: chipLabel,
          }),
          el("p", { className: "goi6-pending-card__body" }, GOI6_COPY.c6.pendingBody),
        ]),
        el("div", { className: "goi6-action-row" }, [retryBtn, forceExitBtn]),
        el("p", { role: "status" }, "Liên hệ giảng viên để đối soát trên thiết bị này. Kết quả chờ vẫn được giữ."),
      ]),
    ]);

    return [aside, main];
  }

  function renderView() {
    frame.setAttribute("data-state", activeState);
    if (activeState === "con-ket-qua-chua-gui") {
      frame.replaceChildren(...buildPendingWarningView());
      return;
    }
    frame.replaceChildren(...buildPinEntryView());
  }

  renderView();

  frame.destroy = () => {};
  return frame;
}

export default {
  id: "c6-thoat-tram",
  orientation: "landscape",
  render,
};
