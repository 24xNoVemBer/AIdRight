/**
 * Màn D2.1 Chi tiết lớp — Thí điểm can thiệp & Đối chứng (Figma: 83:163, 83:271).
 */

import {
  el,
  tnum,
  createButton,
  createDialog,
  openDialog,
} from "../../../app/js/components/index.js";
import {
  createInstructorShell,
  createPageHeader,
  createClassSubTabs,
  createAdminChip,
  createDataTable,
} from "../shell.js";

function formatClassSubtitle(cls) {
  const parts = [
    `Lớp › ${cls.name}`,
    cls.org,
    cls.type,
    `${cls.studentCount} học viên`,
  ];
  if (cls.stationCount > 0) {
    parts.push(`${cls.stationCount} trạm`);
  }
  return parts.join(" · ");
}

export const d21ChiTietLopScreen = {
  id: "d2-1-chi-tiet-lop",
  async render(ctx = {}) {
    const state = ctx.params?.state === "doi-chung" ? "doi-chung" : "can-thiep";
    const requestedClassId =
      ctx.params?.classId || (state === "doi-chung" ? "ctd-08" : "ctd-07");

    const api = ctx.api;
    const go = ctx.go;
    const cls =
      (await api.getClassDetail(requestedClassId)) ||
      (await api.getClassDetail(state === "doi-chung" ? "ctd-08" : "ctd-07"));

    const lifecycleMessage = el("p", { role: "status", hidden: true });
    const canManage = cls.status === "open" && typeof api.manageClassLifecycle === "function";
    const sessionIsLive = (cls.sessions || []).some((session) => session.status === "running");
    let lifecycleBusy = false;
    async function applyLifecycle(action) {
      if (lifecycleBusy) return;
      lifecycleBusy = true;
      lifecycleMessage.hidden = true;
      try {
        await api.manageClassLifecycle(cls.id, action);
        go?.("d2-danh-sach-lop");
      } catch (error) {
        lifecycleMessage.textContent = error.message;
        lifecycleMessage.hidden = false;
      } finally {
        lifecycleBusy = false;
      }
    }
    const deleteDialog = canManage && cls.canDeleteDraft ? createDialog({
      id: "d21-delete-draft",
      title: `Xóa lớp nháp ${cls.name}?`,
      description: "Chỉ xóa được lớp chưa có hoạt động cần giữ lại.",
      cancelLabel: "Hủy",
      confirmLabel: "Xác nhận xóa",
      confirmKind: "danger",
      onConfirm: () => applyLifecycle("delete_draft"),
    }) : null;

    const header = createPageHeader({
      title: cls.name,
      subtitle: formatClassSubtitle(cls),
      actions: [
        createButton({
          label: "Sửa lớp",
          kind: "secondary",
          fullWidth: false,
          onClick: () => {
            if (typeof go === "function") {
              go("d3-tao-lop", {
                state: cls.under18 ? "duoi-18" : "mac-dinh",
                classId: cls.id,
              });
            }
          },
        }),
        ...(canManage ? [createButton({
          label: "Lưu trữ lớp",
          kind: "secondary",
          fullWidth: false,
          disabled: sessionIsLive,
          onClick: () => applyLifecycle("archive"),
        })] : []),
        ...(deleteDialog ? [createButton({
          label: "Xóa lớp nháp",
          kind: "secondary",
          fullWidth: false,
          onClick: () => openDialog(deleteDialog),
        })] : []),
      ],
    });

    const subTabs = createClassSubTabs({
      activeTab: "buoi-hoc",
      classId: cls.id,
      detailState: cls.detailState || state,
      under18: cls.under18,
      go,
    });

    const controlCallout = cls.controlNote
      ? el(
          "section",
          { className: "ins-callout", "aria-labelledby": "d21-control-heading" },
          [
            el(
              "h2",
              { className: "ins-callout__title", id: "d21-control-heading" },
              cls.controlNote.title
            ),
            el("p", { className: "ins-callout__body" }, cls.controlNote.body),
          ]
        )
      : null;

    const table = createDataTable({
      ariaLabel: `Danh sách buổi học của lớp ${cls.name}`,
      columns: [
        { key: "date", label: "Ngày", width: "140px" },
        { key: "kind", label: "Loại buổi", width: "240px" },
        { key: "status", label: "Trạng thái", width: "220px" },
        { key: "received", label: "Kết quả đã nhận", width: "180px" },
        { key: "action", label: "", srLabel: "Thao tác", width: "180px" },
      ],
      rows: (cls.sessions || []).map((session) => {
        const statusCell =
          session.status === "running"
            ? createAdminChip({ kind: "running", label: session.statusText })
            : {
                isCellSpec: true,
                className: "ins-table__muted",
                content: session.statusText,
              };

        const receivedCell =
          session.received === "–" ? "–" : tnum(session.received);

        const actionBtn = createButton({
          label: session.actionLabel,
          kind: session.actionKind || "secondary",
          fullWidth: false,
          disabled: cls.status === "done" && session.status !== "done",
          ariaLabel: `${session.actionLabel} — ${session.kind} ngày ${session.date}`,
          onClick: async () => {
            if (typeof go !== "function") {
              return;
            }
            if (session.actionLabel === "Xem") {
              go("d5-hoc-vien", { classId: cls.id });
              return;
            }
            if (session.status === "not_started") {
              await api.startSession(cls.id, session.id);
            }
            go("d4-buoi-hoc", { state: "dang-chay", classId: cls.id });
          },
        });

        return {
          dataset: { sessionId: session.id, sessionStatus: session.status },
          cells: [
            session.date,
            session.kind,
            statusCell,
            receivedCell,
            actionBtn,
          ],
        };
      }),
    });

    const footnote = !cls.controlNote
      ? el(
          "p",
          { className: "ins-footnote" },
          "Trạm biết lượt nào là kiểm tra nhờ loại buổi bạn bắt đầu ở đây. Buổi kiểm tra không có lời nhắc và không hiện kết quả cho học viên."
        )
      : null;

    return createInstructorShell({
      screenId: "d2-1-chi-tiet-lop",
      stateName: state,
      go,
      children: [header, lifecycleMessage, subTabs, controlCallout, table, footnote, deleteDialog],
    });
  },
};

export default d21ChiTietLopScreen;
