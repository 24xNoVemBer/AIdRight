// A3.2 Quyền riêng tư & xác nhận xoá dữ liệu (390 × 844 · Figma 77:378, 91:707)

import {
  el,
  uid,
  createButton,
  createDialog,
  openDialog,
  closeDialog,
} from "../../components/index.js";
import { createBackNav } from "./helpers.js";

const PRIVACY_CARDS = Object.freeze([
  {
    title: "Video",
    body: "Video được xử lý ngay trên điện thoại. Không lưu và không tải lên.",
  },
  {
    title: "Khi tập ở trạm trong lớp",
    body: "Chỉ gửi về lớp: tên hiển thị (hoặc mã số), mã lớp và kết quả từng lượt. Không có video hay ảnh.",
  },
  {
    title: "Tham gia nghiên cứu",
    body: "Phiếu đồng ý do giảng viên quản lý. Muốn rút đồng ý, hãy báo giảng viên.",
  },
]);

export function render(ctx) {
  const isConfirmState = ctx?.params?.state === "xac-nhan-xoa";
  const dialogId = uid("dialog-clear-history");

  const statusNotice = el(
    "p",
    {
      className: "goi5-status-feedback",
      role: "status",
      hidden: true,
      dataset: { cleared: "false" },
    },
    "Đã xoá toàn bộ lịch sử trên máy."
  );

  const confirmDialog = createDialog({
    id: dialogId,
    title: "Xoá toàn bộ lịch sử?",
    description: "Không khôi phục được. Kết quả đã gửi về lớp không bị xoá.",
    cancelLabel: "Huỷ",
    confirmLabel: "Xoá",
    confirmKind: "danger",
    onConfirm: async () => {
      if (ctx?.store && typeof ctx.store.clearAll === "function") {
        await ctx.store.clearAll();
      }
      statusNotice.hidden = false;
      statusNotice.setAttribute("data-cleared", "true");
    },
  });

  const deleteTriggerBtn = createButton({
    label: "Xoá toàn bộ lịch sử trên máy",
    kind: "secondary",
    size: "lg",
    onClick: () => openDialog(confirmDialog),
  });
  deleteTriggerBtn.setAttribute("aria-haspopup", "dialog");
  deleteTriggerBtn.setAttribute("aria-controls", dialogId);

  const cardNodes = PRIVACY_CARDS.map((c) => {
    const hId = uid("privacy-card");
    return el(
      "section",
      { className: "goi5-info-card", "aria-labelledby": hId },
      [
        el("h2", { className: "goi5-info-card__title", id: hId }, c.title),
        el("p", { className: "goi5-info-card__body" }, c.body),
      ]
    );
  });

  const mainEl = el("main", { className: "goi5-subscreen", id: "main-content" }, [
    createBackNav("Cá nhân", () => ctx.go("a3-ca-nhan")),
    el("h1", { className: "goi5-page-title" }, "Quyền riêng tư"),
    ...cardNodes,
    statusNotice,
    el("div", { className: "goi5-footer-action" }, [deleteTriggerBtn]),
  ]);

  const rootNode = el(
    "div",
    {
      className: "app-frame--scroll",
      dataset: { state: isConfirmState ? "xac-nhan-xoa" : "mac-dinh" },
    },
    [mainEl, confirmDialog]
  );

  let openTimer = null;
  if (isConfirmState) {
    if (typeof HTMLDialogElement === "undefined") {
      openDialog(confirmDialog);
    } else {
      openTimer = setTimeout(() => {
        openTimer = null;
        if (confirmDialog.isConnected) {
          openDialog(confirmDialog);
        }
      }, 0);
    }
  }

  rootNode.destroy = () => {
    if (openTimer !== null) {
      clearTimeout(openTimer);
      openTimer = null;
    }
    closeDialog(confirmDialog);
  };

  return rootNode;
}

export default {
  id: "a3-2-quyen-rieng-tu",
  orientation: "portrait",
  render,
};
