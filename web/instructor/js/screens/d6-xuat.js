/**
 * Màn D6 Xuất (Figma: 83:902).
 * Tạo và tải file CSV thật trên trình duyệt cho:
 * 1. Bản ghi luyện tập (hồ sơ Thông tư 19) — nút "Tải Excel cả lớp".
 * 2. Dữ liệu nghiên cứu đã ẩn danh (chỉ gồm người có phiếu đồng ý) — nút "Tải dữ liệu nghiên cứu".
 * Không làm xuất PDF từng người hay bản đồ nhiệt (thuộc Đ2).
 */

import {
  el,
  createButton,
} from "../../../app/js/components/index.js";
import {
  createInstructorShell,
  createPageHeader,
  createClassSubTabs,
} from "../shell.js";
import { triggerBrowserDownload } from "../csv.js";

export const d6XuatScreen = {
  id: "d6-xuat",
  async render(ctx = {}) {
    const state = "mac-dinh";
    const classId = ctx.params?.classId || "ctd-07";
    const api = ctx.api;
    const go = ctx.go;

    const cls =
      (await api.getClassDetail(classId)) || (await api.getClassDetail("ctd-07"));

    const statusLive = el("p", {
      className: "ins-status-toast",
      role: "status",
      "aria-live": "polite",
      hidden: true,
    });

    function notifyDownload(payload) {
      statusLive.textContent = `Đã tạo tệp ${payload.filename}`;
      statusLive.hidden = false;
      if (typeof ctx.onDownload === "function") {
        ctx.onDownload(payload);
      }
    }

    const header = createPageHeader({
      title: "Xuất",
      subtitle: `Lớp › ${cls.name} › Xuất`,
    });

    const subTabs = createClassSubTabs({
      activeTab: "xuat",
      classId: cls.id,
      detailState: cls.detailState || "can-thiep",
      under18: cls.under18,
      go,
    });

    const practiceCard = el(
      "section",
      { className: "ins-card", "aria-labelledby": "d6-practice-title" },
      [
        el(
          "h2",
          { className: "ins-card__title", id: "d6-practice-title" },
          "Bản ghi luyện tập (Excel)"
        ),
        el(
          "p",
          { className: "ins-card__body" },
          "Mỗi dòng một học viên: ngày tập, module, cấp đã đạt, các lỗi còn mắc. Dùng cho hồ sơ huấn luyện theo Thông tư 19."
        ),
        el(
          "p",
          { className: "ins-card__body" },
          "Đây là bản ghi luyện tập, không phải giấy xác nhận trình độ sơ cứu."
        ),
        createButton({
          label: "Tải Excel cả lớp",
          kind: "primary",
          fullWidth: false,
          onClick: async () => {
            const csvPayload = await api.exportPracticeCsv(cls.id);
            triggerBrowserDownload(csvPayload);
            notifyDownload(csvPayload);
          },
        }),
      ]
    );

    const researchCard = el(
      "section",
      { className: "ins-card", "aria-labelledby": "d6-research-title" },
      [
        el(
          "h2",
          { className: "ins-card__title", id: "d6-research-title" },
          "Dữ liệu nghiên cứu (đã ẩn danh)"
        ),
        el(
          "p",
          { className: "ins-card__body" },
          "Chia theo nhóm can thiệp và đối chứng, gồm kiểm tra trước, sau và sau 2 tuần. Chỉ gồm người đã có phiếu đồng ý."
        ),
        createButton({
          label: "Tải dữ liệu nghiên cứu",
          kind: "secondary",
          fullWidth: false,
          onClick: async () => {
            const csvPayload = await api.exportResearchCsv();
            triggerBrowserDownload(csvPayload);
            notifyDownload(csvPayload);
          },
        }),
      ]
    );

    const grid = el("div", { className: "ins-export-grid" }, [
      practiceCard,
      researchCard,
    ]);

    return createInstructorShell({
      screenId: "d6-xuat",
      stateName: state,
      go,
      children: [header, subTabs, grid, statusLive],
    });
  },
};

export default d6XuatScreen;
