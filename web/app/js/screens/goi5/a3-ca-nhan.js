// A3 Cá nhân (390 × 844 · Figma 77:295)
// Chỉ làm 4 dòng Đợt 1; bỏ dòng "Vào lớp bằng mã riêng" (thuộc Đ2 theo ghi chú Figma 77:333 & A4 77:485).

import { el, createIcon } from "../../components/index.js";
import { createAppTabBar } from "./helpers.js";

const PERSONAL_MENU_ITEMS = Object.freeze([
  {
    id: "a3-1-cai-dat",
    title: "Cài đặt phiên tập",
    subtitle: "Âm lượng, tiếng bíp, khung xương",
  },
  {
    id: "a3-2-quyen-rieng-tu",
    title: "Quyền riêng tư",
    subtitle: "Video, dữ liệu gửi về lớp",
  },
  {
    id: "a3-4-mo-tram",
    title: "Mở chế độ trạm",
    subtitle: "Dành cho giảng viên",
  },
  {
    id: "a3-3-tro-giup",
    title: "Trợ giúp & an toàn",
    subtitle: "Hướng dẫn, gọi 115, báo lỗi",
  },
]);

export function render(ctx) {
  const rows = PERSONAL_MENU_ITEMS.map((item) =>
    el("li", {}, [
      el(
        "button",
        {
          type: "button",
          className: "goi5-row-btn goi5-row-btn--tall",
          dataset: { target: item.id },
          onClick: () => ctx.go(item.id),
        },
        [
          el("span", { className: "goi5-row-btn__body" }, [
            el("span", { className: "goi5-row-btn__title" }, item.title),
            el("span", { className: "goi5-row-btn__subtitle" }, item.subtitle),
          ]),
          createIcon("chevron-right", {
            size: 20,
            className: "goi5-row-btn__chevron",
          }),
        ]
      ),
    ])
  );

  const mainEl = el(
    "main",
    { className: "app-scroll goi5-tab-scroll", id: "main-content" },
    [
      el("h1", { className: "goi5-page-title" }, "Cá nhân"),
      el("ul", { className: "goi5-menu-list" }, rows),
    ]
  );

  return el("div", { className: "app-frame", dataset: { state: "mac-dinh" } }, [
    mainEl,
    createAppTabBar("canhan", ctx.go),
  ]);
}

export default {
  id: "a3-ca-nhan",
  orientation: "portrait",
  render,
};
