/**
 * Màn C4 — Lượt tập & Lượt kiểm tra tại trạm (ngang 844×390).
 * Figma:
 * - 86:587 (`dang-ep`): kế thừa HUD B6 của Gói 4 (vòng nhịp + 1 lời nhắc + viền 5 đoạn, KHÔNG số lần ép)
 * - 92:872 (`huy-luot`): không thấy người > 30s -> tự huỷ lượt về C3, không ghi kết quả
 * - 82:328 (`kiem-tra-ban-dung`): bài kiểm tra gặp lỗi nguy hiểm -> dừng và sửa (`STATION_TEST_DANGER_MODE = "dung"`)
 * - 82:336 (`kiem-tra-ban-chi-ghi`): bài kiểm tra gặp lỗi nguy hiểm -> chỉ ghi lại, chạy tiếp (`STATION_TEST_DANGER_MODE = "chi-ghi"`)
 */

import { el, tnum } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { C4_HUD_FIXTURES, GOI6_COPY } from "../../fixtures/goi6.js";
import { createB6HudRenderer } from "../goi4/session-view.js";
import {
  SESSION_COPY,
  createFakeVision,
  createSessionAudio,
  createSessionEngine,
  resolveScenarioMeta,
} from "../../session/index.js";
import {
  getStationSession,
  getStationTestDangerMode,
  isStationOnline,
  recordStationTurnResult,
} from "./station-api.js";
import { ensureResultUuid } from "./station-remote.js";
import { ensureGoi6Stylesheet, isStaticStatePreview } from "./shared.js";

const VALID_STATES = [
  "dang-ep",
  "huy-luot",
  "kiem-tra-ban-dung",
  "kiem-tra-ban-chi-ghi",
];

function buildCancelledTurnDom({ remainingSec = 5, onBackToRoster }) {
  return el(
    "section",
    {
      className: "goi6-station-frame",
      dataset: {
        screen: "c4-luot-tap",
        state: "huy-luot",
      },
    },
    [
      el("aside", { className: "goi6-station-aside" }, [
        el(
          "h1",
          { className: "goi6-station-heading goi6-station-heading--top" },
          GOI6_COPY.c4.cancelledTitle
        ),
      ]),
      el("main", { className: "goi6-station-main" }, [
        el("div", { className: "goi6-temp-form" }, [
          el("p", { className: "goi6-station-aside-desc" }, GOI6_COPY.c4.cancelledBody),
          el("p", { className: "goi6-station-aside-note" }, [
            `${GOI6_COPY.c4.cancelledAutoReturnPrefix} `,
            tnum(String(remainingSec)),
            ` ${GOI6_COPY.c4.cancelledAutoReturnSuffix}`,
          ]),
          createButton({
            label: GOI6_COPY.c4.cancelledButton,
            kind: "primary",
            size: "lg",
            fullWidth: false,
            onClick: onBackToRoster,
          }),
        ]),
      ]),
    ]
  );
}

function buildSaveFailedDom({ onRetry, retrying = false }) {
  return el(
    "section",
    {
      className: "goi6-station-frame",
      dataset: {
        screen: "c4-luot-tap",
        state: "luu-that-bai",
      },
    },
    [
      el("aside", { className: "goi6-station-aside" }, [
        el(
          "h1",
          {
            className: "goi6-station-heading goi6-station-heading--top",
            role: "alert",
          },
          "Chưa lưu được kết quả."
        ),
        el("div", { className: "goi6-aside-art", "aria-hidden": "true" }, [
          el("img", {
            src: "./assets/illustrations/mat-mang.webp",
            alt: "",
            width: 220,
            height: 165,
          }),
        ]),
      ]),
      el("main", { className: "goi6-station-main" }, [
        el("div", { className: "goi6-temp-form" }, [
          createButton({
            label: "Thử lại",
            kind: "primary",
            size: "lg",
            fullWidth: false,
            disabled: retrying,
            attrs: { "aria-label": "Thử lưu lại kết quả lượt này" },
            onClick: onRetry,
          }),
        ]),
      ]),
    ]
  );
}

