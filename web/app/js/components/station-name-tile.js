import { el } from "./dom.js";
import { createIcon } from "./icons.js";

const VALID_STATES = new Set(["default", "done", "busy", "consent-missing"]);

/**
 * Station/NameTile (Figma: 75:78 — ô tên hoặc mã học sinh trong lưới trạm C3)
 * Variants: state = default | done | busy | consent-missing
 */
export function createStationNameTile(props = {}) {
  const {
    name,
    statusText = "",
    state = "default",
    onClick = null,
  } = props;

  if (!name) {
    throw new Error("Station/NameTile yêu cầu truyền name.");
  }

  const normalizedState = VALID_STATES.has(state) ? state : "default";
  const isDisabled =
    normalizedState === "busy" || normalizedState === "consent-missing";

  const classes = ["station-tile"];
  if (normalizedState !== "default") {
    classes.push(`station-tile--${normalizedState}`);
  }

  const statusChildren = [];
  if (normalizedState === "done") {
    statusChildren.push(createIcon("check", { size: 13 }));
  }
  if (statusText) {
    statusChildren.push(el("span", {}, statusText));
  }

  return el(
    "button",
    {
      type: "button",
      className: classes.join(" "),
      disabled: isDisabled,
      dataset: { state: normalizedState },
      onClick: isDisabled ? null : onClick,
    },
    [
      el("span", { className: "station-tile__name" }, name),
      statusChildren.length > 0
        ? el("span", { className: "station-tile__status" }, statusChildren)
        : null,
    ]
  );
}
