import { el, tnum, uid } from "./dom.js";
import { createProgressBar } from "./progress-bar.js";
import { createPictogram } from "./pictogram.js";
import { createIcon } from "./icons.js";

const VALID_STATES = new Set(["new", "progress", "done", "soon"]);

/**
 * Card/Module (Figma: 74:65 — hi-fi chốt: .module-item & .module-upcoming)
 * Variants: state = new | progress | done | soon
 */
export function createModuleCard(props = {}) {
  const {
    state = "new",
    title,
    meta = "",
    levelProgress = null,
    progressPct = null,
    pictogramKind = null,
    href = null,
    onClick = null,
    headingTag = "h3",
  } = props;

  if (!title) {
    throw new Error("Card/Module yêu cầu truyền title.");
  }

  const normalizedState = VALID_STATES.has(state) ? state : "new";

  if (normalizedState === "soon") {
    const headingId = uid("upcoming-heading");
    return el(
      "section",
      {
        className: "module-upcoming",
        "aria-labelledby": headingId,
        dataset: { state: "soon" },
      },
      [
        el(headingTag, { className: "module-upcoming__title", id: headingId }, title),
        meta ? el("p", { className: "module-upcoming__list" }, meta) : null,
      ]
    );
  }

  const metaChildren = [];
  if (normalizedState === "done") {
    metaChildren.push(createIcon("check", { size: 14 }));
    metaChildren.push(el("span", {}, meta));
  } else if (levelProgress && typeof progressPct === "number") {
    metaChildren.push("Cấp ", tnum(levelProgress), " · ", tnum(`${Math.round(progressPct)}%`));
  } else if (meta) {
    metaChildren.push(meta);
  }

  const bodyChildren = [
    el("span", { className: "module-item__title" }, title),
    metaChildren.length > 0
      ? el(
          "span",
          {
            className:
              normalizedState === "done"
                ? "module-item__meta module-item__meta--done"
                : "module-item__meta",
          },
          metaChildren
        )
      : null,
  ];

  if (normalizedState === "progress" && typeof progressPct === "number") {
    bodyChildren.push(
      createProgressBar({
        value: progressPct,
        surface: "card",
        decorative: true,
      })
    );
  }

  const content = [
    pictogramKind
      ? createPictogram({
          kind: pictogramKind,
          className: "module-item__pictogram",
        })
      : null,
    el("div", { className: "module-item__body" }, bodyChildren),
    createIcon("chevron-right", { size: 20, className: "module-item__chevron" }),
  ];

  if (href) {
    return el(
      "a",
      {
        className: "module-item",
        href,
        dataset: { state: normalizedState },
      },
      content
    );
  }

  return el(
    "button",
    {
      type: "button",
      className: "module-item",
      dataset: { state: normalizedState },
      onClick,
    },
    content
  );
}
