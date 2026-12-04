/**
 * Màn D3 Tạo lớp — Lớp thường & Lớp có học viên dưới 18 tuổi (Figma: 83:356, 83:450).
 * Quy tắc dưới 18 tuổi: chỉ nhập và hiện mã số (ví dụ HS-01), tuyệt đối không có tên người.
 */

import {
  el,
  tnum,
  createInput,
  createSelect,
  createButton,
  createDialog,
  openDialog,
} from "../../../app/js/components/index.js";
import {
  createInstructorShell,
  createPageHeader,
  createDataTable,
} from "../shell.js";

export const d3TaoLopScreen = {
  id: "d3-tao-lop",
  async render(ctx = {}) {
    const initialState = ctx.params?.state === "duoi-18" ? "duoi-18" : "mac-dinh";
    const api = ctx.api;
    const go = ctx.go;

    const defaults = await api.getCreateClassDefaults();

    let under18 = initialState === "duoi-18";
    let formValues = {
      name: defaults.name,
      org: defaults.org,
      date: defaults.date,
      location: defaults.location,
      type: defaults.type,
      stationCount: defaults.stationCount,
      testPre: defaults.testPre,
      testPost: defaults.testPost,
      testDelayed: defaults.testDelayed,
      module: defaults.module,
      level: defaults.level,
      prop: defaults.prop,
      rosterText: "",
    };
    let under18Codes = [...defaults.under18Codes];
    let errors = { name: "", org: "" };
    const useSavedDraft = typeof api.getCreateClassDraft === "function";
    let hasPendingDraft = useSavedDraft && Boolean(await api.getCreateClassDraft().catch(() => null));
    let saving = false;
    let saveMessage = "";

    const shell = createInstructorShell({
      screenId: "d3-tao-lop",
      stateName: initialState,
      go,
      children: [],
    });
    const mainEl = shell.querySelector("#main-content");

    async function handleSave() {
      if (saving) return;
      saving = true;
      saveMessage = "";
      let res;
      try {
        res = await api.createClass({
          ...formValues,
          under18,
          under18Codes,
          defaultCount: defaults.defaultAdultCount,
          ...(useSavedDraft ? { useSavedDraft: true } : {}),
        });
      } catch (error) {
        hasPendingDraft = useSavedDraft && Boolean(await api.getCreateClassDraft().catch(() => null));
        saveMessage = error.message === "class_creation_request_conflict"
          ? "Nội dung khác với yêu cầu đang chờ. Hãy nhập lại nội dung gốc hoặc kiểm tra danh sách lớp trước khi tạo yêu cầu mới."
          : "Chưa xác nhận được lớp đã lưu. Hãy thử gửi lại yêu cầu với cùng nội dung.";
        renderForm();
        return;
      } finally {
        saving = false;
      }
      if (!res.ok) {
        errors = {
          name: res.errors?.name || "",
          org: res.errors?.org || "",
        };
        renderForm();
        return;
      }
      if (typeof go === "function") {
        go("d2-1-chi-tiet-lop", {
          state: res.classItem.detailState || "can-thiep",
          classId: res.classItem.id,
        });
      }
    }

    function computeAdultCountText() {
      const lines = String(formValues.rosterText || "")
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      const n = lines.length > 0 ? lines.length : defaults.defaultAdultCount;
      return [tnum(n), " học viên"];
    }

    function renderRightColumn() {
      const switchBtn = el(
        "button",
        {
          type: "button",
          role: "switch",
          id: "d3-under18-switch",
          className: "ins-switch",
          "aria-checked": under18 ? "true" : "false",
          onClick: () => {
            under18 = !under18;
            shell.setAttribute("data-state", under18 ? "duoi-18" : "mac-dinh");
            renderForm();
          },
        },
        [
          el("span", { className: "ins-switch__track", "aria-hidden": "true" }, [
            el("span", { className: "ins-switch__thumb" }),
          ]),
          el(
            "span",
            {},
            under18
              ? "Lớp có học viên dưới 18 tuổi · đang bật"
              : "Lớp có học viên dưới 18 tuổi · đang tắt"
          ),
        ]
      );

      if (!under18) {
        const countEl = el("p", { className: "ins-roster-count" }, computeAdultCountText());
        const textarea = el("textarea", {
          id: "d3-roster-textarea",
          name: "rosterText",
          className: "ins-textarea",
          placeholder: defaults.adultRosterPlaceholder,
          value: formValues.rosterText,
          onInput: (ev) => {
            formValues.rosterText = ev.target.value;
            countEl.replaceChildren(...computeAdultCountText());
          },
        });
        if (formValues.rosterText) {
          textarea.textContent = formValues.rosterText;
        }

        return el("div", { className: "ins-form-col", dataset: { column: "right" } }, [
          el("h2", { className: "ins-form-section-title" }, "Học viên"),
          switchBtn,
          el("label", { className: "sr-only", for: "d3-roster-textarea" }, "Danh sách học viên"),
          textarea,
          countEl,
        ]);
      }

      const callout = el(
        "div",
        { className: "ins-callout", "aria-labelledby": "d3-u18-heading" },
        [
          el(
            "h3",
            { className: "ins-callout__title", id: "d3-u18-heading" },
            "Lớp có học viên dưới 18 tuổi"
          ),
          el(
            "p",
            { className: "ins-callout__body" },
            "Chỉ nhập mã số, ví dụ HS-07. Máy chủ không lưu tên. Nhà trường tự giữ bảng đối chiếu mã với tên."
          ),
          el(
            "p",
            { className: "ins-callout__body" },
            "Cần phiếu đồng ý của nhà trường và phụ huynh trước buổi đầu."
          ),
        ]
      );

      const codeTable = createDataTable({
        ariaLabel: "Danh sách mã số học sinh",
        columns: [
          { key: "code", label: "Mã số", width: "200px" },
          { key: "consent", label: "Phiếu đồng ý", width: "240px" },
        ],
        rows: under18Codes.map((row) => ({
          dataset: { studentCode: row.code },
          cells: [
            row.code,
            {
              isCellSpec: true,
              className: "ins-table__muted",
              content: row.consentText,
            },
          ],
        })),
      });

      const addCodeBtn = createButton({
        label: "Thêm mã số",
        kind: "secondary",
        fullWidth: false,
        onClick: () => {
          const nextNum = under18Codes.length + 1;
          const nextCode = `HS-${String(nextNum).padStart(2, "0")}`;
          under18Codes = [...under18Codes, { code: nextCode, consentText: "Chưa nộp" }];
          renderForm();
        },
      });

      return el("div", { className: "ins-form-col", dataset: { column: "right" } }, [
        el("h2", { className: "ins-form-section-title" }, "Học viên"),
        switchBtn,
        callout,
        codeTable,
        addCodeBtn,
      ]);
    }

    function renderForm() {
      const newRequestDialog = hasPendingDraft ? createDialog({
        title: "Bắt đầu yêu cầu tạo lớp mới?",
        description: "Hãy kiểm tra danh sách lớp trước. Máy chủ có thể đã lưu lớp của yêu cầu đang chờ.",
        cancelLabel: "Hủy",
        confirmLabel: "Bắt đầu yêu cầu mới",
        onConfirm: async () => {
          if (saving) return;
          saving = true;
          try {
            await api.discardCreateClassDraft();
            hasPendingDraft = false;
            saveMessage = "";
          } catch {
            saveMessage = "Không thể đổi yêu cầu. Hãy thử lại.";
          } finally {
            saving = false;
          }
          renderForm();
        },
      }) : null;
      const header = createPageHeader({
        title: "Tạo lớp",
        subtitle: "Lớp › Tạo lớp",
        actions: [
          createButton({
            label: "Huỷ",
            kind: "text",
            fullWidth: false,
            onClick: () => {
              if (typeof go === "function") {
                go("d2-danh-sach-lop", { state: "mac-dinh" });
              }
            },
          }),
          ...(newRequestDialog ? [createButton({
            label: "Tạo yêu cầu mới",
            kind: "secondary",
            fullWidth: false,
            onClick: () => openDialog(newRequestDialog),
          })] : []),
          createButton({
            label: "Lưu lớp",
            kind: "primary",
            fullWidth: false,
            onClick: handleSave,
          }),
        ],
      });

      const isPilot =
        formValues.type === "Thí điểm – can thiệp" ||
        formValues.type === "Thí điểm – đối chứng";

      const leftCol = el("div", { className: "ins-form-col", dataset: { column: "left" } }, [
        el("h2", { className: "ins-form-section-title" }, "Thông tin lớp"),
        el("div", { className: "ins-field-row-2" }, [
          createInput({
            id: "d3-name",
            label: "Tên lớp",
            value: formValues.name,
            error: errors.name,
            onInput: (ev) => {
              formValues.name = ev.target.value;
            },
          }),
          createInput({
            id: "d3-org",
            label: "Đơn vị",
            value: formValues.org,
            error: errors.org,
            onInput: (ev) => {
              formValues.org = ev.target.value;
            },
          }),
        ]),
        el("div", { className: "ins-field-row-2" }, [
          createInput({
            id: "d3-date",
            label: "Ngày",
            value: formValues.date,
            onInput: (ev) => {
              formValues.date = ev.target.value;
            },
          }),
          createInput({
            id: "d3-location",
            label: "Địa điểm",
            value: formValues.location,
            onInput: (ev) => {
              formValues.location = ev.target.value;
            },
          }),
        ]),
        el("div", { className: "ins-field-row-2" }, [
          createSelect({
            id: "d3-type",
            label: "Loại lớp",
            value: formValues.type,
            options: [
              "Thí điểm – can thiệp",
              "Thí điểm – đối chứng",
              "Thường",
            ],
            onChange: (ev) => {
              formValues.type = ev.target.value;
              renderForm();
            },
          }),
          createInput({
            id: "d3-stations",
            label: "Số trạm",
            value: formValues.stationCount,
            inputMode: "numeric",
            onInput: (ev) => {
              formValues.stationCount = ev.target.value;
            },
          }),
        ]),
        ...(isPilot
          ? [
              el(
                "h2",
                { className: "ins-form-section-title" },
                "Lịch kiểm tra (lớp thí điểm)"
              ),
              el("div", { className: "ins-field-row-3" }, [
                createInput({
                  id: "d3-test-pre",
                  label: "Kiểm tra trước",
                  value: formValues.testPre,
                  onInput: (ev) => {
                    formValues.testPre = ev.target.value;
                  },
                }),
                createInput({
                  id: "d3-test-post",
                  label: "Kiểm tra sau",
                  value: formValues.testPost,
                  onInput: (ev) => {
                    formValues.testPost = ev.target.value;
                  },
                }),
                createInput({
                  id: "d3-test-delayed",
                  label: "Sau 2 tuần",
                  value: formValues.testDelayed,
                  onInput: (ev) => {
                    formValues.testDelayed = ev.target.value;
                  },
                }),
              ]),
            ]
          : []),
        el("h2", { className: "ins-form-section-title" }, "Bài giao"),
        el("div", { className: "ins-field-row-3 ins-field-row-3--assignment" }, [
          createSelect({
            id: "d3-module",
            label: "Module",
            value: formValues.module,
            // Đ1 chưa cho trạm chạy Cầm máu (plan Cầm máu mục 8, Owner chọn phương án b ngày 04/12).
            options: ["CPR"],
            onChange: (ev) => {
              formValues.module = ev.target.value;
            },
          }),
          createSelect({
            id: "d3-level",
            label: "Cấp",
            value: formValues.level,
            options: ["Cấp 1", "Cấp 2", "Cấp 3"],
            onChange: (ev) => {
              formValues.level = ev.target.value;
            },
          }),
          createSelect({
            id: "d3-prop",
            label: "Đạo cụ",
            value: formValues.prop,
            options: ["Búp bê tập CPR", "Gối", "Thú bông"],
            onChange: (ev) => {
              formValues.prop = ev.target.value;
            },
          }),
        ]),
      ]);

      const rightCol = renderRightColumn();
      const formEl = el(
        "form",
        {
          className: "ins-form-grid",
          novalidate: true,
          onSubmit: (ev) => {
            ev.preventDefault();
            handleSave();
          },
        },
        [leftCol, rightCol]
      );

      const notices = [];
      if (saveMessage) notices.push(el("p", { role: "alert" }, saveMessage));
      else if (hasPendingDraft) notices.push(el("p", { role: "status" }, "Có yêu cầu tạo lớp chưa được xác nhận. Dùng lại nội dung ban đầu để thử gửi."));
      if (newRequestDialog) notices.push(newRequestDialog);
      mainEl.replaceChildren(header, ...notices, formEl);
    }

    renderForm();
    return shell;
  },
};

export default d3TaoLopScreen;
