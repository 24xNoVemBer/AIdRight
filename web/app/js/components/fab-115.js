import { el, uid } from "./dom.js";
import { createIcon } from "./icons.js";
import { createDialog, openDialog } from "./dialog.js";

/**
 * Hộp xác nhận Gọi 115 (A3.3 overlay · 177:778)
 * Chỉ nút xác nhận bên trong hộp này mới là <a href="tel:115">.
 */
export function createEmergency115Dialog(props = {}) {
  const {
    id = null,
    title = "Gọi 115 ngay bây giờ?",
    description = "Chỉ gọi khi có cấp cứu thật. First AIde là công cụ luyện tập.",
    cancelLabel = "Huỷ",
    confirmLabel = "Gọi 115",
    headingTag = "h2",
    onCancel = null,
    onConfirm = null,
  } = props;

  return createDialog({
    id: id || uid("dialog-115"),
    title,
    description,
    cancelLabel,
    confirmLabel,
    confirmKind: "danger",
    confirmHref: "tel:115",
    headingTag,
    onCancel,
    onConfirm,
  });
}

/**
 * FAB/Gọi 115 (Figma: 177:774)
 * Quy tắc bắt buộc AGENTS.md:
 * - Nút tròn 64×64, nền trắng, không có chữ trên nút.
 * - Nhãn trình đọc màn hình: "Gọi 115".
 * - Bấm vào chỉ mở Dialog xác nhận, tuyệt đối không gắn tel:115 trên FAB.
 */
export function createFab115(props = {}) {
  const {
    dialog = null,
    dialogId = null,
    label = "Gọi 115",
    staticPosition = false,
    onOpen = null,
  } = props;

  const targetId = dialog ? dialog.getAttribute("id") : dialogId;
  const classes = staticPosition ? "fab-115 fab-115--static" : "fab-115";

  const btn = el(
    "button",
    {
      type: "button",
      className: classes,
      "aria-label": label,
      "aria-haspopup": "dialog",
      "aria-controls": targetId || null,
      onClick: (ev) => {
        let resolvedDialog = dialog;
        if (!resolvedDialog && targetId && globalThis.document) {
          resolvedDialog = globalThis.document.getElementById(targetId);
        }
        if (resolvedDialog) {
          openDialog(resolvedDialog);
        }
        if (onOpen) {
          onOpen(ev, resolvedDialog);
        }
      },
    },
    [createIcon("fab-115", { size: 40 })]
  );

  return btn;
}

export function createEmergency115(props = {}) {
  const dialog = props.dialog || createEmergency115Dialog(props.dialogProps || {});
  const fab = createFab115({
    ...props,
    dialog,
  });
  return { fab, dialog };
}
