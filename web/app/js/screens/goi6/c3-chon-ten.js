/**
 * Màn C3 — "Ai tập lượt này?" trên chân máy ngang (844×390).
 * Figma:
 * - 92:682 (`mac-dinh`): lưới tên học viên, ô tìm, mạng & chờ gửi, thoát trạm
 * - 92:725 (`lop-thi-diem`): ký hiệu phiếu đồng ý nghiên cứu, bài kiểm tra trước
 * - 92:755 (`hoc-vien-duoi-18`): chỉ hiện mã số HS-01..HS-09, tuyệt đối không hiện tên
 * - 92:795 (`chua-co-hoc-vien`): báo "Giảng viên chưa thêm học viên"
 * - 92:808 (`ten-chua-co`): nhập tên tạm để tập trước, ghép sau ở D4
 * - 92:820 (`xac-nhan-ten`): hộp xác nhận đúng người trước khi vào C4
 */

import { el } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { createDialog, closeDialog, openDialog } from "../../components/dialog.js";
import { createInput } from "../../components/input.js";
import { GOI6_COPY } from "../../fixtures/goi6.js";
import {
  getClassRoster,
  reassignLastTurnLearner,
  registerTempStudent,
  selectStationLearner,
} from "./station-api.js";
import {
  createBackNavButton,
  createInteractiveStationTile,
  createNetworkStatusLine,
  createStationInfoBanner,
  ensureGoi6Stylesheet,
  isStaticStatePreview,
  normalizeViSearch,
} from "./shared.js";

const VALID_STATES = [
  "mac-dinh",
  "lop-thi-diem",
  "hoc-vien-duoi-18",
  "chua-co-hoc-vien",
  "ten-chua-co",
  "xac-nhan-ten",
];

function resolveClassKeyForState(state, explicitClassKey) {
  if (explicitClassKey) {
    return explicitClassKey;
  }
  if (state === "lop-thi-diem") {
    return "ctd-07-thi-diem";
  }
  if (state === "hoc-vien-duoi-18") {
    return "thpt-a2-duoi-18";
  }
  if (state === "chua-co-hoc-vien") {
    return "ctd-07-trong";
  }
  return null;
}

