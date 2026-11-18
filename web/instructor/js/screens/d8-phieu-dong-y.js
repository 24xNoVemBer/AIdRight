/**
 * Màn D8 Phiếu đồng ý — Người lớn, Xác nhận rút đồng ý & Lớp dưới 18 tuổi (Figma: 83:949, 94:339, 94:442).
 * - Nơi duy nhất ghi nhận phiếu đồng ý tham gia nghiên cứu.
 * - Lớp dưới 18 tuổi: chỉ hiển thị mã số (HS-01...) và 2 cột Nhà trường + Phụ huynh.
 * - Rút đồng ý có hộp xác nhận "Rút đồng ý của ...?" và xoá sạch dữ liệu nghiên cứu của học viên đó.
 */

import {
  el,
  tnum,
  createButton,
  createDialog,
  openDialog,
  closeDialog,
} from "../../../app/js/components/index.js";
import {
  createInstructorShell,
  createPageHeader,
  createClassSubTabs,
  createAdminChip,
  createDataTable,
} from "../shell.js";
import { triggerBrowserDownload } from "../csv.js";

const VALID_STATES = new Set(["nguoi-lon", "lop-duoi-18", "xac-nhan-rut"]);

export const d8PhieuDongYScreen = {
  id: "d8-phieu-dong-y",
  async render(ctx = {}) {
    const rawState = ctx.params?.state || "nguoi-lon";
    const state = VALID_STATES.has(rawState) ? rawState : "nguoi-lon";
    const defaultClassId = state === "lop-duoi-18" ? "thpt-a2" : "ctd-07";
    const classId = ctx.params?.classId || defaultClassId;

    const api = ctx.api;
    const go = ctx.go;

    const cls =
      (await api.getClassDetail(classId)) ||
      (await api.getClassDetail(defaultClassId));
    let consentData = await api.getConsentList(cls.id);

    let pendingWithdrawRow =
      consentData.rows.find((r) =>
        consentData.under18
          ? r.consent?.schoolSubmitted && r.consent?.parentSubmitted
          : r.consent?.submitted
      ) || consentData.rows[0];

    const dialogContainer = el("div", { style: { display: "contents" } });
    let activeDialogNode = null;

    const shell = createInstructorShell({
      screenId: "d8-phieu-dong-y",
      stateName: state,
      go,
      children: [],
      dialogs: [dialogContainer],
    });
    const mainEl = shell.querySelector("#main-content");

    function getStudentLabel(row) {
      return consentData.under18 ? row.code : row.displayName;
    }

    function mountWithdrawDialog(row, openImmediately = false) {
      pendingWithdrawRow = row;
      if (activeDialogNode) {
        closeDialog(activeDialogNode);
      }
      const studentLabel = getStudentLabel(row);
      activeDialogNode = createDialog({
        id: "d8-withdraw-dialog",
        title: `Rút đồng ý của ${studentLabel}?`,
        description:
          "Dữ liệu nghiên cứu của người này trên máy chủ sẽ bị xoá và không khôi phục được. Bản ghi luyện tập của lớp vẫn giữ.",
        cancelLabel: "Huỷ",
        confirmLabel: "Rút và xoá",
        confirmKind: "danger",
        onConfirm: async () => {
          consentData = await api.withdrawConsent(consentData.classId, row.id);
          renderMain();
        },
      });
      dialogContainer.replaceChildren(activeDialogNode);
      if (openImmediately) {
        openDialog(activeDialogNode);
      }
    }

    function renderMain() {
      const header = createPageHeader({
        title: "Phiếu đồng ý",
        subtitle: [
          `Lớp › ${consentData.className} › Phiếu đồng ý · `,
          tnum(`${consentData.submittedCount}/${consentData.totalCount}`),
          " đã nộp",
        ],
        actions: [
          createButton({
            label: "Tải mẫu phiếu",
            kind: "secondary",
            fullWidth: false,
            onClick: async () => {
              const tpl = await api.exportConsentTemplate(consentData.under18);
              triggerBrowserDownload(tpl);
              if (typeof ctx.onDownload === "function") {
                ctx.onDownload(tpl);
              }
            },
          }),
        ],
      });

      const subTabs = createClassSubTabs({
        activeTab: "phieu-dong-y",
        classId: cls.id,
        detailState: cls.detailState || "can-thiep",
        under18: consentData.under18,
        go,
      });

      const callout = el("section", { className: "ins-callout", "aria-label": "Quy định phiếu đồng ý" }, [
        el(
          "p",
          { className: "ins-callout__body" },
          "Đây là nơi duy nhất ghi nhận phiếu đồng ý tham gia nghiên cứu. Ai chưa có phiếu vẫn tập được, nhưng trạm không ghi dữ liệu nghiên cứu của người đó. Học sinh cần phiếu của cả nhà trường và phụ huynh."
        ),
      ]);

      let table;
      if (consentData.under18) {
        table = createDataTable({
          ariaLabel: `Phiếu đồng ý nhà trường và phụ huynh của lớp ${consentData.className}`,
          columns: [
            { key: "code", label: "Mã số", width: "260px" },
            { key: "school", label: "Nhà trường", width: "200px" },
            { key: "parent", label: "Phụ huynh", width: "160px" },
            { key: "action", label: "", srLabel: "Thao tác", width: "400px" },
          ],
          rows: consentData.rows.map((row) => {
            const schoolOk = Boolean(row.consent?.schoolSubmitted);
            const parentOk = Boolean(row.consent?.parentSubmitted);
            const fullOk = schoolOk && parentOk;

            const actionBtn = fullOk
              ? createButton({
                  label: "Rút đồng ý và xoá dữ liệu nghiên cứu",
                  kind: "text",
                  fullWidth: false,
                  ariaLabel: `Rút đồng ý và xoá dữ liệu nghiên cứu — ${row.code}`,
                  onClick: () => mountWithdrawDialog(row, true),
                })
              : createButton({
                  label: "Đánh dấu đã nộp",
                  kind: "secondary",
                  fullWidth: false,
                  ariaLabel: `Đánh dấu đã nộp — ${row.code}`,
                  onClick: async () => {
                    consentData = await api.markConsentSubmitted(
                      consentData.classId,
                      row.id
                    );
                    renderMain();
                  },
                });

            return {
              dataset: { studentCode: row.code },
              cells: [
                row.code,
                createAdminChip({
                  kind: schoolOk ? "submitted" : "missing",
                  label: schoolOk ? "Đã nộp" : "Chưa nộp",
                }),
                createAdminChip({
                  kind: parentOk ? "submitted" : "missing",
                  label: parentOk ? "Đã nộp" : "Chưa nộp",
                }),
                actionBtn,
              ],
            };
          }),
        });
      } else {
        table = createDataTable({
          ariaLabel: `Danh sách phiếu đồng ý của lớp ${consentData.className}`,
          columns: [
            { key: "student", label: "Học viên", width: "260px" },
            { key: "consent", label: "Phiếu", width: "200px" },
            { key: "date", label: "Ngày nộp", width: "160px" },
            { key: "action", label: "", srLabel: "Thao tác", width: "400px" },
          ],
          rows: consentData.rows.map((row) => {
            const isSubmitted = Boolean(row.consent?.submitted);

            const actionBtn = isSubmitted
              ? createButton({
                  label: "Rút đồng ý và xoá dữ liệu nghiên cứu",
                  kind: "text",
                  fullWidth: false,
                  ariaLabel: `Rút đồng ý và xoá dữ liệu nghiên cứu — ${row.displayName}`,
                  onClick: () => mountWithdrawDialog(row, true),
                })
              : createButton({
                  label: "Đánh dấu đã nộp",
                  kind: "secondary",
                  fullWidth: false,
                  ariaLabel: `Đánh dấu đã nộp — ${row.displayName}`,
                  onClick: async () => {
                    consentData = await api.markConsentSubmitted(
                      consentData.classId,
                      row.id
                    );
                    renderMain();
                  },
                });

            return {
              dataset: { studentId: row.id },
              cells: [
                row.displayName,
                createAdminChip({
                  kind: isSubmitted ? "submitted" : "missing",
                  label: isSubmitted ? "Đã nộp" : "Chưa nộp",
                }),
                row.consent?.submittedDate || "–",
                actionBtn,
              ],
            };
          }),
        });
      }

      mainEl.replaceChildren(header, subTabs, callout, table);
    }

    renderMain();
    if (pendingWithdrawRow) {
      mountWithdrawDialog(pendingWithdrawRow, false);
    }

    let autoOpenTimer = null;
    if (state === "xac-nhan-rut" && activeDialogNode) {
      if (typeof HTMLDialogElement === "undefined") {
        openDialog(activeDialogNode);
      } else {
        autoOpenTimer = setTimeout(() => {
          if (activeDialogNode && activeDialogNode.isConnected) {
            openDialog(activeDialogNode);
          }
        }, 0);
      }
    }

    shell.destroy = () => {
      if (autoOpenTimer !== null) {
        clearTimeout(autoOpenTimer);
        autoOpenTimer = null;
      }
      if (activeDialogNode) {
        closeDialog(activeDialogNode);
      }
    };

    return shell;
  },
};

export default d8PhieuDongYScreen;
