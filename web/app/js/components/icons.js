import { svgEl } from "./dom.js";

export function createIcon(name, options = {}) {
  const { size = 20, className = "", decorative = true, label = "" } = options;
  const a11y = decorative
    ? { "aria-hidden": "true" }
    : { role: "img", "aria-label": label };

  switch (name) {
    case "arrow-right":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          className,
          ...a11y,
        },
        [
          svgEl("path", { d: "M5 12h14" }),
          svgEl("path", { d: "m13 6 6 6-6 6" }),
        ]
      );

    case "chevron-right":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          className,
          ...a11y,
        },
        [svgEl("path", { d: "m9 18 6-6-6-6" })]
      );

    case "chevron-down":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          className,
          ...a11y,
        },
        [svgEl("path", { d: "m6 9 6 6 6-6" })]
      );

    case "check":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 16 16",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2.3",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          className,
          ...a11y,
        },
        [svgEl("path", { d: "M3 8.5 6.5 12 13 4.5" })]
      );

    case "session-check":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 32 32",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "3.8",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          className,
          ...a11y,
        },
        [svgEl("path", { d: "M6.5 17 13 23.5 25.5 9.5" })]
      );

    case "minus":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 16 16",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2",
          "stroke-linecap": "round",
          className,
          ...a11y,
        },
        [svgEl("path", { d: "M3.5 8h9" })]
      );

    case "cross":
    case "danger":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2.6",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          className,
          ...a11y,
        },
        [
          svgEl("path", { d: "M6 6 18 18" }),
          svgEl("path", { d: "M18 6 6 18" }),
        ]
      );

    case "warning":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 16 16",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "1.9",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          className,
          ...a11y,
        },
        [
          svgEl("path", { d: "M8 2.2 14.3 13.2H1.7L8 2.2Z" }),
          svgEl("path", { d: "M8 6.3v3.2" }),
          svgEl("circle", { cx: "8", cy: "11.5", r: "0.7", fill: "currentColor", stroke: "none" }),
        ]
      );

    case "warning-band":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 40 40",
          fill: "none",
          className,
          ...a11y,
        },
        [
          svgEl("path", {
            d: "M18.27 6.5a2 2 0 0 1 3.46 0l14.4 25A2 2 0 0 1 34.4 34.5H5.6a2 2 0 0 1-1.73-3l14.4-25Z",
            fill: "var(--color-text-primary)",
          }),
          svgEl("path", {
            d: "M20 15.5v8.5",
            stroke: "var(--color-status-warning)",
            "stroke-width": "3.2",
            "stroke-linecap": "round",
          }),
          svgEl("circle", {
            cx: "20",
            cy: "29",
            r: "2",
            fill: "var(--color-status-warning)",
          }),
        ]
      );

    case "question":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 16 16",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          className,
          ...a11y,
        },
        [
          svgEl("path", { d: "M6 5.8a2.2 2.2 0 1 1 3.2 1.9c-.8.4-1.2.9-1.2 1.8" }),
          svgEl("circle", { cx: "8", cy: "12.5", r: "0.8", fill: "currentColor", stroke: "none" }),
        ]
      );

    case "pause":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2.4",
          "stroke-linecap": "round",
          className,
          ...a11y,
        },
        [
          svgEl("path", { d: "M9 6v12" }),
          svgEl("path", { d: "M15 6v12" }),
        ]
      );

    case "history":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          className,
          ...a11y,
        },
        [
          svgEl("path", { d: "M3 12a9 9 0 1 0 3-6.7L3 8" }),
          svgEl("path", { d: "M3 3v5h5" }),
          svgEl("path", { d: "M12 7v5l3 2" }),
        ]
      );

    case "dot":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 16 16",
          fill: "none",
          className,
          ...a11y,
        },
        [svgEl("circle", { cx: "8", cy: "8", r: "4.5", fill: "currentColor" })]
      );

    case "tab-tap":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 24 24",
          fill: options.active ? "currentColor" : "none",
          stroke: "currentColor",
          "stroke-width": options.active ? "1.8" : "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          className,
          ...a11y,
        },
        [svgEl("polygon", { points: "7 5 19 12 7 19 7 5" })]
      );

    case "tab-tiendo":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          className,
          ...a11y,
        },
        [
          svgEl("path", { d: "M6 20v-6" }),
          svgEl("path", { d: "M12 20V5" }),
          svgEl("path", { d: "M18 20v-9" }),
        ]
      );

    case "tab-canhan":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          className,
          ...a11y,
        },
        [
          svgEl("circle", { cx: "12", cy: "8", r: "4" }),
          svgEl("path", { d: "M5 20a7 7 0 0 1 14 0" }),
        ]
      );

    case "fab-115":
      return svgEl(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 40 40",
          fill: "none",
          className,
          ...a11y,
        },
        [
          svgEl("path", {
            d: "M8.2 20.6C9.7 24.5 12.8 27.6 16.7 29.1L19.4 26.5C19.9 26 20.5 25.9 21.1 26.1C22.6 26.6 24.3 26.9 26 26.9C26.8 26.9 27.5 27.6 27.5 28.4V32.5C27.5 33.3 26.8 34 26 34C14.4 34 6 25.6 6 14C6 13.2 6.7 12.5 7.5 12.5H11.6C12.4 12.5 13.1 13.2 13.1 14C13.1 15.7 13.4 17.4 13.9 18.9C14.1 19.5 14 20.1 13.5 20.6L10.9 23.3",
            fill: "var(--color-status-danger)",
          }),
          svgEl("path", {
            d: "M26.8 5.5A8 8 0 0 1 32.4 19.2A8 8 0 0 1 23.6 20.9L20 22L21.1 18.4A8 8 0 0 1 26.8 5.5Z",
            fill: "var(--color-bg-card)",
            stroke: "var(--color-bg-card)",
            "stroke-width": "4.5",
            "stroke-linejoin": "round",
          }),
          svgEl("path", {
            d: "M26.8 5.5A8 8 0 0 1 32.4 19.2A8 8 0 0 1 23.6 20.9L20 22L21.1 18.4A8 8 0 0 1 26.8 5.5Z",
            fill: "var(--color-bg-card)",
            stroke: "var(--color-border-strong)",
            "stroke-width": "2",
            "stroke-linejoin": "round",
          }),
          svgEl("path", {
            d: "M26.8 10.1V16.9M23.4 13.5H30.2",
            stroke: "var(--color-status-danger)",
            "stroke-width": "2.5",
            "stroke-linecap": "round",
          }),
        ]
      );

    default:
      return svgEl("svg", { width: size, height: size, viewBox: "0 0 24 24", ...a11y });
  }
}
