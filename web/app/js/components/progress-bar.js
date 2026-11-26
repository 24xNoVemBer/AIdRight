import { el } from "./dom.js";

/**
 * ProgressBar (Figma: 74:29)
 * Variants: pct = 0 | 25 | 50 | 75 | 100 (nhận mọi giá trị 0..max)
 */
export function createProgressBar(props = {}) {
  const {
    value = 0,
    max = 100,
    label = "",
    surface = "card",
    decorative = false,
  } = props;

  const safeMax = max > 0 ? max : 100;
  const clamped = Math.min(safeMax, Math.max(0, Number(value) || 0));
  const pct = Math.round((clamped / safeMax) * 100);

  const classes = ["progress-track"];
  if (surface !== "brand") {
    classes.push("progress-track--card");
  }

  const a11y = decorative
    ? { "aria-hidden": "true" }
    : {
        role: "progressbar",
        "aria-label": label || undefined,
        "aria-valuenow": clamped,
        "aria-valuemin": 0,
        "aria-valuemax": safeMax,
      };

  return el(
    "div",
    {
      className: classes.join(" "),
      dataset: { pct },
      ...a11y,
    },
    [
      el("div", {
        className: "progress-track__fill",
        style: { width: `${pct}%` },
      }),
    ]
  );
}