export async function render(ctx) {
  const { params = {}, store, go } = ctx || {};
  const doc = globalThis.document;
  await ensureGoi6Stylesheet(doc);

  const isStatic = isStaticStatePreview(params, VALID_STATES);
  let activeState = VALID_STATES.includes(params.state) ? params.state : "mac-dinh";

  const forcedClassKey = isStatic
    ? resolveClassKeyForState(activeState, params.classKey || null) || "ctd-07-tap"
    : resolveClassKeyForState(activeState, params.classKey || null);

  let rosterData = await getClassRoster(store, { classKey: forcedClassKey });
  let searchQuery = "";
  let tempNameValue = "";
  let tempNameError = "";
  let confirmLearner =
    activeState === "xac-nhan-ten"
      ? rosterData.learners[0] || { id: "hv-01", label: "Nguyễn An", consent: true }
      : null;

  let activeDialog = null;
  let dialogOpenTimer = null;

  const frame = el("section", {
    className: "goi6-station-frame",
    dataset: {
      screen: "c3-chon-ten",
      state: activeState,
    },
  });

  function clearConfirmDialog() {
    if (dialogOpenTimer !== null) {
      clearTimeout(dialogOpenTimer);
      dialogOpenTimer = null;
    }
    if (activeDialog) {
      closeDialog(activeDialog);
      activeDialog = null;
    }
  }

  async function startTurnForLearner(learner) {
    const classKey = rosterData.classInfo.classKey;
    await selectStationLearner(store, learner, { classKey });
    clearConfirmDialog();
    go?.("c4-luot-tap", {
      ...(rosterData.classInfo.isAssessment ? { mode: "kiem-tra" } : {}),
    });
  }

  function openConfirmModal(learner) {
    confirmLearner = learner;
    activeState = "xac-nhan-ten";
    renderView();
  }

  function renderGridItems(gridHost) {
    const normalizedQuery = normalizeViSearch(searchQuery);
    const filtered = normalizedQuery
      ? rosterData.learners.filter((item) =>
          normalizeViSearch(item.label).includes(normalizedQuery)
        )
      : rosterData.learners;

    const tileNodes = filtered.map((learner) =>
      createInteractiveStationTile({
        label: learner.label,
        statusText: learner.statusText,
        state: learner.tileState,
        onClick: () => {
          if (rosterData.classInfo.isAssessment) {
            startTurnForLearner(learner);
          } else {
            openConfirmModal(learner);
          }
        },
      })
    );

    gridHost.replaceChildren(...tileNodes);
  }

  function buildTempNameView() {
    const isUnder18 = Boolean(rosterData.classInfo.under18) && !isStatic;
    const inputLabel = isUnder18
      ? GOI6_COPY.c3.tempUnder18InputLabel
      : GOI6_COPY.c3.tempInputLabel;
    const inputPlaceholder = isUnder18
      ? GOI6_COPY.c3.tempUnder18Placeholder
      : GOI6_COPY.c3.tempInputPlaceholder;

    const tempField = createInput({
      id: "c3-temp-name-input",
      label: inputLabel,
      value: tempNameValue,
      placeholder: inputPlaceholder,
      error: tempNameError,
      onInput: (ev) => {
        tempNameValue = ev.target?.value ?? "";
        if (tempNameError) {
          tempNameError = "";
        }
      },
    });

    const isReassignMode = params.reassign === "1";

    const handleTempSubmit = async (ev) => {
      ev?.preventDefault?.();
      const inputEl = tempField.querySelector("input");
      const val = inputEl ? inputEl.value : tempNameValue;
      tempNameValue = val;

      const reg = await registerTempStudent(store, val, {
        classKey: rosterData.classInfo.classKey,
      });
      if (!reg.ok) {
        tempNameError = reg.error;
        renderView();
        return;
      }

      if (isReassignMode) {
        const updated = await reassignLastTurnLearner(store, reg.learner);
        if (!updated) return;
        go?.(params.from === "c5t" ? "c5t-da-ghi-lai" : "c5-ket-qua-ngan");
        return;
      }

      go?.("c4-luot-tap", {
        ...(rosterData.classInfo.isAssessment ? { mode: "kiem-tra" } : {}),
      });
    };

    const aside = el("aside", { className: "goi6-station-aside" }, [
      el("div", { className: "goi6-nav-row" }, [
        createBackNavButton({
          label: isReassignMode ? GOI6_COPY.c5.reassignBackLabel : GOI6_COPY.c3.tempBackLabel,
          onClick: () => {
            if (isReassignMode) {
              go?.("c5-ket-qua-ngan", {
                state: "khong-phai-toi",
                ...(params.from ? { from: params.from } : {}),
              });
              return;
            }
            activeState = rosterData.classInfo.under18
              ? "hoc-vien-duoi-18"
              : rosterData.classInfo.pilot
                ? "lop-thi-diem"
                : "mac-dinh";
            renderView();
          },
        }),
      ]),
      el("h1", { className: "goi6-station-heading goi6-station-heading--top" }, GOI6_COPY.c3.tempTitle),
    ]);

    const main = el("main", { className: "goi6-station-main" }, [
      el(
        "form",
        {
          className: "goi6-temp-form",
          onSubmit: handleTempSubmit,
        },
        [
          tempField,
          el("p", { className: "goi6-station-aside-note" }, GOI6_COPY.c3.tempHint),
          createButton({
            label: GOI6_COPY.c3.tempSubmitLabel,
            kind: "primary",
            size: "lg",
            fullWidth: false,
            type: "submit",
          }),
        ]
      ),
    ]);

    return [aside, main];
  }

  function buildRosterView() {
    const { classInfo, stationNumber, learners, online, pendingCount } = rosterData;
    const isEmpty = activeState === "chua-co-hoc-vien" || learners.length === 0;
    const showSearch =
      !isEmpty &&
      !classInfo.pilot &&
      !classInfo.under18;

    const gridHost = el("div", {
      className: "goi6-tile-grid",
      role: "group",
      "aria-label": classInfo.turnPromptTitle || "Danh sách học viên",
    });

    const searchWrap = showSearch
      ? el("div", { className: "goi6-search-wrap" }, [
          createInput({
            id: "c3-search-input",
            label: GOI6_COPY.c3.searchLabel,
            value: searchQuery,
            placeholder: GOI6_COPY.c3.searchPlaceholder,
            onInput: (ev) => {
              searchQuery = ev.target?.value ?? "";
              renderGridItems(gridHost);
            },
          }),
        ])
      : null;

    const aside = el("aside", { className: "goi6-station-aside" }, [
      createStationInfoBanner({
        stationNumber,
        classCode: classInfo.classCode,
        assignmentText: classInfo.assignmentText,
      }),
      !isEmpty && classInfo.turnPromptTitle
        ? el("h1", { className: "goi6-station-heading" }, classInfo.turnPromptTitle)
        : null,
      classInfo.under18 && classInfo.privacyNotice
        ? el("p", { className: "goi6-station-aside-note" }, classInfo.privacyNotice)
        : null,
      searchWrap,
      el("div", { className: "goi6-station-footer" }, [
        !isStatic && pendingCount === null ? null : createNetworkStatusLine({
          online: isStatic ? true : online,
          pendingCount: isStatic ? 0 : pendingCount,
        }),
        el(
          "button",
          {
            type: "button",
            className: "goi6-text-link",
            onClick: () => go?.("c6-thoat-tram"),
          },
          GOI6_COPY.c3.exitLinkLabel
        ),
      ]),
    ]);

    let main;
    if (isEmpty) {
      main = el("main", { className: "goi6-station-main" }, [
        el("div", { className: "goi6-empty-state" }, [
          el(
            isEmpty && !classInfo.turnPromptTitle ? "h1" : "h2",
            { className: "goi6-empty-state__title" },
            GOI6_COPY.c3.emptyTitle
          ),
          el("p", { className: "goi6-empty-state__body" }, GOI6_COPY.c3.emptyBody),
        ]),
      ]);
    } else {
      renderGridItems(gridHost);
      main = el("main", { className: "goi6-station-main" }, [
        gridHost,
        classInfo.pilot && classInfo.consentNotice
          ? el("p", { className: "goi6-grid-note" }, classInfo.consentNotice)
          : el(
              "button",
              {
                type: "button",
                className: "goi6-text-link",
                onClick: () => {
                  tempNameValue = "";
                  tempNameError = "";
                  activeState = "ten-chua-co";
                  renderView();
                },
              },
              GOI6_COPY.c3.missingNameLink
            ),
      ]);
    }

    const children = [aside, main];

    if (activeState === "xac-nhan-ten" && confirmLearner) {
      const displayTarget = confirmLearner.label;
      const descText = confirmLearner.under18
        ? `Kết quả lượt này sẽ được ghi dưới mã số ${displayTarget}.`
        : `Kết quả lượt này sẽ được ghi dưới tên ${displayTarget}.`;

      activeDialog = createDialog({
        id: "c3-confirm-learner-dialog",
        title: `Bạn là ${displayTarget}?`,
        description: descText,
        cancelLabel: GOI6_COPY.c3.confirmCancelLabel,
        confirmLabel: GOI6_COPY.c3.confirmOkLabel,
        onCancel: () => {
          confirmLearner = null;
          activeState = rosterData.classInfo.under18 ? "hoc-vien-duoi-18" : "mac-dinh";
          frame.setAttribute("data-state", activeState);
        },
        onConfirm: () => {
          startTurnForLearner(confirmLearner);
        },
      });
      children.push(activeDialog);

      if (typeof HTMLDialogElement === "undefined") {
        openDialog(activeDialog);
      } else {
        dialogOpenTimer = setTimeout(() => {
          if (activeDialog && activeDialog.isConnected) {
            openDialog(activeDialog);
          }
        }, 0);
      }
    }

    return children;
  }

  function renderView() {
    clearConfirmDialog();
    frame.setAttribute("data-state", activeState);

    if (activeState === "ten-chua-co") {
      frame.replaceChildren(...buildTempNameView());
      return;
    }
    frame.replaceChildren(...buildRosterView());
  }

  renderView();

  frame.destroy = () => {
    clearConfirmDialog();
  };

  return frame;
}

export default {
  id: "c3-chon-ten",
  orientation: "landscape",
  render,
};
