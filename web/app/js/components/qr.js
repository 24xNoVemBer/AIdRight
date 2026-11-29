import { el, svgEl } from "./dom.js";

function hashCode(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function isFinderCell(r, c, n) {
  const inTopLeft = r < 7 && c < 7;
  const inTopRight = r < 7 && c >= n - 7;
  const inBottomLeft = r >= n - 7 && c < 7;
  if (!inTopLeft && !inTopRight && !inBottomLeft) {
    return null;
  }
  const lr = r < 7 ? r : r - (n - 7);
  const lc = c < 7 ? c : c - (n - 7);
  const onOuter = lr === 0 || lr === 6 || lc === 0 || lc === 6;
  const inCore = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
  return onOuter || inCore;
}

/**
 * QR (Figma: 90:21 — khung hiển thị mã QR cho chế độ trạm C1 và web giảng viên D4)
 */
export function createQR(props = {}) {
  const {
    code,
    matrix = null,
    label,
    caption = "",
    expired = false,
  } = props;

  if (!code && !matrix) {
    throw new Error("QR yêu cầu truyền code hoặc matrix.");
  }

  const gridSize = Array.isArray(matrix) && matrix.length > 0 ? matrix.length : 21;
  const seed = hashCode(String(code || "qr"));
  const rects = [];

  for (let r = 0; r < gridSize; r += 1) {
    for (let c = 0; c < gridSize; c += 1) {
      let active = false;
      if (Array.isArray(matrix)) {
        active = Boolean(matrix[r] && matrix[r][c]);
      } else {
        const finder = isFinderCell(r, c, gridSize);
        if (finder !== null) {
          active = finder;
        } else if (r === 7 || c === 7) {
          active = false;
        } else {
          const v = Math.imul(seed ^ (r * 31 + c * 17), 2654435761) >>> 0;
          active = (v & 3) === 0 || (v & 7) === 3;
        }
      }

      if (active) {
        rects.push(
          svgEl("rect", {
            x: c + (matrix ? 4 : 1),
            y: r + (matrix ? 4 : 1),
            width: 1,
            height: 1,
            rx: matrix ? 0 : 0.15,
            fill: "var(--color-text-primary)",
          })
        );
      }
    }
  }

  const aria =
    label ||
    (expired
      ? `Mã QR đã hết hạn: ${code || ""}`.trim()
      : `Mã QR kết nối trạm: ${code || ""}`.trim());

  return el(
    "div",
    {
      className: expired ? "qr-box qr-box--expired" : "qr-box",
      dataset: { expired: String(Boolean(expired)) },
    },
    [
      svgEl(
        "svg",
        {
          className: "qr-box__svg",
          viewBox: `0 0 ${gridSize + (matrix ? 8 : 2)} ${gridSize + (matrix ? 8 : 2)}`,
          style: matrix ? { backgroundColor: "var(--color-bg-card)" } : {},
          role: "img",
          "aria-label": aria,
        },
        rects
      ),
      caption ? el("span", { className: "qr-box__caption" }, caption) : null,
    ]
  );
}
