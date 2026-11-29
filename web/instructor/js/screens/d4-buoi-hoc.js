/**
 * Màn D4 Buổi học · đang chạy & Ghép tên tạm (Figma: 83:573, 83:685).
 * - QR hiển thị bằng SVG có thể quét, giữ nhãn "Mã QR".
 * - Danh sách trạm & lượt tập cập nhật theo thời gian từ fixture (giả lập realtime).
 * - Lớp dưới 18 tuổi chỉ hiện mã số học sinh (HS-xx).
 */

import {
  el,
  createButton,
  createSelect,
  createInput,
  createQR,
  createWebStationCard,
  createWebStudentCell,
  openDialog,
  closeDialog,
} from "../../../app/js/components/index.js";
import { encodeQr } from "../../../app/js/components/qr-encoder.js";
import {
  createInstructorShell,
  createPageHeader,
} from "../shell.js";

export const d4BuoiHocScreen = {
  id: "d4-buoi-hoc",
  async render(ctx = {}) {
    const state = ctx.params?.state === "ghep-ten-tam" ? "ghep-ten-tam" : "dang-chay";
    const classId = ctx.params?.classId || "ctd-07";
    const api = ctx.api;
    const go = ctx.go;

    let live = await api.getLiveSession(classId);
    let activeTemp =
      live.students.find((s) => s.isTemp) || {
        id: "temp-ngo-minh",
        rawTempName: "Ngô Minh",
        stationNote: "trạm 2 lúc 9:42",
      };
    let selectedRosterId = "";
    let mergeError = "";
    let mergeReason = "";
    let reasonError = "";
    let isDialogOpen = false;
    let refreshingQr = false;
    let qrError = "";

    const qrHost = el("div", { className: "ins-qr-panel" });
    const stationGrid = el("div", { className: "ins-station-grid" });
    const studentSection = el("section", {
      className: "ins-live-students",
      "aria-labelledby": "d4-students-heading",
    });

    const mergeDialog = el("dialog", {
      className: "dialog-115 ins-dialog--wide",
      id: "d4-merge-dialog",
      "aria-labelledby": "d4-merge-title",
      "aria-describedby": "d4-merge-desc",
      onClick: (ev) => {
        if (ev.target === mergeDialog) {
          isDialogOpen = false;
          closeDialog(mergeDialog);
        }
      },
    });

    function renderQrPanel() {
      const qrBox = live.qrSeed ? createQR({
        matrix: encodeQr(live.qrSeed), label: "Mã QR", caption: "Mã QR",
      }) : el("div", { className: "qr-box" }, "Chưa có mã QR khả dụng");

      const desc = el("p", { className: "ins-qr-panel__desc" }, live.qrHelpText);
      const refreshBtn = createButton({
        label: "Tạo mã mới",
        kind: "secondary",
        fullWidth: false,
        disabled: refreshingQr,
        onClick: async () => {
          refreshingQr = true;
          qrError = "";
          renderQrPanel();
          try {
            const updated = await api.refreshSessionQr(live.classId, live.sessionId);
            if (!updated.sessionId || updated.sessionId === live.sessionId) {
              live = { ...live, qrSeed: updated.qrSeed, qrSeq: updated.qrSeq };
            }
          } catch {
            qrError = "Không thể tạo mã QR mới.";
          } finally {
            refreshingQr = false;
            renderQrPanel();
          }
        },
      });

      qrHost.replaceChildren(qrBox, desc, refreshBtn);
      if (qrError) qrHost.append(el("p", { role: "alert" }, qrError));
    }

    function renderStations() {
      const cards = (live.stations || []).map((st) =>
        createWebStationCard({
          title: st.title,
          state: st.state,
          statusText: st.statusText,
        })
      );
      stationGrid.replaceChildren(...cards);
    }

    function openMergeModal(tempStudent) {
      activeTemp = tempStudent;
      selectedRosterId = "";
      mergeReason = "";
      reasonError = "";
      mergeError = "";
      isDialogOpen = true;
      renderMergeDialogContent();
      openDialog(mergeDialog);
    }

    function renderStudents() {
      const cells = (live.students || []).map((st) => {
        const displayLabel = live.under18 ? st.code : st.name;
        return createWebStudentCell({
          name: displayLabel,
          state: st.state,
          statusText: st.statusText,
          onClick: () => {
            if (st.isTemp) {
              openMergeModal(st);
              return;
            }
            if (typeof go === "function") {
              go("d5-hoc-vien", {
                classId: live.classId,
                studentId: st.id,
              });
            }
          },
        });
      });

      const tempStudents = (live.students || []).filter((s) => s.isTemp);
      const tempBanner =
        tempStudents.length > 0
          ? el(
              "button",
              {
                type: "button",
                className: "ins-temp-banner",
                onClick: () => openMergeModal(tempStudents[0]),
              },
              `Có ${tempStudents.length} tên tạm nhập ở trạm. Bấm vào để ghép vào danh sách lớp.`
            )
          : null;

      studentSection.replaceChildren(
        el(
          "h2",
          { className: "ins-live-students__heading", id: "d4-students-heading" },
          live.lessonHeading
        ),
        el("div", { className: "ins-student-grid" }, cells),
        ...(tempBanner ? [tempBanner] : [])
      );
    }

    function buildRosterOptions() {
      const candidates = [];
      const seen = new Set();

      for (const st of live.students || []) {
        if (!st.isTemp && st.state === "notyet") {
          const label = live.under18 ? st.code : st.name;
          seen.add(st.id);
          candidates.push({ value: st.id, label });
        }
      }
      for (const rc of live.rosterCandidates || []) {
        if (!seen.has(rc.id)) {
          seen.add(rc.id);
          candidates.push({
            value: rc.id,
            label: live.under18 ? rc.code || rc.id.toUpperCase() : rc.displayName,
          });
        }
      }
      return candidates;
    }

    function renderMergeDialogContent() {
      const rawName = activeTemp?.rawTempName || "Ngô Minh";
      const stationNote = activeTemp?.stationNote || "trạm 2 lúc 9:42";

      const selectField = createSelect({
        id: "d4-merge-select",
        label: "Học viên trong danh sách",
        placeholder: "Chọn học viên",
        options: buildRosterOptions(),
        value: selectedRosterId,
        error: mergeError,
        onChange: (ev) => {
          selectedRosterId = ev.target.value;
          mergeError = "";
        },
      });

      const reasonField = createInput({
        id: "d4-merge-reason",
        label: "Lý do ghép",
        value: mergeReason,
        maxLength: 200,
        required: true,
        error: reasonError,
        onInput: (ev) => {
          mergeReason = ev.target.value;
          reasonError = "";
        },
      });

      const addNewBtn = createButton({
        label: "Thêm làm học viên mới",
        kind: "secondary",
        fullWidth: false,
        onClick: async () => {
          const res = await api.resolveTempStudent(live.classId, {
            tempId: activeTemp.id,
            mode: "add_new",
          });
          if (res.ok) {
            live = { ...live, students: res.live.students };
            isDialogOpen = false;
            closeDialog(mergeDialog);
            renderStudents();
          }
        },
      });

      const mergeBtn = createButton({
        label: "Ghép",
        kind: "primary",
        fullWidth: false,
        onClick: async () => {
          const selectNode = mergeDialog.querySelector("#d4-merge-select");
          const targetId = selectNode?.value ?? selectedRosterId;
          selectedRosterId = targetId;
          const reasonNode = mergeDialog.querySelector("#d4-merge-reason");
          mergeReason = reasonNode?.value ?? mergeReason;
          const reason = mergeReason.trim();
          if (!reason || reason.length > 200) {
            reasonError = "Vui lòng nhập lý do ghép, tối đa 200 ký tự.";
            renderMergeDialogContent();
            return;
          }

          const res = await api.resolveTempStudent(live.classId, {
            tempId: activeTemp.id,
            mode: "merge",
            targetStudentId: targetId,
            reason,
          });
          if (!res.ok) {
            mergeError = res.error || "Vui lòng chọn học viên trong danh sách lớp.";
            renderMergeDialogContent();
            return;
          }
          live = { ...live, students: res.live.students };
          isDialogOpen = false;
          closeDialog(mergeDialog);
          renderStudents();
        },
      });

      const panel = el(
        "div",
        { className: "dialog-115__panel", tabindex: "-1" },
        [
          el("h2", { className: "dialog-115__title", id: "d4-merge-title" }, "Ghép tên tạm"),
          el(
            "p",
            { className: "dialog-115__desc", id: "d4-merge-desc" },
            `“${rawName}” được nhập ở ${stationNote}. Người này là ai trong danh sách lớp?`
          ),
          el("div", { className: "ins-dialog__form" }, [
            selectField,
            reasonField,
            el("div", { className: "ins-dialog__actions" }, [addNewBtn, mergeBtn]),
          ]),
        ]
      );

      mergeDialog.replaceChildren(panel);
    }

    const header = createPageHeader({
      title: live.title,
      subtitle: live.subtitle,
      actions: [
        createButton({
          label: "Kết thúc buổi",
          kind: "secondary",
          fullWidth: false,
          onClick: async () => {
            await api.endSession(live.classId);
            if (typeof go === "function") {
              go("d2-1-chi-tiet-lop", {
                state: "can-thiep",
                classId: live.classId,
              });
            }
          },
        }),
      ],
    });

    const topSection = el(
      "section",
      { className: "ins-live-top", "aria-labelledby": "d4-top-heading" },
      [
        el("h2", { className: "sr-only", id: "d4-top-heading" }, "QR và các trạm"),
        qrHost,
        stationGrid,
      ]
    );

    renderQrPanel();
    renderStations();
    renderStudents();
    renderMergeDialogContent();

    const shell = createInstructorShell({
      screenId: "d4-buoi-hoc",
      stateName: state,
      go,
      children: [header, topSection, studentSection],
      dialogs: [mergeDialog],
    });

    let autoOpenTimer = null;
    if (state === "ghep-ten-tam") {
      isDialogOpen = true;
      if (typeof HTMLDialogElement === "undefined") {
        openDialog(mergeDialog);
      } else {
        autoOpenTimer = setTimeout(() => {
          if (mergeDialog.isConnected) {
            openDialog(mergeDialog);
          }
        }, 0);
      }
    }

    const pollMs = Number(
      ctx.pollIntervalMs !== undefined
        ? ctx.pollIntervalMs
        : ctx.params?.pollMs !== undefined
          ? ctx.params.pollMs
          : 10000
    );

    let pollTimer = null;
    if (pollMs > 0) {
      pollTimer = setInterval(async () => {
        if (isDialogOpen) {
          return;
        }
        const prevLive = live;
        const nextLive = await api.pollLiveSession(live.classId);
        const qrChanged = !refreshingQr && live === prevLive &&
          (nextLive.sessionId !== live.sessionId || nextLive.qrSeed !== live.qrSeed);
        live = {
          ...live,
          ...(qrChanged ? {
            sessionId: nextLive.sessionId, qrSeed: nextLive.qrSeed, qrSeq: nextLive.qrSeq,
          } : {}),
          stations: nextLive.stations,
          students: nextLive.students,
        };
        if (qrChanged) renderQrPanel();
        renderStations();
        renderStudents();
      }, pollMs);
    }

    shell.destroy = () => {
      if (autoOpenTimer !== null) {
        clearTimeout(autoOpenTimer);
        autoOpenTimer = null;
      }
      if (pollTimer !== null) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
      closeDialog(mergeDialog);
    };

    return shell;
  },
};

export default d4BuoiHocScreen;
