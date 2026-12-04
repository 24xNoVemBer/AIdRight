import { el as createEl, svgEl } from "./dom.js";

/**
 * Render vòng nhịp theo spec 5.3 B6: số nhịp ở giữa vòng (48px) kèm "lần/phút",
 * màu viền theo vùng nhịp. Ring không có `zone` (Cấp 3, Fake cũ) giữ vòng trơn không số.
 * @param {HTMLElement} targetEl
 * @param {{ visible?: boolean, still?: boolean, grey?: boolean, tempoMs?: number | null,
 *   bpm?: number | null, zone?: "measuring" | "ok" | "slow" | "fast" } | null} ring
 * @returns {HTMLElement}
 */
export function renderPracticeRing(targetEl, ring = null) {
  const host =
    targetEl || createEl("div", { className: "practice-ring" });

  host.classList.add("practice-ring");

  if (!ring || !ring.visible) {
    host.hidden = true;
    host.classList.remove("practice-ring--still", "practice-ring--grey");
    host.removeAttribute("data-tempo");
    if (typeof host.style?.removeProperty === "function") {
      host.style.removeProperty("--tempo");
    } else if (host.style) {
      delete host.style["--tempo"];
    }
    host.replaceChildren();
    return host;
  }

  host.hidden = false;

  const hasTempo =
    !ring.still &&
    !ring.grey &&
    typeof ring.tempoMs === "number" &&
    Number.isFinite(ring.tempoMs) &&
    ring.tempoMs > 0;

  if (hasTempo) {
    const tempoVal = `${Math.round(ring.tempoMs)}ms`;
    host.classList.remove("practice-ring--still");
    host.setAttribute("data-tempo", "engine");
    if (typeof host.style?.setProperty === "function") {
      host.style.setProperty("--tempo", tempoVal);
    } else if (host.style) {
      host.style["--tempo"] = tempoVal;
    }
  } else {
    host.classList.add("practice-ring--still");
    host.setAttribute("data-tempo", "off");
    if (typeof host.style?.removeProperty === "function") {
      host.style.removeProperty("--tempo");
    } else if (host.style) {
      delete host.style["--tempo"];
    }
  }

  if (ring.grey) {
    host.classList.add("practice-ring--grey");
  } else {
    host.classList.remove("practice-ring--grey");
  }

  const svg = svgEl(
    "svg",
    {
      className: "practice-ring__svg",
      viewBox: "0 0 160 160",
      fill: "none",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
      focusable: "false",
    },
    [
      svgEl("circle", {
        className: "practice-ring__track",
        cx: "80",
        cy: "80",
        r: "62",
        "stroke-width": "6",
      }),
      svgEl("circle", {
        className: "practice-ring__inner",
        cx: "80",
        cy: "80",
        r: "50",
        "stroke-width": "2.5",
      }),
      svgEl("path", {
        className: "practice-ring__tick",
        d: "M80 9v16",
        "stroke-width": "6",
      }),
    ]
  );

  host.setAttribute("aria-hidden", "true");
  if (!ring.zone) {
    host.removeAttribute("data-zone");
    host.replaceChildren(svg);
    return host;
  }

  // Lời nhắc (role=status) đã đọc trạng thái cho trình đọc màn hình; số nhịp chỉ để nhìn.
  host.setAttribute("data-zone", ring.zone);
  const value = createEl("div", { className: "practice-ring__value" }, [
    createEl("span", { className: "practice-ring__bpm tnum" },
      typeof ring.bpm === "number" ? String(ring.bpm) : "…"),
    createEl("span", { className: "practice-ring__unit" }, "lần/phút"),
  ]);
  host.replaceChildren(svg, value);
  return host;
}
