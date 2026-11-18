import { el } from "./dom.js";
import { createIcon } from "./icons.js";

const VALID_STATES = new Set(["done", "current", "locked"]);

/**
 * LevelPath/Step (Figma: 74:120)
 * Variants: level = 1 | 2 | 3, state = done | current | locked
 */
export function createLevelStep(props = {}) {
  const {
    level = 1,
    state = "current",
    title,
    statusText = "",
    onClick = null,
    href = null,
  } = props;

  if (!title) {
    throw new Error("LevelPath/Step yêu cầu truyền title.");
  }

  const normalizedState = VALID_STATES.has(state) ? state : "current";

  let dotContent;
  if (normalizedState === "done") {
    dotContent = createIcon("check", { size: 14 });
  } else if (normalizedState === "locked") {
    dotContent = createIcon("minus", { size: 14 });
  } else {
    dotContent = String(level);
  }

  const children = [
    el("span", { className: "level-step__dot", "aria-hidden": "true" }, dotContent),
    el("span", { className: "level-step__body" }, [
      el("span", { className: "level-step__title" }, title),
      statusText ? el("span", { className: "level-step__status" }, statusText) : null,
    ]),
  ];

  const classes = `level-step level-step--${normalizedState}`;
  const isLocked = normalizedState === "locked";
  const ariaCurrent = normalizedState === "current" ? "step" : null;

  if (href && !isLocked) {
    return el(
      "a",
      {
        className: classes,
        href,
        "aria-current": ariaCurrent,
        dataset: { level, state: normalizedState },
      },
      children
    );
  }

  if (onClick) {
    return el(
      "button",
      {
        type: "button",
        className: classes,
        disabled: isLocked,
        "aria-current": ariaCurrent,
        dataset: { level, state: normalizedState },
        onClick,
      },
      children
    );
  }

  return el(
    "div",
    {
      className: classes,
      "aria-current": ariaCurrent,
      "aria-disabled": isLocked ? "true" : null,
      dataset: { level, state: normalizedState },
    },
    children
  );
}

export function createLevelPath(props = {}) {
  const { steps = [], ariaLabel = "Lộ trình cấp độ" } = props;
  return el(
    "ol",
    { className: "level-path", "aria-label": ariaLabel },
    steps.map((step) => el("li", {}, createLevelStep(step)))
  );
}
