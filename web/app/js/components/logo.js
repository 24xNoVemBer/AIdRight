import { el, svgEl } from "./dom.js";

/**
 * Logo (Figma: 90:238 — chữ "First AIde" với "AI" màu Cobalt thương hiệu)
 */
export function createLogo(props = {}) {
  const {
    size = "md",
    inverse = false,
    showMark = false,
    href = null,
    ariaLabel = "First AIde",
  } = props;

  const classes = ["brand-logo"];
  if (size === "sm") {
    classes.push("brand-logo--sm");
  }
  if (inverse) {
    classes.push("brand-logo--inverse");
  }

  const markNode = showMark
    ? svgEl(
        "svg",
        {
          width: size === "sm" ? 24 : 28,
          height: size === "sm" ? 24 : 28,
          viewBox: "0 0 32 32",
          fill: "none",
          "aria-hidden": "true",
        },
        [
          svgEl("rect", {
            width: "32",
            height: "32",
            rx: "8",
            fill: "var(--color-brand-cobalt)",
          }),
          svgEl("path", {
            d: "M5.5 16.5H10.5L13 10.5L16.5 21.5L19.2 14.5L21 16.5H26.5",
            stroke: "var(--color-on-brand)",
            "stroke-width": "2.4",
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
          }),
        ]
      )
    : null;

  const wordmark = el("span", { "aria-hidden": "true" }, [
    "First ",
    el("span", { className: "brand-logo__accent" }, "AI"),
    "de",
  ]);

  if (href) {
    return el(
      "a",
      { className: classes.join(" "), href, "aria-label": ariaLabel },
      [markNode, wordmark]
    );
  }

  return el(
    "span",
    { className: classes.join(" "), role: "img", "aria-label": ariaLabel },
    [markNode, wordmark]
  );
}
