import { el, svgEl } from "./dom.js";

const STATE_RING_COLOR = {
  measuring: "var(--color-session-seg-active)",
  ok: "var(--color-status-correct)",
  slow: "var(--color-status-warning)",
  fast: "var(--color-status-warning)",
};

/**
 * Session/RateRing (Figma: 75:32 — vòng nhịp trung tâm 164px trên B6)
 * Variants: state = measuring | ok | slow | fast
 * Nhận trạng thái qua thuộc tính, không đọc camera, không bao giờ hiện số lần ép.
 */
export function createSessionRateRing(props = {}) {
  const {
    state = "measuring",
    bpm = null,
    unitLabel = "lần/phút",
    measuringSymbol = "…",
    ariaLabel = "",
  } = props;

  const normalizedState = STATE_RING_COLOR[state] ? state : "measuring";
  const hasBpm =
    normalizedState !== "measuring" &&
    typeof bpm === "number" &&
    Number.isFinite(bpm);
  const displayValue = hasBpm ? String(Math.round(bpm)) : measuringSymbol;

  let computedAria = ariaLabel;
  if (!computedAria) {
    if (!hasBpm) {
      computedAria = "Đang đo nhịp ép tim";
    } else if (normalizedState === "ok") {
      computedAria = `Nhịp ép tim hiện tại: ${displayValue} lần mỗi phút, đúng nhịp`;
    } else if (normalizedState === "slow") {
      computedAria = `Nhịp ép tim hiện tại: ${displayValue} lần mỗi phút, nhịp chậm`;
    } else {
      computedAria = `Nhịp ép tim hiện tại: ${displayValue} lần mỗi phút, nhịp nhanh`;
    }
  }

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
              stroke: STATE_RING_COLOR[normalizedState],
              "stroke-width": "12",
            }),
          ]
        ),
        el(
          "span",
          {
            className: hasBpm ? "rate-gauge__value tnum" : "rate-gauge__value",
          },
          displayValue
        ),
      ]),
      el(
        "span",
        { className: "rate-gauge__unit", "aria-hidden": "true" },
        unitLabel
      ),
    ]
  );
}
