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
/** Cấp phiên: ưu tiên prop `level`, dự phòng đọc "Cấp N" trong contextText của engine. */
export function resolveLevel(level, contextText) {
  const n = Number(level);
  if (n === 1 || n === 2 || n === 3) {
    return n;
  }
  const m = /Cấp\s*([123])/.exec(String(contextText || ""));
  return m ? Number(m[1]) : null;
}

/** R-HUD-TYPE: lời nhắc ngắn 56, vừa 44, dài 28 (tối đa 2 dòng). */
export function promptSizeClass(text, { mediumMax = 26 } = {}) {
  const len = String(text || "").trim().length;
  if (len <= 14) {
    return "v2-hud-prompt--l";
  }
  if (len <= mediumMax) {
    return "v2-hud-prompt--m";
  }
  return "v2-hud-prompt--s";
}

export function createSessionHud(initialProps = {}) {
  const isInitialBleedLifted =
    initialProps.mode === "bleed" &&
    (initialProps.holdState === "lifted" || initialProps.status === "lifted");
  let hadDangerBeforeResolve =
    initialProps.status === "danger" || isInitialBleedLifted;

  const frame = el("div", {
    className: "session-frame",
    "data-v2-mode": "practice",
  });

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
      level = null,
    } = props;

    const resolvedLevel = resolveLevel(level, contextText);
    // Cấp 3: vỏ trung tính, không gợi ý kỹ thuật (I-OWN-4)
    const isL3 = resolvedLevel === 3;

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
    } else {
      hadDangerBeforeResolve = false;
    }

    const isDanger = effectiveStatus === "danger";
    const isWarn = effectiveStatus === "warn" && !isBleedLifted;
    // B15: dấu ✓ chỉ sau trạng thái "correct" (CPR, BPM hữu hạn, vùng nhịp ok) ở Cấp 1/2
    const isCorrect =
      !isL3 &&
      mode === "cpr" &&
      effectiveStatus === "ok" &&
      Number.isFinite(bpm) &&
      rateZone === "ok";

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
    if (isDanger) {
      // Lỗi nguy hiểm: điều khiển bất hoạt dưới lớp phủ đỏ
      topBar.setAttribute("inert", "");
    }

    let gaugeNode = null;
    if (isL3) {
      gaugeNode = null;
    } else if (!isDanger && mode === "cpr") {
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
    if (isCorrect) {
      promptBadge = createSessionStatusIcon({ state: "ok" });
    } else if (requestedStatus === "resolved" && !isL3) {
      promptBadge = createSessionStatusIcon({ state: "resolved" });
    } else if (effectiveStatus === "paused") {
      promptBadge = createSessionStatusIcon({ state: "paused" });
    }

    const stage = !isDanger
      ? el("div", { className: "session-stage" }, [
          gaugeNode,
          el("div", { className: "session-prompt" }, [
            promptBadge,
            el(
              "p",
              {
                className: `session-prompt__text ${promptSizeClass(promptText)}`,
              },
              promptText
            ),
          ]),
        ])
      : null;

    const warningBand = createSessionStatusBand({
      state: isWarn ? "warn" : "ok",
      label: isWarn ? warningLabel : "",
      audioPlaying,
      neutral: isL3,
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
      neutral: isL3,
    });

    frame.setAttribute("data-status", effectiveStatus);
    if (resolvedLevel) {
      frame.setAttribute("data-level", String(resolvedLevel));
    } else {
      frame.removeAttribute("data-level");
    }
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
