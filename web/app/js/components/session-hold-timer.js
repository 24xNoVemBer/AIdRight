import { el, svgEl, tnum } from "./dom.js";

/**
 * Session/HoldTimer (Figma: 75:43 — vòng đếm thời gian giữ ép cho module Cầm máu)
 * Variants: state = ok | lifted
 */
export function createSessionHoldTimer(props = {}) {
  const {
    state = "ok",
    elapsedText,
    targetText = "",
    unitSuffix = "giữ ép",
    ariaLabel = "",
  } = props;

  if (!elapsedText) {
    throw new Error("Session/HoldTimer yêu cầu truyền elapsedText.");
  }

  const normalizedState = state === "lifted" ? "lifted" : "ok";
  const ringStroke =
    normalizedState === "lifted"
      ? "var(--color-status-danger)"
      : "var(--color-status-correct)";

  const unitChildren = [];
  if (targetText) {
    unitChildren.push("/ ", tnum(targetText), unitSuffix ? ` ${unitSuffix}` : "");
  } else if (unitSuffix) {
    unitChildren.push(unitSuffix);
  }

  const computedAria =
    ariaLabel ||
    (normalizedState === "lifted"
      ? `Thời gian giữ ép ${elapsedText}, đã nhấc tay`
      : `Thời gian đang giữ ép ${elapsedText}`);

  return el(
    "div",
    {
      className: "rate-gauge",
      role: "group",
      "aria-label": computedAria,
      dataset: { state: normalizedState },
    },
    [
      el("div", { className: "rate-gauge__dial", "aria-hidden": "true" }, [
        svgEl(
          "svg",
          {
            className: "rate-gauge__svg",
            viewBox: "0 0 164 164",
            fill: "none",
          },
          [
            svgEl("circle", {
              cx: "82",
              cy: "82",
              r: "80",
              fill: "var(--color-session-surface)",
            }),
            svgEl("circle", {
              cx: "82",
              cy: "82",
              r: "74",
              stroke: ringStroke,
              "stroke-width": "12",
            }),
          ]
        ),
        el(
          "span",
          { className: "rate-gauge__value rate-gauge__value--timer tnum" },
          elapsedText
        ),
      ]),
      el(
        "span",
        { className: "rate-gauge__unit", "aria-hidden": "true" },
        unitChildren
      ),
    ]
  );
}
