import { el, svgEl } from "./dom.js";
import { createIcon } from "./icons.js";

/**
 * Session/StatusIcon (Figma: 189:18)
 * Variants: state = ok | warn | paused
 * (+ resolved: biểu tượng rỗng hai vòng đồng tâm IC-23r3, KHÔNG phải ✓ — "Đã sửa" sau lỗi nguy hiểm)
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

  if (state === "resolved") {
    const a11yR = ariaLabel
      ? { role: "img", "aria-label": ariaLabel }
      : { "aria-hidden": "true" };
    return el(
      "span",
      {
        className: "session-prompt__badge session-prompt__badge--resolved",
        dataset: { state: "ok", glyph: "resolved" },
        ...a11yR,
      },
      [
        svgEl(
          "svg",
          {
            width: 32,
            height: 32,
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            "stroke-width": "2",
            className: "session-prompt__icon",
            "aria-hidden": "true",
          },
          [
            svgEl("circle", { cx: "12", cy: "12", r: "9" }),
            svgEl("circle", { cx: "12", cy: "12", r: "4.5" }),
          ]
        ),
      ]
    );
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
