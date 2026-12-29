/**
 * Màn B5 — Mục tiêu cấp 1, tình huống cấp 3 & đếm ngược (ngang 844×390).
 * Figma: 80:134 (mục tiêu cấp 1) · 80:148 (tình huống cấp 3) · 80:162 (đếm ngược).
 *
 * Quy tắc bắt buộc:
 * - Tái sử dụng luồng camera + đối tượng `vision` đang mở từ B4 qua `store.getActiveVision()`.
 * - CPR đếm 5 → 1 rồi "Bắt đầu" (Owner duyệt 04/12); Cầm máu giữ 3–2–1.
 * - Đếm ngược xong -> thay mục lịch sử bằng B6 và dùng tiếp camera hiện tại.
 */

import { el, tnum } from "../../components/dom.js";
import { createSessionTopBar } from "../../components/session-topbar.js";
import { promptSizeClass } from "../../components/session-hud.js";
import { B5_MUC_TIEU_FIXTURES, LIVE_B5_PRESETS } from "../../fixtures/goi3.js";
import { SESSION_COPY } from "../../session/steps.js";
import { A1_3_CAP3_CONTENT } from "../../fixtures/goi2.js";
import { evaluateVariantProgress } from "../goi2/progress-logic.js";
import {
  createSessionCameraBackdrop,
  isStaticStatePreview,
  pickSessionFlowParams,
  speakVietnamese,
  stopSpeaking,
} from "./shared.js";

const VALID_STATES = ["muc-tieu-cap-1", "tinh-huong-cap-3", "dem-nguoc"];
const CPR_COUNTDOWN_SEC = 5;

/** Số lần đạt liên tiếp thật của kỹ năng; chỉ hứa mở bài khi lần này đủ 3 và còn bài camera đang khoá. */
function withLiveStreak(spec, progress, skillId) {
  const cameraRows = progress.skills.rows.filter((row) => row.kind === "camera");
  const index = cameraRows.findIndex((row) => row.id === skillId);
  const row = cameraRows[index];
  const opensNext = row && !row.done && row.streak === 2 && cameraRows[index + 1]?.unlocked === false;
  return {
    ...spec,
    streakRatio: `${row?.streak ?? 0}/3`,
    streakSuffix: opensNext ? spec.streakSuffix : ".",
  };
}

function resolveLiveIntroSpec(params = {}, store = null) {
  const moduleKey = params.module === "cam-mau" ? "cam-mau" : "cpr";
  const levelNum = Number(params.cap || params.level || 1);
  const progress = evaluateVariantProgress(store, moduleKey, params.variant);

  if (moduleKey === "cam-mau") {
    if (levelNum === 3) {
      return LIVE_B5_PRESETS.camMauCap3;
    }
    if (levelNum === 2) {
      return LIVE_B5_PRESETS.camMauCap2;
    }
    return withLiveStreak(LIVE_B5_PRESETS.camMauCap1, progress, params.skill || "giu-ep-60-giay");
  }

  if (levelNum === 3) {
    const spec = B5_MUC_TIEU_FIXTURES["tinh-huong-cap-3"];
    if (progress.variant === "duoi-nuoc") {
      return spec;
    }
    const scenario = A1_3_CAP3_CONTENT.cprOptions.find(({ id }) => id === progress.variant);
    return {
      ...spec,
      contextText: `CPR · Cấp 3 · ${progress.variantLabel}`,
      prompt: `${scenario.title}.`,
    };
  }
  if (levelNum === 2) {
    return LIVE_B5_PRESETS.cprCap2;
  }
  return params.skill === "dat-tay"
    ? withLiveStreak(LIVE_B5_PRESETS.cprCap1DatTay, progress, "dat-tay")
    : withLiveStreak(B5_MUC_TIEU_FIXTURES["muc-tieu-cap-1"], progress, "ep-dung-nhip");
}

