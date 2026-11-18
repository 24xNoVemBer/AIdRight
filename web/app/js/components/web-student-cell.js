import { el } from "./dom.js";
import { createIcon } from "./icons.js";

const CELL_CONFIG = {
  notyet: { icon: "minus", size: 12 },
  active: { icon: "dot", size: 12 },
  pass: { icon: "check", size: 12 },
  fail: { icon: "warning", size: 13 },
};

/**
 * Web/StudentCell (Figma: 75:106 — ô trạng thái học viên trên web giảng viên D4)
 * Variants: state = notyet | active | pass | fail
 * Quy tắc màu Spec 5.4: "Chưa đạt" trên web dùng vàng (status-warning), không dùng đỏ.
 */
export function createWebStudentCell(props = {}) {
  const { name = "", statusText, state = "notyet", onClick = null } = props;

  if (!statusText) {
    throw new Error("Web/StudentCell yêu cầu truyền statusText.");
  }

  const normalizedState = CELL_CONFIG[state] ? state : "notyet";
  const cfg = CELL_CONFIG[normalizedState];
  const classes = `web-student-cell web-student-cell--${normalizedState}`;

  const children = [
    name ? el("span", {}, name) : null,
    el("span", { className: "web-student-cell__status" }, [
      createIcon(cfg.icon, { size: cfg.size }),
      el("span", {}, statusText),
    ]),
  ];

  if (onClick) {
    return el(
      "button",
      {
        type: "button",
        className: classes,
        dataset: { state: normalizedState },
        onClick,
      },
      children
    );
  }

  return el(
    "div",
    {
      className: classes,
      dataset: { state: normalizedState },
    },
    children
  );
}
