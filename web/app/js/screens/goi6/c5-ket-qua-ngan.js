/**
 * Màn C5 — Kết quả ngắn cho lượt tập thường tại trạm (ngang 844×390).
 * Figma:
 * - 92:880 (`mac-dinh`): thanh trên "Trạm 2 · Nguyễn An" / "Đã gửi về lớp", 3 dòng tóm tắt,
 *   2 nút ("Người tiếp theo", "Không phải tôi"), dải trạng thái đáy ("CHƯA ĐẠT" / "ĐẠT").
 * - 92:900 (`khong-phai-toi`): chọn lại đúng học viên nếu bấm nhầm tên trước lượt tập.
 *
 * Tự về màn C3 sau 15 giây khi chạy luồng thực tế.
 */

import { el, tnum } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { createSessionStatusBand } from "../../components/session-status-band.js";
import { createSessionTopBar } from "../../components/session-topbar.js";
import { C5_REASSIGN_LEARNERS, GOI6_COPY } from "../../fixtures/goi6.js";
import {
  getClassRoster,
  getStationSession,
  reassignLastTurnLearner,
} from "./station-api.js";
import {
  createBackNavButton,
  createDarkSessionBackdrop,
  createInteractiveStationTile,
  ensureGoi6Stylesheet,
  isStaticStatePreview,
} from "./shared.js";

const VALID_STATES = ["mac-dinh", "khong-phai-toi"];

