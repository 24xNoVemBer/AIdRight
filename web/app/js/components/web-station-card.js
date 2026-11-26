import { el } from "./dom.js";
import { createIcon } from "./icons.js";

const STATE_ICON = {
  online: "dot",
  offline: "warning",
  pending: "history",
};

/**
 * Web/StationCard (Figma: 75:97 — thẻ trạng thái từng trạm trên web giảng viên D4)
 * Variants: state = online | offline | pending
 */
export function createWebStationCard(props = {}) {
  const { title, statusText = "", state = "online" } = props;

  if (!title) {
    throw new Error("Web/StationCard yêu cầu truyền title.");
  }

  const normalizedState = STATE_ICON[state] ? state : "online";
  const classes = ["web-station-card"];
  if (normalizedState !== "online") {
    classes.push(`web-station-card--${normalizedState}`);
  }

  return el(
    "article",
    {
      className: classes.join(" "),
      dataset: { state: normalizedState },
    },
    [
      el("h3", { className: "web-station-card__title" }, title),
      statusText
        ? el("p", { className: "web-station-card__status" }, [
            createIcon(STATE_ICON[normalizedState], {
              size: 15,
              className: "web-station-card__dot",
            }),
            el("span", {}, statusText),
          ])
        : null,
    ]
  );
}