export function render(ctx) {
  const { params = {}, store, go, back } = ctx;
  const isStatic = isStaticStatePreview(params, VALID_STATES);
  const isFake = params.fake === "1";
  const moduleKey = params.module === "cam-mau" ? "cam-mau" : "cpr";
  const settings = store?.getSettings?.() || { voiceVolume: 80 };

  let destroyed = false;
  let forwardingVision = false;
  let stepTimer = null;

  const activeVision = !isStatic ? store?.getActiveVision?.() || null : null;
  const liveVideo = activeVision?.video || null;

  const initialStateKey = VALID_STATES.includes(params.state)
    ? params.state
    : "muc-tieu-cap-1";

  const introSpec = isStatic
    ? B5_MUC_TIEU_FIXTURES[initialStateKey]
    : resolveLiveIntroSpec(params, store);

  let currentPhase =
    isStatic && initialStateKey === "dem-nguoc" ? "countdown" : introSpec.mode;
  let countdownValue = B5_MUC_TIEU_FIXTURES["dem-nguoc"].countdown;

  const frame = el("section", {
    className: "session-frame goi3-session",
    "data-v2-mode": "practice",
    dataset: {
      screen: "b5-muc-tieu",
      state: initialStateKey,
      phase: currentPhase,
    },
    "aria-labelledby": "b5-topbar-heading",
  });

  const backdropNode = createSessionCameraBackdrop({ videoEl: liveVideo });
  if (liveVideo && typeof liveVideo.play === "function") {
    liveVideo.play().catch(() => {});
  }

  const topBarNode = createSessionTopBar({
    contextText: introSpec.contextText,
    timerText: introSpec.timerText,
    onPause: () => {
      // Hủy ngay: back() qua lịch sử trình duyệt là bất đồng bộ, timer không được chen vào B6.
      if (moduleKey === "cpr") clearTimeout(stepTimer);
      forwardingVision = false;
      back(moduleKey === "cam-mau" ? "b1-dao-cu" : "b2-dat-may", pickSessionFlowParams(params, { module: moduleKey }));
    },
  });
  const h1El = topBarNode.querySelector(".session-topbar__context");
  if (h1El) {
    h1El.id = "b5-topbar-heading";
  }

  const mainStageEl = el("main", { className: "goi3-b5-main" });

  frame.appendChild(backdropNode);
  frame.appendChild(topBarNode);
  frame.appendChild(mainStageEl);

  function renderStage() {
    frame.setAttribute("data-phase", currentPhase);

    if (currentPhase === "countdown") {
      mainStageEl.setAttribute("class", "goi3-b5-main goi3-b5-main--center");
      const starting = countdownValue === 0;
      mainStageEl.replaceChildren(
        el(
          "p",
          {
            className: starting
              ? "goi3-b5-countdown goi3-b5-countdown--start"
              : "goi3-b5-countdown tnum",
            "aria-live": "assertive",
            "aria-label": starting ? "Bắt đầu" : `Bắt đầu sau ${countdownValue} giây`,
          },
          starting ? "Bắt đầu" : String(countdownValue)
        )
      );
      return;
    }

    mainStageEl.setAttribute("class", "goi3-b5-main");

    let subLineNode = null;
    if (introSpec.mode === "goal") {
      subLineNode = el("p", { className: "goi3-b5-sub" }, [
        `${introSpec.streakPrefix} `,
        tnum(introSpec.streakRatio),
        introSpec.streakSuffix,
      ]);
    } else if (introSpec.sub) {
      subLineNode = el("p", { className: "goi3-b5-sub" }, introSpec.sub);
    }

    mainStageEl.replaceChildren(
      el("div", { className: "goi3-b5-content" }, [
        el("p", { className: "goi3-b5-label" }, introSpec.label),
        el("p", { className: `goi3-b5-prompt ${promptSizeClass(introSpec.prompt, { mediumMax: 56 })}` }, introSpec.prompt),
        subLineNode,
        // Cầm máu đo bằng cảm ứng: nhắc đặt máy nằm ngửa và ép lên màn hình (plan mục 8).
        moduleKey === "cam-mau" && !isStatic
          ? el("p", { className: "goi3-b5-sub", dataset: { role: "touch-setup" } }, SESSION_COPY.bleedTouchSetup)
          : null,
      ])
    );
  }

  function finishCountdownAndEnterB6() {
    if (destroyed) {
      return;
    }
    forwardingVision = true;
    const targetB6Id = moduleKey === "cam-mau" ? "b6-cam-mau" : "b6-cpr";
    go(
      targetB6Id,
      pickSessionFlowParams(params, {
        module: moduleKey,
      }),
      { replace: true }
    );
  }

  function startCountdownSequence() {
    if (destroyed) {
      return;
    }
    const tickMs = params.fast === "1" ? 50 : isFake ? 250 : 1000;
    currentPhase = "countdown";
    countdownValue = moduleKey === "cpr" ? CPR_COUNTDOWN_SEC : 3;
    renderStage();

    const stepDown = () => {
      if (destroyed) {
        return;
      }
      if (countdownValue > 1) {
        countdownValue -= 1;
        renderStage();
        stepTimer = setTimeout(stepDown, tickMs);
      } else if (moduleKey === "cpr") {
        countdownValue = 0;
        renderStage();
        stepTimer = setTimeout(finishCountdownAndEnterB6, tickMs * 0.7);
      } else {
        finishCountdownAndEnterB6();
      }
    };

    stepTimer = setTimeout(stepDown, tickMs);
  }

  renderStage();

  if (!isStatic) {
    const levelNum = Number(params.cap || params.level || 1);
    if (!isFake && levelNum === 3 && introSpec.prompt) {
      const spokenStory = introSpec.sub
        ? `${introSpec.prompt} ${introSpec.sub}`
        : introSpec.prompt;
      speakVietnamese(spokenStory, { volumePct: settings.voiceVolume });
    }

    if (params.phase === "countdown") {
      startCountdownSequence();
    } else {
      const introHoldMs =
        params.fast === "1"
          ? 60
          : isFake
            ? 300
            : levelNum === 3
              ? 3200
              : 1800;
      stepTimer = setTimeout(startCountdownSequence, introHoldMs);
    }
  }

  frame.destroy = () => {
    destroyed = true;
    stopSpeaking();
    if (stepTimer !== null) {
      clearTimeout(stepTimer);
      stepTimer = null;
    }
    if (!forwardingVision && activeVision && typeof activeVision.close === "function") {
      activeVision.close();
      store?.clearActiveVision?.();
    }
  };

  return frame;
}

export default {
  id: "b5-muc-tieu",
  orientation: "landscape",
  render,
};
