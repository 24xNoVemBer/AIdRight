import { el } from "./dom.js";
import { createIcon } from "./icons.js";

const VALID_KINDS = new Set(["primary", "secondary", "text", "danger", "inverse"]);
const VALID_SIZES = new Set(["md", "lg"]);

/**
 * Button (Figma: 74:19)
 * Variants: kind = primary | secondary | text | danger | inverse, size = md | lg
 */
export function createButton(props = {}) {
  const {
    label,
    kind = "primary",
    size = "md",
    icon = null,
    iconPosition = "end",
    fullWidth = true,
    disabled = false,
    type = "button",
    href = null,
    ariaLabel = null,
    id = null,
    onClick = null,
  } = props;

  if (!label && !ariaLabel) {
    throw new Error("Button yêu cầu truyền label hoặc ariaLabel.");
  }

  const normalizedKind = VALID_KINDS.has(kind) ? kind : "primary";
  const normalizedSize = VALID_SIZES.has(size) ? size : "md";

  const classes = ["btn", `btn--${normalizedKind}`];
  if (normalizedSize === "lg") {
    classes.push("btn--lg");
  }
  if (!fullWidth) {
    classes.push("btn--inline");
  }

  const children = [];
  const iconNode =
    typeof icon === "string" ? createIcon(icon, { size: 18 }) : icon;

  if (iconNode && iconPosition === "start") {
    children.push(iconNode);
  }
  if (label) {
    children.push(el("span", {}, label));
  }
  if (iconNode && iconPosition !== "start") {
    children.push(iconNode);
  }

  if (href) {
    return el(
      "a",
      {
        id,
        className: classes.join(" "),
        href: disabled ? null : href,
        role: disabled ? "link" : null,
        "aria-disabled": disabled ? "true" : null,
        "aria-label": ariaLabel,
        dataset: { kind: normalizedKind, size: normalizedSize },
        onClick: disabled
          ? (ev) => {
              ev.preventDefault();
            }
          : onClick,
      },
      children
    );
  }

  return el(
    "button",
    {
      id,
      type,
      className: classes.join(" "),
      disabled,
      "aria-label": ariaLabel,
      dataset: { kind: normalizedKind, size: normalizedSize },
      onClick,
    },
    children
  );
}
