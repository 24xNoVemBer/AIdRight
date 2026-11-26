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
  } = props;

  let segStates;
  if (Array.isArray(segments) && segments.length > 0) {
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

  const classes = staticPosition
    ? "session-progress session-progress--static"
    : "session-progress";

  return el(
    "div",
    {
      className: classes,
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