function adaptAssessmentHudState(engineState, { dangerMode, sessionTitle = "Kiểm tra trước" }) {
  const contextText = `${sessionTitle} · CPR`;

  if (dangerMode === "dung" && engineState.status === "danger") {
    return {
      ...engineState,
      screenId: "c4-luot-tap",
      stateKey: "kiem-tra-ban-dung",
      contextText,
      timerPrefix: "",
      timerValue: "",
      timerText: GOI6_COPY.c4.assessmentTimerText,
    };
  }

  return {
    ...C4_HUD_FIXTURES["kiem-tra-ban-chi-ghi"],
    contextText,
    progress: engineState.progress || C4_HUD_FIXTURES["kiem-tra-ban-chi-ghi"].progress,
  };
}

function summarizeTurnForC5(result) {
  if (result.outcome === "pass") {
    return {
      outcome: "pass",
      primaryIssue: GOI6_COPY.c5.defaultPassPrimary,
      primaryCount: "",
      primaryUnit: "",
      adviceText: GOI6_COPY.c5.defaultPassAdvice,
    };
  }

  if (Array.isArray(result.dangerErrors) && result.dangerErrors.length > 0) {
    const firstDanger = result.dangerErrors[0];
    return {
      outcome: "fail",
      primaryIssue: firstDanger.shortLabel || firstDanger.label || "Có lỗi nguy hiểm",
      primaryCount: "",
      primaryUnit: "",
      adviceText: GOI6_COPY.c5.defaultFailAdvice,
    };
  }

  const handsOff = Number(result.metrics?.handsOffCount || 0);
  if (handsOff > 0) {
    return {
      outcome: "fail",
      primaryIssue: GOI6_COPY.c5.defaultFailPrimary,
      primaryCount: String(handsOff),
      primaryUnit: GOI6_COPY.c5.defaultFailUnit,
      adviceText: GOI6_COPY.c5.defaultFailAdvice,
    };
  }

  return {
    outcome: "fail",
    primaryIssue: "Nhịp ép chưa đều",
    primaryCount: "",
    primaryUnit: "",
    adviceText: GOI6_COPY.c5.defaultFailAdvice,
  };
}

