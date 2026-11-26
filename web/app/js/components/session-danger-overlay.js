import { el } from "./dom.js";
import { createIcon } from "./icons.js";

/**
 * Session/DangerOverlay (Figma: 75:54 — phủ đỏ toàn màn dưới thanh trên khi gặp lỗi nguy hiểm)
 */
export function createSessionDangerOverlay(props = {}) {
  const {
    badgeLabel = "LỖI NGUY HIỂM",
    command,
    reason = "",
    note = "",
    audioPlaying = false,
    interactive = true,
    hidden = false,
  } = props;

  if (!hidden && !command) {
    throw new Error("Session/DangerOverlay yêu cầu truyền command khi hiển thị.");
  }

  const liveAttrs = interactive
    ? {
        role: "alert",
        "aria-live": audioPlaying ? "off" : "assertive",
        "aria-atomic": "true",
      }
    : {
        role: "region",
        "aria-label": badgeLabel,
      };

  return el(
    "div",
    {
      className: "session-danger-overlay",
      hidden: Boolean(hidden),
      ...liveAttrs,
    },
    hidden
      ? []
      : [
          el("div", { className: "session-danger-overlay__badge" }, [
            createIcon("cross", { size: 20 }),
            el("span", {}, badgeLabel),
          ]),
          el("p", { className: "session-danger-overlay__command" }, command),
          reason
            ? el("p", { className: "session-danger-overlay__reason" }, reason)
            : null,
          note
            ? el("p", { className: "session-danger-overlay__note" }, note)
            : null,
        ]
  );
}
