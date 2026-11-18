/**
 * Màn D2 Danh sách lớp & Trống (Figma: 83:40, 83:136).
 */

import {
  el,
  tnum,
  createButton,
} from "../../../app/js/components/index.js";
import {
  buildInstructorHash,
  createInstructorShell,
  createPageHeader,
  createPillTabs,
  createDataTable,
} from "../shell.js";

export const d2DanhSachLopScreen = {
  id: "d2-danh-sach-lop",
  async render(ctx = {}) {
    const state = ctx.params?.state === "trong" ? "trong" : "mac-dinh";
    const api = ctx.api;
    const go = ctx.go;

    if (state === "trong") {
      await api.listClasses({ forceEmpty: true });
      const header = createPageHeader({ title: "Lớp" });
      const emptyCard = el(
        "section",
        { className: "ins-card ins-card--empty", "aria-labelledby": "d2-empty-title" },
        [
          el("h2", { className: "ins-card__title", id: "d2-empty-title" }, "Chưa có lớp nào"),
          el(
            "p",
            { className: "ins-card__body" },
            "Tạo lớp đầu tiên, thêm danh sách học viên, rồi mở buổi học để lấy mã QR cho các trạm."
          ),
          createButton({
            label: "Tạo lớp đầu tiên",
            kind: "primary",
            fullWidth: false,
            onClick: () => {
              if (typeof go === "function") {
                go("d3-tao-lop", { state: "mac-dinh" });
              }
            },
          }),
        ]
      );

      return createInstructorShell({
        screenId: "d2-danh-sach-lop",
        stateName: state,
        go,
        children: [header, emptyCard],
      });
    }

    let activeTab = ctx.params?.tab === "done" ? "done" : "open";
    const initialData = await api.listClasses({ status: activeTab });

    const shell = createInstructorShell({
      screenId: "d2-danh-sach-lop",
      stateName: state,
      go,
      children: [],
    });
    const mainEl = shell.querySelector("#main-content");

    async function renderContent(data) {
      const countText =
        activeTab === "done"
          ? [tnum(data.doneCount), " lớp đã xong"]
          : [tnum(data.openCount), " lớp đang mở"];

      const header = createPageHeader({
        title: "Lớp",
        subtitle: countText,
        actions: [
          createButton({
            label: "Tạo lớp",
            kind: "primary",
            fullWidth: false,
            onClick: () => {
              if (typeof go === "function") {
                go("d3-tao-lop", { state: "mac-dinh" });
              }
            },
          }),
        ],
      });

      const tabs = createPillTabs({
        ariaLabel: "Lọc danh sách lớp theo trạng thái",
        tabs: [
          {
            id: "open",
            label: "Đang mở",
            active: activeTab === "open",
            onSelect: async () => {
              activeTab = "open";
              const next = await api.listClasses({ status: "open" });
              await renderContent(next);
            },
          },
          {
            id: "done",
            label: "Đã xong",
            active: activeTab === "done",
            onSelect: async () => {
              activeTab = "done";
              const next = await api.listClasses({ status: "done" });
              await renderContent(next);
            },
          },
        ],
      });

      const table = createDataTable({
        ariaLabel: "Danh sách lớp học",
        columns: [
          { key: "name", label: "Tên lớp", width: "220px" },
          { key: "org", label: "Đơn vị", width: "240px" },
          { key: "date", label: "Ngày", width: "120px" },
          { key: "type", label: "Loại lớp", width: "210px" },
          { key: "students", label: "Học viên", width: "100px" },
          { key: "passed", label: "Đã đạt", width: "130px" },
        ],
        rows: data.items.map((cls) => {
          const detailParams = {
            state: cls.detailState || "can-thiep",
            classId: cls.id,
          };
          const href = buildInstructorHash("d2-1-chi-tiet-lop", detailParams);
          const isTextOnly = cls.passedDisplay === "chỉ kiểm tra";

          return {
            dataset: { classId: cls.id },
            onClick: () => {
              if (typeof go === "function") {
                go("d2-1-chi-tiet-lop", detailParams);
              }
            },
            cells: [
              el(
                "a",
                {
                  className: "ins-table__row-link",
                  href,
                  onClick: (ev) => {
                    if (typeof go === "function") {
                      ev.preventDefault();
                      go("d2-1-chi-tiet-lop", detailParams);
                    }
                  },
                },
                cls.name
              ),
              cls.org,
              cls.date,
              cls.type,
              tnum(cls.studentCount),
              isTextOnly
                ? { isCellSpec: true, className: "ins-table__muted", content: cls.passedDisplay }
                : tnum(cls.passedDisplay),
            ],
          };
        }),
      });

      mainEl.replaceChildren(header, tabs, table);
    }

    await renderContent(initialData);
    return shell;
  },
};

export default d2DanhSachLopScreen;
