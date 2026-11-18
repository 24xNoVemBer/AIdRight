import { el } from "./dom.js";
import { createSessionTopBar } from "./session-topbar.js";
import { createSessionRateRing } from "./session-rate-ring.js";
import { createSessionHoldTimer } from "./session-hold-timer.js";
import { createSessionStatusIcon } from "./session-status-icon.js";
import { createSessionStatusBand } from "./session-status-band.js";
import { createSessionDangerOverlay } from "./session-danger-overlay.js";
import { createSessionProgress } from "./session-progress.js";

/**
 * Khung lắp ghép HUD B6 (844 × 390) nhận trạng thái thuần qua thuộc tính (phục vụ Gói 4).
 * Thực thi nghiêm ngặt AGENTS.md & Spec:
 * 1. Không tự mở camera; chỉ nhận props.
 * 2. Cấm tuyệt đối hiện số lần ép (compression.count) hay số hơi thổi ở mọi trạng thái.
 * 3. Cầm máu nhấc tay (holdState === "lifted" / status === "lifted") là LỖI NGUY HIỂM:
 *    phủ đỏ toàn màn dừng phiên (Session/DangerOverlay), tuyệt đối không hiện dải hổ phách.
 * 4. Cảnh báo: dải hổ phách ở đáy ghi tên lỗi, lời nhắc trắng ghi cách sửa; sửa xong ẩn ngay,
 *    KHÔNG có trạng thái "đã sửa" sau cảnh báo.
 * 5. Lỗi nguy hiểm: phủ đỏ toàn màn; trạng thái "resolved" ("đã sửa") chỉ được phép sau danger.
 */
export function createSessionHud(initialProps = {}) {
  const isInitialBleedLifted =
    initialProps.mode === "bleed" &&
    (initialProps.holdState === "lifted" || initialProps.status === "lifted");
  let hadDangerBeforeResolve =
    initialProps.status === "danger" || isInitialBleedLifted;

  const frame = el("div", { className: "session-frame" });

  function render(props) {
    const {
      mode = "cpr", // "cpr" | "bleed" | "step"
      status = "ok", // "measuring" | "ok" | "warn" | "danger" | "resolved" | "paused" | "lifted"
      holdState = "ok", // "ok" | "lifted"
      contextText = "",
      timerPrefix = "",
      timerValue = "",
      timerText = "",
      timerAriaLabel = "",
      bpm = null,
      rateZone = null,
      holdElapsedText = "",
      holdTargetText = "",
      promptText = "",
      warningLabel = "",
      dangerCommand = "",
      dangerReason = "",
      dangerNote = "",
      dangerInteractive = true,
      progressCurrent = 1,
      progressTotal = 5,
      progressSegments = null,
      progressValueText = "",
      audioPlaying = false,
      sceneSrc = "./assets/scene/camera-room-neutral.svg",
      showCameraScene = true,
      headingTag = "h1",
      onPause = null,
    } = props;

    // Cầm máu nhấc tay bắt buộc là LỖI NGUY HIỂM (Figma 80:384), không bao giờ là cảnh báo vàng
    const isBleedLifted =
      mode === "bleed" && (holdState === "lifted" || status === "lifted");
    const requestedStatus = isBleedLifted ? "danger" : status;

    let effectiveStatus = requestedStatus;
    if (requestedStatus === "danger") {
      hadDangerBeforeResolve = true;
    } else if (requestedStatus === "resolved") {
      if (!hadDangerBeforeResolve) {
        effectiveStatus = "ok";
      }
      hadDangerBeforeResolve = false;
    } else {
      hadDangerBeforeResolve = false;
    }

    const isDanger = effectiveStatus === "danger";
    const isWarn = effectiveStatus === "warn" && !isBleedLifted;

    const cameraLayer = showCameraScene
      ? el("div", { className: "session-camera", "aria-hidden": "true" }, [
          sceneSrc
            ? el("img", {
                className: "session-camera__scene",
                src: sceneSrc,
                width: "844",
                height: "390",
                alt: "",
              })
            : null,
          el("div", { className: "session-camera__scrim" }),
        ])
      : null;

    const topBar = createSessionTopBar({
      contextText,
      timerPrefix,
      timerValue,
      timerText,
      timerAriaLabel,
      danger: isDanger,
      headingTag,
      onPause,
    });

    let gaugeNode = null;
    if (!isDanger && mode === "cpr") {
      let ringState = "ok";
      if (effectiveStatus === "measuring" || bpm === null || bpm === undefined) {
        ringState = "measuring";
      } else if (rateZone === "slow" || rateZone === "fast") {
        ringState = rateZone;
      }
      gaugeNode = createSessionRateRing({
        state: ringState,
        bpm,
      });
    } else if (!isDanger && mode === "bleed") {
      gaugeNode = createSessionHoldTimer({
        state: "ok",
        elapsedText: holdElapsedText || "0:00",
        targetText: holdTargetText,
      });
    }

    let promptBadge = null;
    if (effectiveStatus === "ok" || effectiveStatus === "resolved") {
      promptBadge = createSessionStatusIcon({ state: "ok" });
    } else if (effectiveStatus === "paused") {
      promptBadge = createSessionStatusIcon({ state: "paused" });
    }

    const stage = !isDanger
      ? el("div", { className: "session-stage" }, [
          gaugeNode,
          el("div", { className: "session-prompt" }, [
            promptBadge,
            el("p", { className: "session-prompt__text" }, promptText),
          ]),
        ])
      : null;

    const warningBand = createSessionStatusBand({
      state: isWarn ? "warn" : "ok",
      label: isWarn ? warningLabel : "",
      audioPlaying,
    });

    // Nguyên văn Figma 80:384 khi Cầm máu nhấc tay mà chưa truyền đè câu lệnh
    const resolvedDangerCommand =
      dangerCommand ||
      (isBleedLifted ? "Ép lại ngay, đừng mở khăn!" : "");
    const resolvedDangerReason =
      dangerReason ||
      (isBleedLifted ? "Máu chưa cầm thì chưa được buông tay" : "");
    const resolvedDangerNote =
      dangerNote ||
      (isBleedLifted ? "Phiên tạm dừng cho đến khi sửa xong" : "");

    const dangerOverlay = createSessionDangerOverlay({
      command: resolvedDangerCommand,
      reason: resolvedDangerReason,
      note: resolvedDangerNote,
      audioPlaying,
      interactive: dangerInteractive,
      hidden: !isDanger,
    });

    const progress = createSessionProgress({
      segments: progressSegments,
      total: progressTotal,
      current: progressCurrent,
      valueText: progressValueText,
    });

    frame.setAttribute("data-status", effectiveStatus);
    frame.replaceChildren(
      ...[
        cameraLayer,
        topBar,
        stage,
        warningBand,
        dangerOverlay,
        progress,
      ].filter(Boolean)
    );
  }

  render(initialProps);

  frame.update = (nextProps) => {
    render({ ...initialProps, ...nextProps });
    return frame;
  };

  return frame;
}