export async function render(ctx) {
  const { params = {}, store, go } = ctx || {};
  const doc = globalThis.document;
  await ensureGoi6Stylesheet(doc, { includeGoi4: true });

  const isStatic = isStaticStatePreview(params, VALID_STATES);

  // =========================================================================
  // 1. CHẾ ĐỘ XEM MẪU TĨNH (?state=...) ĐỐI CHIẾU FIGMA & CHỤP ẢNH
  // =========================================================================
  if (isStatic) {
    const stateKey = params.state;
    if (stateKey === "huy-luot") {
      const cancelledNode = buildCancelledTurnDom({
        remainingSec: 5,
        onBackToRoster: () => go?.("c3-chon-ten"),
      });
      cancelledNode.destroy = () => {};
      return cancelledNode;
    }

    const fixture = C4_HUD_FIXTURES[stateKey] || C4_HUD_FIXTURES["dang-ep"];
    const renderer = createB6HudRenderer(fixture, {
      showCameraScene: true,
      onPause: () => go?.("c3-chon-ten"),
      doc,
    });
    renderer.hud.setAttribute("data-screen", "c4-luot-tap");
    renderer.hud.setAttribute("data-state", stateKey);
    renderer.hud.destroy = () => {};
    return renderer.hud;
  }

  // =========================================================================
  // 2. CHẾ ĐỘ LƯỢT TẬP / KIỂM TRA THỜI GIAN THỰC (TÁI SỬ DỤNG ENGINE + HUD GÓI 4)
  // =========================================================================
  const { session, classInfo } = await getStationSession(store, {
    fallbackClassKey: params.classKey || "ctd-07-tap",
  });

  // Chụp cố định ngữ cảnh lượt ngay khi bắt đầu để dùng nhất quán cho lần gửi đầu và mọi lần "Thử lại"
  const turnSnapshot = {
    sessionId: session.sessionId || classInfo.sessionId || null,
    classKey: classInfo.classKey,
    learner: session.activeLearner ? JSON.parse(JSON.stringify(session.activeLearner)) : null,
    resultId: ensureResultUuid(),
  };

  const isAssessmentTurn =
    params.mode === "kiem-tra" ||
    params.test === "1" ||
    Boolean(classInfo.isAssessment);

  const dangerMode = getStationTestDangerMode(store, params.dangerMode || null);

  const isFakeMode = Boolean(params.fake);
  const fakeMeta = isFakeMode ? resolveScenarioMeta(params.fake, "cpr") : null;

  const moduleId = classInfo.module || "cpr";
  const variant = classInfo.variant || "duoi-nuoc";
  const level = isAssessmentTurn ? 3 : classInfo.level || 2;
  const skillId = isAssessmentTurn ? null : classInfo.skillId || null;
  const prop = classInfo.prop || "bup-be";

  let destroyed = false;
  let turnFinished = false;
  let cancelledMode = false;
  let cancelCountdownTimer = null;
  let activeVisionRef = null;
  let mediaStream = null;
  let ownsCameraStream = false;

  // Khi STATION_TEST_DANGER_MODE === "chi-ghi", các lỗi nguy hiểm được ghi ngầm ở đây mà không dừng engine
  const silentDangerErrors = [];
  let prevSilentDollLifted = false;

  const beepVol = session.beep?.defaultVolumePct ?? 45;
  const audio = createSessionAudio({
    metronomeEnabled: !isAssessmentTurn,
    voiceVolume: isAssessmentTurn ? 0 : beepVol,
    onSpeakingChange: (speaking) => {
      if (!destroyed && !cancelledMode && engine && renderer) {
        const viewState = isAssessmentTurn
          ? adaptAssessmentHudState(engine.getState(), {
              dangerMode,
              sessionTitle: classInfo.sessionTitle,
            })
          : engine.getState();
        renderer.applyState(viewState, speaking);
      }
    },
  });

  const protoProbe = createSessionEngine({
    module: moduleId,
    variant,
    level,
    skillId,
  }).protocol;

  // Ở trạm lớp học, lượt tập đi vào trọng tâm hoặc kịch bản fake được chọn
  const initialStepIndex =
    isFakeMode && fakeMeta?.startsAtCompression && params.full !== "1"
      ? Math.max(0, protoProbe.steps.length - 1)
      : isAssessmentTurn && params.full !== "1"
        ? Math.max(0, protoProbe.steps.length - 1)
        : 0;

  let engine = null;
  let renderer = null;

  const hostNode = el("div", {
    className: "b6-screen-host",
    dataset: {
      screen: "c4-luot-tap",
      assessment: isAssessmentTurn ? "true" : "false",
      dangerMode,
    },
  });

  async function finalizeTurn(rawEngineResult) {
    if (turnFinished || cancelledMode) {
      return;
    }
    turnFinished = true;
    audio.stopMetronome();

    const mergedDangerErrors = [
      ...(rawEngineResult.dangerErrors || []),
      ...silentDangerErrors,
    ];
    const effectiveOutcome =
      mergedDangerErrors.length > 0 ? "fail" : rawEngineResult.outcome === "pass" ? "pass" : "fail";

    const c5Summary = summarizeTurnForC5({
      ...rawEngineResult,
      outcome: effectiveOutcome,
      dangerErrors: mergedDangerErrors,
    });

    const turnPayload = {
      turnId: turnSnapshot.resultId,
      timestamp: new Date().toISOString(),
      sessionId: turnSnapshot.sessionId,
      classKey: turnSnapshot.classKey,
      ...(turnSnapshot.learner ? { learner: turnSnapshot.learner } : {}),
      isAssessment: isAssessmentTurn,
      outcome: effectiveOutcome,
      primaryIssue: c5Summary.primaryIssue,
      primaryCount: c5Summary.primaryCount,
      primaryUnit: c5Summary.primaryUnit,
      adviceText: c5Summary.adviceText,
      dangerErrors: mergedDangerErrors,
      metrics: rawEngineResult.metrics,
    };

    let retryingSave = false;
    let firstSave = true;
    const onlineAtCapture = isStationOnline(store);

    const persistAndNavigate = async () => {
      if (destroyed || retryingSave) {
        return;
      }
      retryingSave = true;
      let saved = null;
      try {
        const liveCapture = firstSave && onlineAtCapture;
        firstSave = false;
        saved = await recordStationTurnResult(store, turnPayload, { liveCapture });
      } finally {
        retryingSave = false;
      }

      if (destroyed) {
        return;
      }

      if (saved && !saved.synced && saved.persisted === false) {
        hostNode.setAttribute("data-state", "luu-that-bai");
        hostNode.replaceChildren(
          buildSaveFailedDom({
            retrying: false,
            onRetry: () => {
              persistAndNavigate();
            },
          })
        );
        return;
      }

      if (isAssessmentTurn) {
        await go?.("c5t-da-ghi-lai");
      } else {
        await go?.("c5-ket-qua-ngan");
      }
    };

    await persistAndNavigate();
  }

  function switchToCancelledTurn() {
    if (cancelledMode || turnFinished || destroyed) {
      return;
    }
    cancelledMode = true;
    audio.stopMetronome();
    activeVisionRef?.stop?.();

    let remaining = 5;
    const renderCancelCountdown = () => {
      if (destroyed) {
        return;
      }
      const dom = buildCancelledTurnDom({
        remainingSec: remaining,
        onBackToRoster: () => {
          if (cancelCountdownTimer !== null) {
            clearTimeout(cancelCountdownTimer);
            cancelCountdownTimer = null;
          }
          go?.("c3-chon-ten");
        },
      });
      hostNode.setAttribute("data-state", "huy-luot");
      hostNode.replaceChildren(dom);
    };

    renderCancelCountdown();

    const stepMs = params.fast === "1" ? 40 : 1000;
    const tick = () => {
      if (destroyed) {
        return;
      }
      if (remaining > 1) {
        remaining -= 1;
        renderCancelCountdown();
        cancelCountdownTimer = setTimeout(tick, stepMs);
      } else {
        go?.("c3-chon-ten");
      }
    };
    cancelCountdownTimer = setTimeout(tick, stepMs);
  }

  engine = createSessionEngine({
    module: moduleId,
    variant,
    level,
    skillId,
    prop,
    initialStepIndex,
    // Trong bản "chỉ ghi" của bài kiểm tra, vô hiệu dừng phiên do khoảng nghỉ để bài chạy liền mạch
    ...(isAssessmentTurn && dangerMode === "chi-ghi"
      ? {
          longPauseDangerSec: 1e9,
          skipCompressDangerSec: 1e9,
        }
      : {}),
    onResetCycleCount: () => {
      activeVisionRef?.meter?.resetCount?.();
    },
    onResetMeter: () => {
      activeVisionRef?.meter?.reset?.();
    },
    onComplete: (res) => {
      finalizeTurn(res);
    },
  });

  const initialEngineState = engine.getState();
  const initialViewState = isAssessmentTurn
    ? adaptAssessmentHudState(initialEngineState, {
        dangerMode,
        sessionTitle: classInfo.sessionTitle,
      })
    : initialEngineState;

  const canTryRealCamera =
    !isFakeMode &&
    params.noCamera !== "1" &&
    typeof globalThis.navigator !== "undefined" &&
    Boolean(globalThis.navigator.mediaDevices?.getUserMedia);

  renderer = createB6HudRenderer(initialViewState, {
    showCameraScene: !canTryRealCamera,
    onPause: () => {
      if (isAssessmentTurn) {
        go?.("c3-chon-ten");
        return;
      }
      const next = engine.togglePause();
      audio.syncState(next);
      renderer.applyState(next, audio.isSpeaking());
    },
    doc,
  });

  hostNode.appendChild(renderer.hud);

  function onVisionFrame(rawMsg) {
    if (destroyed || cancelledMode || turnFinished) {
      return null;
    }

    let msgForEngine = rawMsg;

    // Xử lý cờ cấu hình `STATION_TEST_DANGER_MODE` khi đang làm bài kiểm tra
    if (isAssessmentTurn && dangerMode === "chi-ghi") {
      const liftedNow = Boolean(rawMsg?.signals?.doll_lifted);
      if (liftedNow && !prevSilentDollLifted) {
        silentDangerErrors.push({
          code: "doll_lifted",
          label: SESSION_COPY.dangerLiftResultLabel,
          shortLabel: SESSION_COPY.dangerLiftShortLabel,
          atSec: Math.round(Number(rawMsg?.t || 0)),
          resolvedAfterSec: null,
        });
      }
      prevSilentDollLifted = liftedNow;

      if (liftedNow) {
        msgForEngine = {
          ...rawMsg,
          signals: {
            ...(rawMsg.signals || {}),
            doll_lifted: false,
          },
        };
      }
    }

    const nextEngineState = engine.onFrame(msgForEngine);

    // Quy tắc C4 Spec: Không thấy ai trước máy quá 30 giây -> tự huỷ lượt về C3, không ghi lại
    if (nextEngineState.stopped) {
      switchToCancelledTurn();
      return nextEngineState;
    }

    if (!isAssessmentTurn) {
      audio.syncState(nextEngineState);
    }

    const viewState = isAssessmentTurn
      ? adaptAssessmentHudState(nextEngineState, {
          dangerMode,
          sessionTitle: classInfo.sessionTitle,
        })
      : nextEngineState;

    hostNode.setAttribute("data-state", viewState.stateKey || "dang-ep");
    renderer.applyState(viewState, audio.isSpeaking());
    return viewState;
  }

  if (isFakeMode) {
    const speedNum = Number(params.speed) > 0 ? Number(params.speed) : 1;
    const fakeVision = createFakeVision({
      scenario: fakeMeta.scenario,
      speed: speedNum,
      onFrame: onVisionFrame,
    });
    activeVisionRef = fakeVision;
    if (!isAssessmentTurn) {
      audio.syncState(engine.getState());
    }
    fakeVision.start();
  } else if (canTryRealCamera) {
    const videoEl = el("video", {
      className: "b6-live-camera__video",
      autoplay: true,
      playsinline: true,
      muted: true,
    });
    const liveCameraLayer = el(
      "div",
      { className: "b6-live-camera", "aria-hidden": "true" },
      [videoEl, el("div", { className: "session-camera__scrim" })]
    );
    hostNode.classList.add("b6-screen-host--live");
    hostNode.replaceChildren(liveCameraLayer, renderer.hud);

    (async () => {
      try {
        ownsCameraStream = true;
        mediaStream = await globalThis.navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (destroyed) {
          for (const tr of mediaStream.getTracks()) {
            tr.stop();
          }
          return;
        }
        videoEl.srcObject = mediaStream;
        await videoEl.play?.().catch?.(() => {});
        const { createVision } = await import("../../../vision/pose.js");
        if (destroyed) {
          return;
        }
        const visionInstance = await createVision({ onFrame: onVisionFrame });
        activeVisionRef = visionInstance;
        await visionInstance.attach(videoEl);
      } catch {
        if (!destroyed) {
          hostNode.classList.remove("b6-screen-host--live");
          const fallback = createB6HudRenderer(initialViewState, {
            showCameraScene: true,
            onPause: () => go?.("c3-chon-ten"),
            doc,
          });
          renderer = fallback;
          hostNode.replaceChildren(fallback.hud);
        }
      }
    })();
  }

  // Phơi hàm điều khiển cho kiểm thử tự động trên Node (không ảnh hưởng giao diện người dùng)
  hostNode.feedFrame = onVisionFrame;
  hostNode.finishTurnNow = async (overrideOutcome = null) => {
    const baseRes = engine.getResult() || {
      outcome: overrideOutcome || "pass",
      dangerErrors: [],
      metrics: { handsOffCount: 0, depth: "chưa đo" },
    };
    await finalizeTurn(
      overrideOutcome ? { ...baseRes, outcome: overrideOutcome } : baseRes
    );
  };
  hostNode.getRecordedSilentDangers = () => [...silentDangerErrors];

  hostNode.destroy = () => {
    if (destroyed) {
      return;
    }
    destroyed = true;
    if (cancelCountdownTimer !== null) {
      clearTimeout(cancelCountdownTimer);
      cancelCountdownTimer = null;
    }
    activeVisionRef?.close?.();
    if (ownsCameraStream && mediaStream) {
      for (const tr of mediaStream.getTracks?.() || []) {
        try {
          tr.stop();
        } catch {
          // ignore
        }
      }
      mediaStream = null;
    }
    audio.destroy();
  };

  return hostNode;
}

export default {
  id: "c4-luot-tap",
  orientation: "landscape",
  render,
};
