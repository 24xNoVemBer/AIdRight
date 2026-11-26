import { el } from "./dom.js";
import { createIcon } from "./icons.js";

/**
 * Setup/Condition (Figma: 75:65 — điều kiện căn chỉnh camera ở bước B4)
 * Variants: met = true | false
 */
export function createSetupCondition(props = {}) {
  const { met = false, label, surface = "dark" } = props;

  if (!label) {
    throw new Error("Setup/Condition yêu cầu truyền label.");
  }

  const isMet = Boolean(met);
  const classes = [
    "setup-condition",
    isMet ? "setup-condition--met" : "setup-condition--unmet",
  ];
  if (surface === "light") {
    classes.push("setup-condition--light");
  }

  return el(
    "div",
    {
      className: classes.join(" "),
      dataset: { met: String(isMet) },
    },
    [
      createIcon(isMet ? "check" : "cross", {
        size: 18,
        className: "setup-condition__icon",
      }),
      el("span", {}, label),
    ]
  );
}