export async function render(ctx) {
  const { params = {}, store, go } = ctx || {};
  const doc = globalThis.document;
  await ensureGoi6Stylesheet(doc);

  const isStatic = isStaticStatePreview(params, VALID_STATES);
  let activeState = VALID_STATES.includes(params.state) ? params.state : "mac-dinh";

  const { session } = await getStationSession(store);
  const rosterData = await getClassRoster(store);

  let autoCloseTimer = null;

  function clearAutoClose() {
    if (autoCloseTimer !== null) {
      clearTimeout(autoCloseTimer);
      autoCloseTimer = null;
    }
  }

  function buildReassignView() {
    const learnersList = isStatic
      ? C5_REASSIGN_LEARNERS.map((item) => ({
          id: item.id,
          label: item.displayLabel,
          tileState: item.tileState,
          statusText: item.statusText,
          consent: true,
        }))
      : rosterData.learners.filter((item) => item.tileState !== "busy");

    const tileNodes = learnersList.map((learner) =>
      createInteractiveStationTile({
        label: learner.label,
        statusText: isStatic ? "Chưa tập" : learner.statusText,
        state: isStatic ? "default" : learner.tileState === "done" ? "default" : learner.tileState,
        onClick: async () => {
          const updated = await reassignLastTurnLearner(store, learner);
          if (!isStatic && !updated) return;
          if (params.from === "c5t") {
            go?.("c5t-da-ghi-lai");
            return;
          }
          if (params.state === "khong-phai-toi" && isStatic) {
            go?.("c5-ket-qua-ngan", { state: "mac-dinh" });
            return;
          }
          activeState = "mac-dinh";
          mountCurrentView();
        },
      })
    );

    const node = el(
      "section",
      {
        className: "goi6-station-frame",
        dataset: {
          screen: "c5-ket-qua-ngan",
          state: "khong-phai-toi",
        },
      },
      [
        el("aside", { className: "goi6-station-aside" }, [
          el("div", { className: "goi6-nav-row" }, [
            createBackNavButton({
              label: GOI6_COPY.c5.reassignBackLabel,
              onClick: () => {
                if (params.from === "c5t") {
                  go?.("c5t-da-ghi-lai");
                  return;
                }
                if (isStatic) {
                  go?.("c5-ket-qua-ngan", { state: "mac-dinh" });
                  return;
                }
                activeState = "mac-dinh";
                mountCurrentView();
              },
            }),
          ]),
          el(
            "h1",
            { className: "goi6-station-heading goi6-station-heading--top" },
            GOI6_COPY.c5.reassignTitle
          ),
          el("p", { className: "goi6-station-aside-desc" }, GOI6_COPY.c5.reassignBody),
        ]),
        el("main", { className: "goi6-station-main" }, [
          el(
            "div",
            {
              className: "goi6-tile-grid",
              role: "group",
              "aria-label": GOI6_COPY.c5.reassignTitle,
            },
            tileNodes
          ),
          el(
            "button",
            {
              type: "button",
              className: "goi6-text-link",
              onClick: () =>
                go?.("c3-chon-ten", {
                  state: "ten-chua-co",
                  reassign: "1",
                  ...(params.from ? { from: params.from } : {}),
                }),
            },
            GOI6_COPY.c3.missingNameLink
          ),
        ]),
      ]
    );

    return node;
  }

  async function buildShortResultView() {
    const latestSession = (await getStationSession(store)).session;
    const record = !isStatic ? latestSession.lastTurnRecord : null;

    const stationNum = record?.stationNumber || latestSession.stationNumber || 2;
    const learnerName =
      record?.learnerLabel ||
      latestSession.activeLearner?.label ||
      (rosterData.classInfo.under18 && !isStatic ? "HS-01" : "Nguyễn An");

    const isPass = record ? record.outcome === "pass" : false;
    const synced = record ? Boolean(record.synced) : true;

    const topBar = createSessionTopBar({
      contextText: `Trạm ${stationNum} · ${learnerName}`,
      timerText: synced ? GOI6_COPY.c5.syncedTimerText : GOI6_COPY.c5.queuedTimerText,
      onPause: () => go?.("c3-chon-ten"),
    });

    let primaryChildren;
    if (record) {
      primaryChildren = record.primaryCount
        ? [
            `${record.primaryIssue} `,
            tnum(String(record.primaryCount)),
            record.primaryUnit ? ` ${record.primaryUnit}` : "",
          ]
        : record.primaryIssue || GOI6_COPY.c5.defaultPassPrimary;
    } else {
      primaryChildren = [
        `${GOI6_COPY.c5.defaultFailPrimary} `,
        tnum(GOI6_COPY.c5.defaultFailCount),
        ` ${GOI6_COPY.c5.defaultFailUnit}`,
      ];
    }

    const labelLine = isPass ? GOI6_COPY.c5.passHeading : GOI6_COPY.c5.failHeading;
    const adviceLine = record?.adviceText
      ? record.adviceText
      : isPass
        ? GOI6_COPY.c5.defaultPassAdvice
        : GOI6_COPY.c5.defaultFailAdvice;

    const band = createSessionStatusBand({
      state: isPass ? "ok" : "warn",
      label: isPass ? GOI6_COPY.c5.bandPass : GOI6_COPY.c5.bandFail,
      staticPosition: true,
      allowNonWarn: true,
    });
    band.classList.add("goi6-dark-band");

    const node = el(
      "section",
      {
        className: "session-frame",
        dataset: {
          screen: "c5-ket-qua-ngan",
          state: "mac-dinh",
          outcome: isPass ? "pass" : "fail",
        },
      },
      [
        createDarkSessionBackdrop(),
        topBar,
        el("main", { className: "goi6-dark-stage goi6-dark-stage--with-band" }, [
          el("p", { className: "goi6-dark-label" }, labelLine),
          el("p", { className: "goi6-dark-prompt" }, primaryChildren),
          el("p", { className: "goi6-dark-note" }, adviceLine),
          el("div", { className: "goi6-dark-actions" }, [
            createButton({
              label: GOI6_COPY.c5.nextPersonLabel,
              kind: "primary",
              size: "lg",
              fullWidth: false,
              onClick: () => {
                clearAutoClose();
                go?.("c3-chon-ten");
              },
            }),
            createButton({
              label: GOI6_COPY.c5.notMeLabel,
              kind: "secondary",
              size: "lg",
              fullWidth: false,
              onClick: () => {
                clearAutoClose();
                activeState = "khong-phai-toi";
                mountCurrentView();
              },
            }),
          ]),
        ]),
        band,
      ]
    );

    if (!isStatic) {
      const autoMs = params.fast === "1" ? 80 : 15000;
      autoCloseTimer = setTimeout(() => {
        go?.("c3-chon-ten");
      }, autoMs);
    }

    return node;
  }

  const wrapper = el("div", {
    dataset: {
      screenHost: "c5-ket-qua-ngan",
    },
  });

  async function mountCurrentView() {
    clearAutoClose();
    if (activeState === "khong-phai-toi") {
      wrapper.replaceChildren(buildReassignView());
    } else {
      const view = await buildShortResultView();
      wrapper.replaceChildren(view);
    }
  }

  await mountCurrentView();

  wrapper.destroy = () => {
    clearAutoClose();
  };

  return wrapper;
}

export default {
  id: "c5-ket-qua-ngan",
  orientation: "landscape",
  render,
};
