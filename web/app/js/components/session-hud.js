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
 * Thực thi nghiêm ngặt AGENTS.md:
 * 1. Không tự mở camera; chỉ nhận props (hoặc dữ liệu đã ánh xạ từ hợp đồng JSON web/vision).
 * 2. Cấm tuyệt đối hiện số lần ép (compression.count) hay số hơi thổi ở mọi trạng thái.
 * 3. Giữa màn: vòng nhịp/giữ ép + MỘT lời nhắc; biểu tượng ✓ / ‖ chỉ hiện khi ok hoặc paused.
 * 4. Cảnh báo: dải hổ phách ở đáy ghi tên lỗi, lời nhắc trắng ghi cách sửa; sửa xong ẩn ngay,
 *    KHÔNG có trạng thái "đã sửa" sau cảnh báo.
 * 5. Lỗi nguy hiểm: phủ đỏ toàn màn; trạng thái "resolved" ("đã sửa") chỉ được phép sau danger.
 */
export function createSessionHud(initialProps = {}) {
  let hadDangerBeforeResolve = initialProps.status === "danger";

  const frame = el("div", { className: "session-frame" });

  function render(props) {
    const {
      mode = "cpr", // "cpr" | "bleed" | "step"
      status = "ok", // "measuring" | "ok" | "warn" | "danger" | "resolved" | "paused"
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

    // Luật AGENTS.md: trạng thái "đã sửa" (resolved) chỉ hợp lệ ngay sau lỗi nguy hiểm (danger).
    let effectiveStatus = status;
    if (status === "danger") {
      hadDangerBeforeResolve = true;
    } else if (status === "resolved") {
      if (!hadDangerBeforeResolve) {
        effectiveStatus = "ok";
      }
      hadDangerBeforeResolve = false;
    } else {
      hadDangerBeforeResolve = false;
    }

    const isDanger = effectiveStatus === "danger";
    const isWarn = effectiveStatus === "warn";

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
        state: isWarn ? "lifted" : "ok",
        elapsedText: holdElapsedText || "0:00",
        targetText: holdTargetText,
      });
    }

    // Biểu tượng cạnh lời nhắc chỉ hiện khi đúng (ok / resolved sau danger) hoặc tạm dừng (paused)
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

    const dangerOverlay = createSessionDangerOverlay({
      command: dangerCommand,
      reason: dangerReason,
      note: dangerNote,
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
