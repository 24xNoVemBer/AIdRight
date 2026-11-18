// A3.3 Trợ giúp & an toàn (390 × 844 · Figma 77:396)
// Quy tắc bắt buộc AGENTS.md & đề bài: tuyệt đối KHÔNG có nút gọi 115 nổi hay thẻ gọi 115 trên màn này.

import { el, uid, createIcon } from "../../components/index.js";
import { createBackNav } from "./helpers.js";

function createDisclosureRow({ title, lines }) {
  const panelId = uid("help-panel");
  const panelNode = el(
    "div",
    {
      id: panelId,
      className: "goi5-inline-panel",
      hidden: true,
    },
    lines.map((line) => el("p", { className: "goi5-inline-panel__text" }, line))
  );

  const btnNode = el(
    "button",
    {
      type: "button",
      className: "goi5-row-btn",
      "aria-expanded": "false",
      "aria-controls": panelId,
      onClick: () => {
        const nextOpen = panelNode.hidden;
        panelNode.hidden = !nextOpen;
        btnNode.setAttribute("aria-expanded", nextOpen ? "true" : "false");
      },
    },
    [
      el("span", { className: "goi5-row-btn__body" }, [
        el("span", { className: "goi5-row-btn__title" }, title),
      ]),
      createIcon("chevron-right", { size: 20, className: "goi5-row-btn__chevron" }),
    ]
  );

  return el("li", {}, [btnNode, panelNode]);
}

export function render(ctx) {
  const safetyRow = el("li", {}, [
    el(
      "button",
      {
        type: "button",
        className: "goi5-row-btn",
        dataset: { target: "a0-an-toan" },
        onClick: () => ctx.go("a0-an-toan"),
      },
      [
        el("span", { className: "goi5-row-btn__body" }, [
          el("span", { className: "goi5-row-btn__title" }, "Xem lại thông báo an toàn"),
        ]),
        createIcon("chevron-right", { size: 20, className: "goi5-row-btn__chevron" }),
      ]
    ),
  ]);

  const setupGuideRow = el("li", {}, [
    el(
      "button",
      {
        type: "button",
        className: "goi5-row-btn",
        dataset: { target: "b2-dat-may" },
        onClick: () => ctx.go("b2-dat-may", { state: "cpr" }),
      },
      [
        el("span", { className: "goi5-row-btn__body" }, [
          el("span", { className: "goi5-row-btn__title" }, "Hướng dẫn đặt máy"),
        ]),
        createIcon("chevron-right", { size: 20, className: "goi5-row-btn__chevron" }),
      ]
    ),
  ]);

  const faqRow = createDisclosureRow({
    title: "Câu hỏi thường gặp",
    lines: [
      "Video được xử lý ngay trên điện thoại. Không lưu và không tải lên.",
      "Tập trên gối thì app chưa đo được độ sâu ép.",
      "Đây là bản ghi luyện tập, không phải giấy xác nhận trình độ.",
    ],
  });

  const reportEmailRow = el("li", {}, [
    el(
      "a",
      {
        className: "goi5-row-btn goi5-row-btn--tall",
        href: "mailto:hotro@firstaide.vn?subject=B%C3%A1o%20l%E1%BB%97i%20First%20AIde",
      },
      [
        el("span", { className: "goi5-row-btn__body" }, [
          el("span", { className: "goi5-row-btn__title" }, "Báo lỗi qua email"),
          el("span", { className: "goi5-row-btn__subtitle" }, "Không gửi kèm video"),
        ]),
        createIcon("chevron-right", { size: 20, className: "goi5-row-btn__chevron" }),
      ]
    ),
  ]);

  const medicalSourceRow = createDisclosureRow({
    title: "Nguồn quy trình và cố vấn y tế",
    lines: [
      "Nguồn quy trình: AHA/ILCOR 2025.",
      "Nội dung chuyên môn là bản nháp, chờ cố vấn y tế duyệt.",
    ],
  });

  const mainEl = el("main", { className: "goi5-subscreen", id: "main-content" }, [
    createBackNav("Cá nhân", () => ctx.go("a3-ca-nhan")),
    el("h1", { className: "goi5-page-title" }, "Trợ giúp & an toàn"),
    el("ul", { className: "goi5-menu-list" }, [
      safetyRow,
      setupGuideRow,
      faqRow,
      reportEmailRow,
      medicalSourceRow,
    ]),
    el("p", { className: "goi5-version-note" }, "Phiên bản 0.1 (MVP)"),
  ]);

  return el("div", { className: "app-frame--scroll", dataset: { state: "mac-dinh" } }, [
    mainEl,
  ]);
}

export default {
  id: "a3-3-tro-giup",
  orientation: "portrait",
  render,
};
