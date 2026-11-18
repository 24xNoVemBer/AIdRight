import { el } from "./dom.js";
import { createIcon } from "./icons.js";

const STATUS_CONFIG = {
  ok: { mod: "ok", icon: "check", size: 12 },
  correct: { mod: "correct", icon: "check", size: 12 },
  warn: { mod: "warn", icon: "warning", size: 13 },
  danger: { mod: "danger", icon: "cross", size: 13 },
  unscored: { mod: "unscored", icon: "minus", size: 12 },
  unseen: { mod: "unseen", icon: "question", size: 13 },
  interrupted: { mod: "interrupted", icon: "pause", size: 13 },
};

/**
 * StatusChip (Figma: 74:133)
 * Variants: status = ok | warn | danger | unscored | unseen | interrupted
 * Luôn có ký hiệu SVG + chữ, không chỉ dựa vào màu.
 */
export function createStatusChip(props = {}) {
  const { status = "unscored", label } = props;

  if (!label) {
    throw new Error("StatusChip yêu cầu truyền label.");
  }

  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.unscored;

  return el(
    "span",
    {
      className: `status-chip status-chip--${cfg.mod}`,
      dataset: { status: status === "correct" ? "ok" : cfg.mod },
    },
    [
      createIcon(cfg.icon, { size: cfg.size }),
      el("span", {}, label),
    ]
  );
}
