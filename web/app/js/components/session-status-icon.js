import { el } from "./dom.js";
import { createIcon } from "./icons.js";

/**
 * Session/StatusIcon (Figma: 189:18)
 * Variants: state = ok | warn | paused
 * Lưu ý AGENTS.md: trên sân khấu trung tâm B6, chỉ dùng ok (✓) và paused (‖).
 */
export function createSessionStatusIcon(props = {}) {
  const { state = "ok", ariaLabel = "" } = props;

  let modClass = "";
  let iconName = "session-check";
  let iconSize = 32;

  if (state === "paused") {
    modClass = "session-prompt__badge--paused";
    iconName = "pause";
    iconSize = 26;
  } else if (state === "warn") {
    modClass = "session-prompt__badge--warn";
    iconName = "warning";
    iconSize = 28;
  }

  const classes = modClass
    ? `session-prompt__badge ${modClass}`
    : "session-prompt__badge";

  const a11y = ariaLabel
    ? { role: "img", "aria-label": ariaLabel }
    : { "aria-hidden": "true" };

  return el(
    "span",
    {
      className: classes,
      dataset: { state },
      ...a11y,
    },
    [createIcon(iconName, { size: iconSize, className: "session-prompt__icon" })]
  );
}
