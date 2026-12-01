import { el } from "./dom.js";

/**
 * Session/ProgressSeg (Figma: 189:22)
 * Variants: state = done | current | todo
 * Quy tắc bắt buộc AGENTS.md: tuyệt đối không có chữ trên đoạn tiến độ.
 */
export function createSessionProgressSeg(props = {}) {
  const { state = "todo", standalone = false } = props;

  const classes = ["session-progress__seg"];
  if (state === "done") {
    classes.push("session-progress__seg--done");
  } else if (state === "current" || state === "active") {
    classes.push("session-progress__seg--active");
  }
  if (standalone) {
    classes.push("session-progress-seg-demo");
  }

  const normalized =
    state === "done"
      ? "done"
      : state === "current" || state === "active"
      ? "current"
      : "todo";

  return el("div", {
    className: classes.join(" "),
    dataset: { state: normalized },
  });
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

  let segStates;
  if (neutral) {
    // Cấp 3: viền tĩnh 6 px / 5 đoạn trung tính, không lộ bước (I-OWN-4)
    segStates = Array.from({ length: 5 }, () => "todo");
  } else if (Array.isArray(segments) && segments.length > 0) {
    segStates = segments;
  } else {
    const count = total > 0 ? total : 5;
    const doneCount =
      typeof completed === "number" ? completed : Math.max(0, current - 1);
    segStates = Array.from({ length: count }, (_, idx) => {
      if (idx < doneCount) {
        return "done";
      }
      if (idx === doneCount && current <= count) {
        return "current";
      }
      return "todo";
    });
  }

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

  return el(
    "div",
    {
      className: classes.join(" "),
      role: "progressbar",
      "aria-label": label,
      "aria-valuenow": current,
      "aria-valuemin": 1,
      "aria-valuemax": segStates.length,
      "aria-valuetext": valueText || null,
    },
    segStates.map((st) => createSessionProgressSeg({ state: st }))
  );
}
