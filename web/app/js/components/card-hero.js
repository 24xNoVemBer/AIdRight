import { el, tnum, uid } from "./dom.js";
import { createButton } from "./button.js";
import { createProgressBar } from "./progress-bar.js";
import { createIcon } from "./icons.js";

const VALID_TYPES = new Set(["new", "continue", "review"]);

/**
 * Card/Hero (Figma: 74:50 — hi-fi chốt: .ready-panel)
 * Quy tắc bắt buộc: không có eyebrow phía trên tiêu đề; dòng phụ đặt ngay dưới tiêu đề.
 */
export function createHeroCard(props = {}) {
  const {
    type = "new",
    title,
    meta = "",
    progressPct = null,
    progressPrefix = "",
    progressSuffix = "",
    progressAriaLabel = "",
    previousNote = "",
    ctaLabel,
    ctaHref = null,
    onAction = null,
    headingTag = "h2",
    id = null,
  } = props;

  if (!title) {
    throw new Error("Card/Hero yêu cầu truyền title.");
  }
  if (!ctaLabel) {
    throw new Error("Card/Hero yêu cầu truyền ctaLabel.");
  }

  const normalizedType = VALID_TYPES.has(type) ? type : "new";
  const titleId = id ? `${id}-title` : uid("hero-title");

  const children = [
    el("div", { className: "ready-panel__header" }, [
      el(headingTag, { className: "ready-panel__title", id: titleId }, title),
      meta ? el("p", { className: "ready-panel__meta" }, meta) : null,
    ]),
  ];

  if (typeof progressPct === "number") {
    const labelParts = [];
    if (progressPrefix) {
      labelParts.push(`${progressPrefix} `);
    }
    labelParts.push(tnum(`${Math.round(progressPct)}%`));
    if (progressSuffix) {
      labelParts.push(` ${progressSuffix}`);
    }

    children.push(
      el("div", { className: "ready-panel__progress-group" }, [
        el("span", { className: "ready-panel__progress-label" }, labelParts),
        createProgressBar({
          value: progressPct,
          label: progressAriaLabel || title,
          surface: "brand",
        }),
      ])
    );
  }

  if (previousNote) {
    children.push(
      el("div", { className: "ready-panel__prev" }, [
        createIcon("history", { size: 16, className: "ready-panel__prev-icon" }),
        el("span", {}, previousNote),
      ])
    );
  }

  children.push(
    createButton({
      label: ctaLabel,
      kind: "inverse",
      icon: "arrow-right",
      href: ctaHref,
      onClick: onAction,
    })
  );

  return el(
    "section",
    {
      id,
      className: "ready-panel",
      "aria-labelledby": titleId,
      dataset: { type: normalizedType },
    },
    children
  );
}
