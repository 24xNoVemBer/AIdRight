import { el } from "./dom.js";

function normalizeSegState(state) {
  if (state === "done") {
    return "done";
  }
  if (state === "doing" || state === "current" || state === "active") {
    return "doing";
  }
  return "todo";
}

/**
 * Session/ProgressSeg (Figma: 189:22)
 * Variants: state = done | doing (current/active) | todo
 * Quy tắc bắt buộc AGENTS.md: tuyệt đối không có chữ trên đoạn tiến độ.
 */
export function createSessionProgressSeg(props = {}) {
  const { state = "todo", standalone = false } = props;
  const normalized = normalizeSegState(state);

  const classes = ["session-progress__seg"];
  if (normalized === "done") {
    classes.push("session-progress__seg--done");
  } else if (normalized === "doing") {
    classes.push("session-progress__seg--active", "session-progress__seg--doing");
  }
  if (standalone) {
    classes.push("session-progress-seg-demo");
  }

  return el("div", {
    className: classes.join(" "),
    dataset: { state: normalized },
  });
}

function resolveSegmentStates({
  segments = null,
  total = 5,
  current = 1,
  completed = null,
  neutral = false,
} = {}) {
  if (neutral) {
    // Cấp 3: viền tĩnh 6 px / 5 đoạn trung tính, không lộ bước (I-OWN-4)
    return Array.from({ length: 5 }, () => "todo");
  }
  if (Array.isArray(segments) && segments.length > 0) {
    return segments.map(normalizeSegState);
  }
  const count = total > 0 ? total : 5;
  const doneCount =
    typeof completed === "number" ? completed : Math.max(0, current - 1);
  return Array.from({ length: count }, (_, idx) => {
    if (idx < doneCount) {
      return "done";
    }
    if (idx === doneCount && current <= count) {
      return "doing";
    }
    return "todo";
  });
}

function resolveCurrentStep(segStates, explicitCurrent) {
  if (typeof explicitCurrent === "number" && explicitCurrent > 0) {
    return explicitCurrent;
  }
  const doingIdx = segStates.indexOf("doing");
  if (doingIdx >= 0) {
    return doingIdx + 1;
  }
  const doneCount = segStates.filter((s) => s === "done").length;
  return Math.min(segStates.length, Math.max(1, doneCount));
}

/**
 * Session/Progress (Figma: 189:23 — viền 6px toàn chiều ngang chia 5 đoạn ở mép dưới B6)
 * Quy tắc bắt buộc AGENTS.md: không có chữ hiển thị trên viền; nhãn chỉ nằm ở aria-valuetext.
 */
export function createSessionProgress(props = {}) {
  const {
    segments = null,
    total = 5,
    current = 1,
    completed = null,
    label = "Tiến độ phiên tập",
    valueText = "",
    staticPosition = false,
    neutral = false,
  } = props;

  const segStates = resolveSegmentStates({
    segments,
    total,
    current,
    completed,
    neutral,
  });

  const classes = ["session-progress"];
  if (staticPosition) {
    classes.push("session-progress--static");
  }
  if (neutral) {
    classes.push("session-progress--neutral");
    return el(
      "div",
      { className: classes.join(" "), "aria-hidden": "true" },
      segStates.map((st) => createSessionProgressSeg({ state: st }))
    );
  }

  const now = resolveCurrentStep(segStates, current);

  return el(
    "div",
    {
      className: classes.join(" "),
      role: "progressbar",
      "aria-label": label,
      "aria-valuenow": now,
      "aria-valuemin": 1,
      "aria-valuemax": segStates.length,
      "aria-valuetext": valueText || null,
    },
    segStates.map((st) => createSessionProgressSeg({ state: st }))
  );
}

/**
 * Render trực tiếp thanh tiến độ vào phần tử slot sẵn có (.practice__progress).
 * @param {HTMLElement} targetEl
 * @param {Array<string>|object} progress
 * @param {object} options
 * @returns {HTMLElement}
 */
export function renderSessionProgress(targetEl, progress = null, options = {}) {
  const host = targetEl || el("div", { className: "session-progress" });

  const cfg = Array.isArray(progress)
    ? { segments: progress, ...options }
    : { ...(progress || {}), ...options };

  const neutral = Boolean(cfg.neutral);
  const segStates = resolveSegmentStates({
    segments: cfg.segments,
    total: cfg.total ?? 5,
    current: cfg.current ?? null,
    completed: cfg.completed ?? null,
    neutral,
  });

  host.classList.add("session-progress");
  if (cfg.staticPosition) {
    host.classList.add("session-progress--static");
  } else {
    host.classList.remove("session-progress--static");
  }

  if (neutral) {
    host.classList.add("session-progress--neutral");
    host.setAttribute("aria-hidden", "true");
    host.removeAttribute("role");
    host.removeAttribute("aria-label");
    host.removeAttribute("aria-valuenow");
    host.removeAttribute("aria-valuemin");
    host.removeAttribute("aria-valuemax");
    host.removeAttribute("aria-valuetext");
  } else {
    host.classList.remove("session-progress--neutral");
    host.removeAttribute("aria-hidden");
    host.setAttribute("role", "progressbar");
    host.setAttribute("aria-label", cfg.label || "Tiến độ phiên tập");
    host.setAttribute(
      "aria-valuenow",
      String(resolveCurrentStep(segStates, cfg.current))
    );
    host.setAttribute("aria-valuemin", "1");
    host.setAttribute("aria-valuemax", String(segStates.length));
    if (cfg.valueText) {
      host.setAttribute("aria-valuetext", cfg.valueText);
    } else {
      host.removeAttribute("aria-valuetext");
    }
  }

  host.replaceChildren(
    ...segStates.map((st) => createSessionProgressSeg({ state: st }))
  );
  return host;
}

export const renderPracticeProgress = renderSessionProgress;
