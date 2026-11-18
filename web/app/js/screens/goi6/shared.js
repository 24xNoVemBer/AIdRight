/**
 * Các tiện ích giao diện, nạp CSS và âm thanh dùng chung cho Gói 6 (Chế độ Trạm C1–C6).
 * Không sửa tệp của Gói 0 (`tokens.css`, `components.css`, `js/components/*`) hay `js/core/router.js`.
 */

import { el, svgEl, tnum } from "../../components/dom.js";
import { createIcon } from "../../components/icons.js";
import { createStationNameTile } from "../../components/station-name-tile.js";
import { GOI6_COPY } from "../../fixtures/goi6.js";

async function injectStylesheetOnce(doc, goiTag) {
  if (!doc) {
    return;
  }
  const host = doc.head || doc.body;
  if (!host) {
    return;
  }
  if (host.querySelector(`[data-goi-css="${goiTag}"]`)) {
    return;
  }

  const link = el(
    "link",
    {
      rel: "stylesheet",
      href: `./css/screens/${goiTag}.css`,
      dataset: { goiCss: goiTag },
    },
    null,
    doc
  );

  const shouldAwaitLoad =
    typeof window !== "undefined" &&
    doc.head &&
    typeof HTMLLinkElement !== "undefined" &&
    link instanceof HTMLLinkElement;

  if (!shouldAwaitLoad) {
    host.appendChild(link);
    return;
  }

  await new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };
    link.addEventListener("load", finish);
    link.addEventListener("error", finish);
    setTimeout(finish, 300);
    host.appendChild(link);
  });
}

/**
 * Đảm bảo `css/screens/goi6.css` (và `goi4.css` khi dựng HUD C4) được nạp xong trước khi trả DOM màn hình.
 */
export async function ensureGoi6Stylesheet(doc = globalThis.document, { includeGoi4 = false } = {}) {
  if (includeGoi4) {
    await injectStylesheetOnce(doc, "goi4");
  }
  await injectStylesheetOnce(doc, "goi6");
}

/**
 * Icon mũi tên quay lại (<) nét 2.2px đồng bộ với hệ icon Gói 0.
 */
export function createChevronLeftIcon(size = 18) {
  return svgEl(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2.2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      className: "goi6-back-btn__icon",
      "aria-hidden": "true",
    },
    [svgEl("path", { d: "m15 18-6-6 6-6" })]
  );
}

/**
 * Nút quay lại ở đầu màn C1, C3 tên chưa có, C5 không phải tôi (vùng chạm >= 44×44px, không dùng glyph ‹).
 */
export function createBackNavButton({ label, ariaLabel, onClick }) {
  return el(
    "button",
    {
      type: "button",
      className: "goi6-back-btn",
      "aria-label": ariaLabel || `Quay lại ${label}`,
      onClick,
    },
    [createChevronLeftIcon(18), el("span", {}, label)]
  );
}

/**
 * Xác định màn đang mở ở chế độ xem trạng thái tĩnh (`?state=...` từ dev.html / shoot.mjs)
 * hay đang chạy luồng tương tác động.
 */
export function isStaticStatePreview(params = {}, validStates = []) {
  if (!params || !params.state) {
    return false;
  }
  if (params.live === "1" || params.fake) {
    return false;
  }
  return validStates.includes(params.state);
}

/**
 * Thẻ thông tin trạm ở cột trái C3 (`Trạm 2 · CTĐ-07` / `Bài: CPR cấp 2 · Đuối nước`).
 */
export function createStationInfoBanner({ stationNumber = 2, classCode = "CTĐ-07", assignmentText = "" }) {
  return el("div", { className: "goi6-station-banner" }, [
    el("p", { className: "goi6-station-banner__title" }, `Trạm ${stationNumber} · ${classCode}`),
    assignmentText
      ? el("p", { className: "goi6-station-banner__meta" }, assignmentText)
      : null,
  ]);
}

/**
 * Dòng trạng thái mạng và số kết quả chờ gửi ở chân cột trái C3 (`● Có mạng · 0 kết quả chờ gửi`).
 */
export function createNetworkStatusLine({ online = true, pendingCount = 0 } = {}) {
  const iconNode = online
    ? createIcon("dot", { size: 14, className: "goi6-net-status__icon" })
    : createIcon("warning", { size: 15, className: "goi6-net-status__icon" });

  return el(
    "p",
    {
      className: online ? "goi6-net-status" : "goi6-net-status goi6-net-status--offline",
      role: "status",
      "aria-live": "polite",
    },
    [
      iconNode,
      el("span", {}, [
        `${online ? GOI6_COPY.c3.onlinePrefix : GOI6_COPY.c3.offlinePrefix} · `,
        tnum(String(Math.max(0, Number(pendingCount) || 0))),
        ` ${GOI6_COPY.c3.pendingSuffix}`,
      ]),
    ]
  );
}

/**
 * Tạo ô học viên trong lưới trạm C3 / C5 dựa trên `Station/NameTile` của Gói 0.
 * Theo Figma 92:742 & 92:754 ("Người chưa có phiếu đồng ý vẫn làm bài được..."),
 * biến thể `consent-missing` vẫn cho phép bấm vào làm bài; chỉ `busy` mới khoá bấm.
 */
export function createInteractiveStationTile({ label, statusText, state = "default", onClick = null }) {
  const tile = createStationNameTile({
    name: label,
    statusText,
    state,
    onClick,
  });

  if (state === "consent-missing" && typeof onClick === "function") {
    tile.disabled = false;
    tile.removeAttribute("disabled");
    tile.addEventListener("click", onClick);
  }

  return tile;
}

/**
 * Lớp nền cảnh phòng trung tính + lớp phủ tối 74% cho màn ngang C5 / C5t trên chân máy.
 */
export function createDarkSessionBackdrop(sceneSrc = "./assets/scene/camera-room-neutral.svg") {
  return el("div", { className: "session-camera", "aria-hidden": "true" }, [
    el("img", {
      className: "session-camera__scene",
      src: sceneSrc,
      width: "844",
      height: "390",
      alt: "",
    }),
    el("div", { className: "session-camera__scrim" }),
  ]);
}

/**
 * Chuẩn hoá chuỗi tiếng Việt không dấu để tìm kiếm học viên theo chữ đầu ở C3.
 */
export function normalizeViSearch(raw) {
  return String(raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

/**
 * Phát thử tiếng bíp riêng của trạm (tần số riêng theo trạm 1..6, âm lượng mặc định thấp).
 */
export async function playStationBeep({ frequencyHz = 740, volumePct = 45 } = {}) {
  const safeVol = Math.max(0, Math.min(100, Number(volumePct ?? 45)));
  if (safeVol <= 0) {
    return false;
  }
  const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext || null;
  if (!AudioCtx) {
    return true;
  }
  try {
    const ctx = new AudioCtx();
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      await ctx.resume();
    }
    const now = ctx.currentTime || 0;
    const peakGain = Math.max(0.03, (safeVol / 100) * 0.22);

    for (const offset of [0, 0.24]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(frequencyHz, now + offset);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.16);
    }

    setTimeout(() => {
      ctx.close?.().catch?.(() => {});
    }, 480);
    return true;
  } catch {
    return false;
  }
}
