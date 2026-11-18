/**
 * Màn D5 Học viên (Figma: 83:811).
 * Hiển thị tóm tắt cấp đã đạt, số lượt tập, lỗi hay mắc, bảng từng lượt và so sánh trước–sau.
 * Không làm thẻ "Ghi chú của giảng viên" (thuộc Đ2).
 * Lớp dưới 18 tuổi chỉ hiển thị mã số học sinh (HS-xx).
 */

import {
  el,
  createStatusChip,
} from "../../../app/js/components/index.js";
import {
  createInstructorShell,
  createPageHeader,
  createDataTable,
} from "../shell.js";

export const d5HocVienScreen = {
  id: "d5-hoc-vien",
  async render(ctx = {}) {
    const state = "mac-dinh";
    const classId = ctx.params?.classId || "ctd-07";
    const studentId = ctx.params?.studentId || null;
    const api = ctx.api;
    const go = ctx.go;

    const detail = await api.getStudentDetail(classId, studentId);
    const student = detail.student;
    const studentHeading = detail.under18 ? student.code : student.displayName;

    const header = createPageHeader({
      title: studentHeading,
      subtitle: `Lớp › ${detail.className} › Học viên`,
    });

    const summaryStrip = el(
      "section",
      { className: "ins-summary-strip", "aria-label": "Tóm tắt kết quả học viên" },
      [
        el("div", { className: "ins-summary-strip__item" }, [
          el("h2", { className: "ins-summary-strip__label" }, "Cấp đã đạt"),
          el("p", { className: "ins-summary-strip__value" }, student.achievedLevel),
        ]),
        el("div", { className: "ins-summary-strip__item" }, [
          el("h2", { className: "ins-summary-strip__label" }, "Số lượt tập"),
          el("p", { className: "ins-summary-strip__value" }, student.attemptSummary),
        ]),
        el("div", { className: "ins-summary-strip__item" }, [
          el("h2", { className: "ins-summary-strip__label" }, "Lỗi hay mắc"),
          el("p", { className: "ins-summary-strip__value" }, student.frequentError),
        ]),
      ]
    );

    const attemptsTable = createDataTable({
      ariaLabel: `Lịch sử các lượt tập của ${studentHeading}`,
      columns: [
        { key: "date", label: "Ngày", width: "140px" },
        { key: "lesson", label: "Bài", width: "300px" },
        { key: "result", label: "Kết quả", width: "200px" },
        { key: "error", label: "Lỗi chính", width: "380px" },
      ],
      rows: (student.attempts || []).map((att) => ({
        cells: [
          att.date,
          att.lesson,
          createStatusChip({
            status: att.chipStatus,
            label: att.chipLabel,
          }),
          att.mainError,
        ],
      })),
    });

    const beforeAfterCard =
      Array.isArray(student.beforeAfter) && student.beforeAfter.length > 0
        ? el(
            "section",
            {
              className: "ins-callout ins-callout--narrow",
              "aria-labelledby": "d5-before-after-heading",
            },
            [
              el(
                "h2",
                { className: "ins-callout__title", id: "d5-before-after-heading" },
                "Trước và sau"
              ),
              ...student.beforeAfter.map((line) =>
                el("p", { className: "ins-callout__body" }, line)
              ),
            ]
          )
        : null;

    return createInstructorShell({
      screenId: "d5-hoc-vien",
      stateName: state,
      go,
      children: [header, summaryStrip, attemptsTable, beforeAfterCard],
    });
  },
};

export default d5HocVienScreen;
