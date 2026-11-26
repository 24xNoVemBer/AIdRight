import { el } from "./dom.js";
import { createStatusChip } from "./status-chip.js";
import { createIcon } from "./icons.js";

/**
 * ListRow/History (Figma: 74:134)
 */
export function createHistoryRow(props = {}) {
  const {
    title,
    meta = "",
    chipStatus = "ok",
    chipLabel,
    href = null,
    onClick = null,
    ariaLabel = null,
  } = props;

  if (!title) {
    throw new Error("ListRow/History yêu cầu truyền title.");
  }
  if (!chipLabel) {
    throw new Error("ListRow/History yêu cầu truyền chipLabel.");
  }

  const children = [
    el("div", { className: "history-row__body" }, [
      el("span", { className: "history-row__title" }, title),
      meta ? el("span", { className: "history-row__meta" }, meta) : null,
    ]),
    el("div", { className: "history-row__end" }, [
      createStatusChip({ status: chipStatus, label: chipLabel }),
      createIcon("chevron-right", { size: 20, className: "history-row__chevron" }),
    ]),
  ];

  if (href) {
    return el(
      "a",
      {
        className: "history-row",
        href,
        "aria-label": ariaLabel,
      },
      children
    );
  }

  return el(
    "button",
    {
      type: "button",
      className: "history-row",
      "aria-label": ariaLabel,
      onClick,
    },
    children
  );
}
