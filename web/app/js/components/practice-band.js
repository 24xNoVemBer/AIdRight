import { el as createEl, svgEl } from "./dom.js";

function createWarningTriangleIcon() {
  return svgEl(
    "svg",
    {
      className: "practice-band__icon",
      viewBox: "0 0 24 24",
      width: 24,
      height: 24,
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
      focusable: "false",
    },
    [
      svgEl("path", { d: "M12 3.5L21.5 20h-19z" }),
      svgEl("path", { d: "M12 10v4.5" }),
      svgEl("circle", {
        cx: "12",
        cy: "17.3",
        r: "0.9",
        fill: "currentColor",
        "stroke-width": "1",
      }),
    ]
  );
}

/**
 * Render dải cảnh báo trong khe band của cột hướng dẫn (practice__coach).
 * Chỉ hiện tên lỗi viết hoa kèm biểu tượng ▲; ẩn ngay khi sửa xong (không giữ "đã sửa").
 * @param {HTMLElement} targetEl
 * @param {{ label?: string, neutral?: boolean, audioPlaying?: boolean } | null} band
 * @returns {HTMLElement}
 */
export function renderPracticeBand(targetEl, band = null) {
  const host =
    targetEl || createEl("div", { className: "practice-band" });

  host.classList.add("practice-band");

  const label = typeof band?.label === "string" ? band.label.trim() : "";
  if (!label) {
    host.hidden = true;
    host.classList.remove("practice-band--active", "practice-band--neutral");
    host.setAttribute("data-band-active", "false");
    host.removeAttribute("role");
    host.removeAttribute("aria-live");
    host.removeAttribute("aria-atomic");
    host.setAttribute("aria-hidden", "true");
    host.replaceChildren();
    return host;
  }

  host.hidden = false;
  host.removeAttribute("aria-hidden");
  host.classList.add("practice-band--active");
  host.setAttribute("data-band-active", "true");
  if (band?.neutral) {
    host.classList.add("practice-band--neutral");
  } else {
    host.classList.remove("practice-band--neutral");
  }

  host.setAttribute("role", "alert");
  host.setAttribute("aria-live", band?.audioPlaying ? "off" : "polite");
  host.setAttribute("aria-atomic", "true");

  host.replaceChildren(
    createWarningTriangleIcon(),
    createEl("span", { className: "practice-band__label" }, label)
  );
  return host;
}
