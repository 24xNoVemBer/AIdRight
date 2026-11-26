import { el, svgEl } from "./dom.js";

function frameRect(fillVar = "var(--color-brand-cobalt-subtle)") {
  return svgEl("rect", {
    x: "0.5",
    y: "0.5",
    width: "47",
    height: "47",
    rx: "11.5",
    fill: fillVar,
    stroke: "var(--color-brand-cobalt-border)",
    "stroke-width": "1",
  });
}

function buildPictogramPaths(kind) {
  switch (kind) {
    case "cpr":
      return [
        frameRect(),
        svgEl("path", {
          d: "M8.5 13.5H15.5L18.2 8.5L21.8 18.5L24.8 11.5L26.8 13.5H39.5",
          stroke: "var(--color-brand-cobalt)",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }),
        svgEl("path", {
          d: "M9 40C9 35.2 13.2 33.5 18.5 33.5H29.5C34.8 33.5 39 35.2 39 40",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }),
        svgEl("path", {
          d: "M24 36V39.5",
          stroke: "var(--color-brand-cobalt)",
          "stroke-width": "2",
          "stroke-linecap": "round",
        }),
        svgEl("path", {
          d: "M16.5 21.5L20.2 29.5H23.6L21.2 21.5",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }),
        svgEl("path", {
          d: "M31.5 21.5L27.8 29.5H24.4L26.8 21.5",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }),
        svgEl("rect", {
          x: "16.5",
          y: "29.5",
          width: "15",
          height: "4.2",
          rx: "2.1",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
        }),
      ];

    case "cầm máu":
    case "bleed":
      return [
        frameRect(),
        svgEl("path", {
          d: "M8 34H38.5C40.4 34 42 35.3 42 37C42 38.7 40.4 40 38.5 40H8",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }),
        svgEl("rect", {
          x: "17",
          y: "28",
          width: "15",
          height: "6",
          rx: "2",
          fill: "var(--color-brand-cobalt)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
        }),
        svgEl("path", {
          d: "M20.5 31H28.5",
          stroke: "var(--color-on-brand)",
          "stroke-width": "2",
          "stroke-linecap": "round",
        }),
        svgEl("path", {
          d: "M9.5 13.5L18.5 23.5H30.5C31.9 23.5 33 24.6 33 26C33 27.1 32.1 28 31 28H16.8L7 17.5",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }),
        svgEl("path", {
          d: "M11 12L6.2 16.8",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linecap": "round",
        }),
        svgEl("path", {
          d: "M35.5 10.5V19.5M32.5 16.5L35.5 19.5L38.5 16.5",
          stroke: "var(--color-brand-cobalt)",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }),
      ];

    case "mở cấp 3":
    case "unlock-level3":
      return [
        frameRect("var(--color-bg-card)"),
        svgEl("rect", {
          x: "9",
          y: "30",
          width: "8",
          height: "10",
          rx: "2",
          fill: "var(--color-brand-cobalt-subtle)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linejoin": "round",
        }),
        svgEl("rect", {
          x: "20",
          y: "23",
          width: "8",
          height: "17",
          rx: "2",
          fill: "var(--color-brand-cobalt-border)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linejoin": "round",
        }),
        svgEl("rect", {
          x: "31",
          y: "15",
          width: "8",
          height: "25",
          rx: "2",
          fill: "var(--color-brand-cobalt)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linejoin": "round",
        }),
        svgEl("path", {
          d: "M12.5 17V13.2C12.5 10.6 14.6 8.5 17.2 8.5C19.3 8.5 21.1 9.9 21.6 11.8",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linecap": "round",
        }),
        svgEl("rect", {
          x: "9.5",
          y: "17",
          width: "11",
          height: "8.5",
          rx: "2",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linejoin": "round",
        }),
        svgEl("circle", { cx: "15", cy: "21.2", r: "1.2", fill: "var(--color-brand-cobalt)" }),
      ];

    case "đặt máy":
      return [
        frameRect(),
        svgEl("rect", {
          x: "8",
          y: "13",
          width: "11",
          height: "7",
          rx: "1.8",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
        }),
        svgEl("path", {
          d: "M13.5 20V31M13.5 24L9.5 34M13.5 24L17.5 34",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }),
        svgEl("path", {
          d: "M21 15.5L39 11M21 17.5L39 29",
          stroke: "var(--color-brand-cobalt)",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-dasharray": "3 3",
        }),
        svgEl("rect", {
          x: "28",
          y: "29",
          width: "12",
          height: "6",
          rx: "3",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
        }),
      ];

    case "giọng nói":
      return [
        frameRect(),
        svgEl("path", {
          d: "M11 20H16.5L24 13.5V34.5L16.5 28H11C9.9 28 9 27.1 9 26V22C9 20.9 9.9 20 11 20Z",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linejoin": "round",
        }),
        svgEl("path", {
          d: "M29.5 18.5C31.7 20.7 31.7 27.3 29.5 29.5",
          stroke: "var(--color-brand-cobalt)",
          "stroke-width": "2",
          "stroke-linecap": "round",
        }),
        svgEl("path", {
          d: "M34.5 14C38.5 18 38.5 30 34.5 34",
          stroke: "var(--color-brand-cobalt)",
          "stroke-width": "2",
          "stroke-linecap": "round",
        }),
      ];

    case "riêng tư":
      return [
        frameRect(),
        svgEl("rect", {
          x: "14",
          y: "8",
          width: "20",
          height: "32",
          rx: "4",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
        }),
        svgEl("path", {
          d: "M21 36H27",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linecap": "round",
        }),
        svgEl("path", {
          d: "M20.5 21V18.5C20.5 16.6 22.1 15 24 15C25.9 15 27.5 16.6 27.5 18.5V21",
          stroke: "var(--color-brand-cobalt)",
          "stroke-width": "2",
          "stroke-linecap": "round",
        }),
        svgEl("rect", {
          x: "18.5",
          y: "21",
          width: "11",
          height: "8.5",
          rx: "2",
          fill: "var(--color-brand-cobalt-subtle)",
          stroke: "var(--color-brand-cobalt)",
          "stroke-width": "2",
        }),
      ];

    case "tay":
      return [
        frameRect(),
        svgEl("path", {
          d: "M24 9V18M20.5 14.5L24 18L27.5 14.5",
          stroke: "var(--color-brand-cobalt)",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }),
        svgEl("rect", {
          x: "14",
          y: "22.5",
          width: "20",
          height: "5.5",
          rx: "2.75",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
        }),
        svgEl("rect", {
          x: "12",
          y: "27",
          width: "24",
          height: "5.5",
          rx: "2.75",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
        }),
        svgEl("path", {
          d: "M9 37H39",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linecap": "round",
        }),
      ];

    case "camera":
      return [
        frameRect(),
        svgEl("path", {
          d: "M9 17.5C9 15.8 10.3 14.5 12 14.5H16.2L18.6 11.5H29.4L31.8 14.5H36C37.7 14.5 39 15.8 39 17.5V33.5C39 35.2 37.7 36.5 36 36.5H12C10.3 36.5 9 35.2 9 33.5V17.5Z",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-linejoin": "round",
        }),
        svgEl("circle", {
          cx: "24",
          cy: "25.5",
          r: "6",
          fill: "var(--color-brand-cobalt-subtle)",
          stroke: "var(--color-brand-cobalt)",
          "stroke-width": "2",
        }),
      ];

    case "xoay":
      return [
        frameRect(),
        svgEl("rect", {
          x: "11",
          y: "10",
          width: "13",
          height: "22",
          rx: "2.5",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
          "stroke-dasharray": "3 3",
        }),
        svgEl("rect", {
          x: "15",
          y: "23",
          width: "24",
          height: "14",
          rx: "2.5",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
        }),
        svgEl("path", {
          d: "M28 11.5C33 11.5 36.5 15 36.5 19.5M33.5 17L36.5 20L39.5 17",
          stroke: "var(--color-brand-cobalt)",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        }),
      ];

    case "trống":
    default:
      return [
        frameRect(),
        svgEl("rect", {
          x: "12",
          y: "10",
          width: "24",
          height: "28",
          rx: "3.5",
          fill: "var(--color-bg-card)",
          stroke: "var(--color-text-primary)",
          "stroke-width": "2",
        }),
        svgEl("path", {
          d: "M17.5 18H30.5",
          stroke: "var(--color-brand-cobalt)",
          "stroke-width": "2",
          "stroke-linecap": "round",
        }),
        svgEl("path", {
          d: "M17.5 24H27.5M17.5 30H23.5",
          stroke: "var(--color-text-muted)",
          "stroke-width": "2",
          "stroke-linecap": "round",
        }),
      ];
  }
}

/**
 * Pictogram (Figma: 90:20 + module/unlock pictograms hi-fi chốt)
 * Variants: kind = đặt máy | giọng nói | riêng tư | tay | camera | trống | xoay | cpr | cầm máu | mở cấp 3
 */
export function createPictogram(props = {}) {
  const {
    kind = "đặt máy",
    size = "md",
    label = "",
    className = "",
  } = props;

  const boxClasses = ["pictogram-box"];
  if (size === "lg" || size === 56) {
    boxClasses.push("pictogram-box--lg");
  }
  if (className) {
    boxClasses.push(className);
  }

  const a11y = label
    ? { role: "img", "aria-label": label }
    : { "aria-hidden": "true" };

  const svg = svgEl(
    "svg",
    {
      viewBox: "0 0 48 48",
      width: size === "lg" || size === 56 ? 56 : 48,
      height: size === "lg" || size === 56 ? 56 : 48,
      fill: "none",
    },
    buildPictogramPaths(kind)
  );

  return el(
    "span",
    {
      className: boxClasses.join(" "),
      dataset: { kind },
      ...a11y,
    },
    svg
  );
}
