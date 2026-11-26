import { el, tnum } from "./dom.js";
import { createIcon } from "./icons.js";

/**
 * Session/TopBar (Figma: 75:6 — thanh trên cố định 56px trên mọi trạng thái B6)
 */
export function createSessionTopBar(props = {}) {
  const {
    contextText,
    timerPrefix = "",
    timerValue = "",
    timerText = "",
    timerAriaLabel = "",
    danger = false,
    pauseLabel = "Tạm dừng",
    headingTag = "h1",
    onPause = null,
  } = props;

  if (!contextText) {
    throw new Error("Session/TopBar yêu cầu truyền contextText.");
  }

  const timerChildren = [];
  if (timerValue) {
    if (timerPrefix) {
      timerChildren.push(`${timerPrefix} `);
    }
    timerChildren.push(tnum(timerValue));
  } else if (timerText) {
    timerChildren.push(timerText);
  }

  const classes = danger
    ? "session-topbar session-topbar--danger"
    : "session-topbar";

  return el("header", { className: classes }, [
    el(headingTag, { className: "session-topbar__context" }, contextText),
    el("div", { className: "session-topbar__right" }, [
      timerChildren.length > 0
        ? el(
            "span",
            {
              className: "session-topbar__timer",
              "aria-label": timerAriaLabel || null,
            },
            timerChildren
          )
        : null,
      el(
        "button",
        {
          type: "button",
          className: "session-pause-btn",
          "aria-label": pauseLabel,
          onClick: onPause,
        },
        [createIcon("pause", { size: 20 })]
      ),
    ]),
  ]);
}
