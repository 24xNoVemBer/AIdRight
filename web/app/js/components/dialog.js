import { el, uid } from "./dom.js";
import { createButton } from "./button.js";

export function openDialog(dialogEl) {
  if (!dialogEl) {
    return;
  }
  if (typeof dialogEl.showModal === "function") {
    if (!dialogEl.open) {
      dialogEl.showModal();
    }
  } else {
    dialogEl.setAttribute("open", "");
  }
  const panel = dialogEl.querySelector(".dialog-115__panel");
  if (panel && typeof panel.focus === "function") {
    panel.focus();
  }
}

export function closeDialog(dialogEl) {
  if (!dialogEl) {
    return;
  }
  if (typeof dialogEl.close === "function") {
    if (dialogEl.open || dialogEl.hasAttribute("open")) {
      dialogEl.close();
    }
  } else {
    dialogEl.removeAttribute("open");
  }
}

/**
 * Dialog (Figma: 74:186 — kiến trúc <dialog> không padding ngoài, nền nằm ở .dialog-115__panel)
 */
export function createDialog(props = {}) {
  const {
    id = null,
    title,
    description = "",
    cancelLabel,
    confirmLabel,
    confirmKind = "primary",
    confirmHref = null,
    headingTag = "h2",
    onCancel = null,
    onConfirm = null,
  } = props;

  if (!title) {
    throw new Error("Dialog yêu cầu truyền title.");
  }
  if (!cancelLabel || !confirmLabel) {
    throw new Error("Dialog yêu cầu truyền cancelLabel và confirmLabel.");
  }

  // Chốt an toàn theo AGENTS.md: chỉ href="tel:115" trong hộp xác nhận mới được mở trình gọi
  if (confirmHref && confirmHref !== "tel:115" && confirmHref.startsWith("tel:")) {
    throw new Error("Chỉ cho phép liên kết tel:115 trong hộp thoại xác nhận.");
  }

  const dialogId = id || uid("dialog");
  const titleId = `${dialogId}-title`;
  const descId = `${dialogId}-desc`;
  const panelId = `${dialogId}-panel`;

  let dialogNode = null;

  const cancelBtn = createButton({
    label: cancelLabel,
    kind: "secondary",
    onClick: (ev) => {
      closeDialog(dialogNode);
      if (onCancel) {
        onCancel(ev);
      }
    },
  });

  const confirmBtn = createButton({
    label: confirmLabel,
    kind: confirmHref === "tel:115" ? "danger" : confirmKind,
    href: confirmHref,
    onClick: confirmHref
      ? onConfirm
      : (ev) => {
          if (onConfirm) {
            onConfirm(ev);
          }
          closeDialog(dialogNode);
        },
  });

  const panel = el(
    "div",
    {
      className: "dialog-115__panel",
      id: panelId,
      tabindex: "-1",
    },
    [
      el(headingTag, { className: "dialog-115__title", id: titleId }, title),
      description
        ? el("p", { className: "dialog-115__desc", id: descId }, description)
        : null,
      el("div", { className: "dialog-115__actions" }, [cancelBtn, confirmBtn]),
    ]
  );

  dialogNode = el(
    "dialog",
    {
      className: "dialog-115",
      id: dialogId,
      "aria-labelledby": titleId,
      "aria-describedby": description ? descId : null,
      onClick: (ev) => {
        if (ev.target === dialogNode) {
          closeDialog(dialogNode);
        }
      },
    },
    [panel]
  );

  return dialogNode;
}
