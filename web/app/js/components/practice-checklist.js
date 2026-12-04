import { el, svgEl } from "./dom.js";

export function renderPracticeChecklist(target, items = [], onToggle) {
  const doc = target.ownerDocument;
  const focusedIndex = Array.from(target.querySelectorAll("button")).indexOf(doc.activeElement);
  const rows = items.map(({ id, label, status }) => {
    const glyph = status === "unknown" ? svgEl("svg", {
      width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
      "stroke-width": 2, "stroke-linecap": "round",
    }, [svgEl("circle", { cx: 12, cy: 12, r: 8.5, "stroke-dasharray": "0.01 4.45" }, null, doc)], doc)
      : status === "ok" ? "✓" : "";
    const content = [
      el("span", { className: "practice__check-icon", "aria-hidden": "true" }, glyph, doc),
      el("span", {}, label, doc),
    ];
    return el("li", {
      className: `practice__check practice__check--${status}`,
      "data-check": id,
      "data-status": status,
    }, el(onToggle ? "button" : "span", {
      className: "practice__check-content",
      ...(onToggle && {
        type: "button",
        "aria-pressed": String(status === "ok"),
        onClick: () => onToggle(id),
      }),
    }, content, doc), doc);
  });

  target.hidden = rows.length === 0;
  target.replaceChildren(...rows);
  rows[focusedIndex]?.querySelector("button")?.focus({ preventScroll: true });
}
