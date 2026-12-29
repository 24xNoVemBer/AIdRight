/**
 * Bộ dựng giao diện và điều phối vòng đời chung cho 3 màn Gói 4:
 * - b6-cpr (11 trạng thái)
 * - b6-cam-mau (2 trạng thái)
 * - b6x (2 trạng thái: gián đoạn, máy nóng)
 *
 * Hỗ trợ 3 chế độ hoạt động:
 * 1. Tĩnh (?state=<trạng-thái>): hiển thị đúng mẫu chuẩn Figma / Hi-Fi chốt để chụp ảnh và kiểm tra.
 * 2. Tín hiệu giả thời gian thực (?fake=<kịch-bản>): chạy bộ máy phiên tập + fake-vision 15 Hz + âm thanh.
 * 3. Phiên tập thật: nhận đối tượng vision từ B5 qua store.getActiveVision() (hoặc mở camera trước),
 *    chạy bộ máy phiên tập + WebAudio 110 bpm + speechSynthesis, kết thúc lưu SessionResult và sang B7.
 */

import { el, tnum } from "../../components/dom.js";
import { createButton } from "../../components/button.js";
import { createPracticeShell } from "../../components/practice-shell.js";
import { createSessionHud, resolveLevel } from "../../components/session-hud.js";
import { getGoi4Fixture } from "../../fixtures/goi4.js";
import { createCameraRecoveryStage, openPracticeCamera, routeCameraDenial } from "../goi3/b4-can-chinh.js";
import { pickSessionFlowParams } from "../goi3/shared.js";
import { toPracticeVM } from "../../session/practice-state-map.js";
import { isFakeVisionRequested } from "../../session/fake-vision.js";
import { createTouchHoldTracker } from "../../session/touch-hold.js";
import {
  createSessionEngine,
  createFakeVision,
  resolveScenarioMeta,
  createSessionAudio,
  SESSION_COPY,
} from "../../session/index.js";

// Trạng thái an toàn / vòng đời giữ nguyên ở Cấp 3 (I-OWN-4)
const L3_KEPT_STATES = new Set(["mat-khung", "da-dung", "gian-doan", "may-nong"]);

/** Cấp 3: chiếu mọi pha tập thường về một vỏ trung tính, không gợi ý, không phản hồi kỹ thuật. */
function presentViewState(viewState) {
  const level = resolveLevel(viewState.level, viewState.contextText);
  if (
    level !== 3 ||
    viewState.status === "danger" ||
    L3_KEPT_STATES.has(viewState.stateKey)
  ) {
    return { ...viewState, level };
  }
  const isNeutralPhase = ["cham", "nhanh", "dung-nhip", "tay-roi-nguc"].includes(
    viewState.stateKey
  );
  return {
    ...viewState,
    level,
    stateKey: isNeutralPhase ? "dang-do" : viewState.stateKey,
    status: "measuring",
    prompt: SESSION_COPY.level3SilentPrompt,
    note: "",
    countdownParts: null,
    rateRing: null,
    holdTimer: null,
    warning: null,
  };
}

function computeRenderSignature(viewState, audioPlaying, audioUnavailable) {
  const segKey = Array.isArray(viewState.progress?.segments)
    ? viewState.progress.segments.join(",")
    : "";
  const actKey = Array.isArray(viewState.actions)
    ? viewState.actions.map((a) => `${a.id}:${a.label}`).join("|")
    : "";
  return [
    viewState.level,
    viewState.stateKey,
    viewState.hudMode,
    viewState.status,
    viewState.contextText,
    viewState.timerPrefix,
    viewState.timerValue,
    viewState.timerText,
    viewState.rateRing?.visible ? viewState.rateRing.state : "none",
    viewState.rateRing?.bpm ?? "null",
    viewState.holdTimer?.visible ? viewState.holdTimer.state : "none",
    viewState.holdTimer?.elapsedText || "",
    viewState.holdTimer?.targetText || "",
    viewState.prompt,
    viewState.note || "",
    viewState.warning?.label || "",
    viewState.danger?.code || "",
    viewState.danger?.command || "",
    viewState.danger?.reason || "",
    segKey,
    viewState.progress?.valueText || "",
    audioPlaying ? "audio:1" : "audio:0",
    audioUnavailable,
    actKey,
  ].join("::");
}

function buildHudProps(viewState, { audioPlaying = false, showCameraScene = true, onPause = null } = {}) {
  const isDanger = viewState.status === "danger";
  const isBleedLifted =
    viewState.hudMode === "bleed" &&
    (viewState.status === "danger" || viewState.holdTimer?.state === "lifted");

  return {
    level: viewState.level,
    mode: viewState.hudMode || "cpr",
    status: viewState.status || "ok",
    holdState: isBleedLifted ? "lifted" : viewState.holdTimer?.state || "ok",
    contextText: viewState.contextText,
    timerPrefix: viewState.timerPrefix || "",
    timerValue: viewState.timerValue || "",
    timerText: viewState.timerText || "",
    timerAriaLabel: viewState.timerAriaLabel || "",
    bpm: viewState.rateRing?.visible ? viewState.rateRing.bpm : null,
    rateZone: viewState.rateRing?.visible ? viewState.rateRing.state : null,
    holdElapsedText: viewState.holdTimer?.elapsedText || "0:00",
    holdTargetText: "", // MED-01: chưa duyệt mốc giữ ép, chỉ đếm xuôi
    promptText: isDanger ? "" : viewState.prompt,
    warningLabel: viewState.warning?.label || "",
    dangerCommand: viewState.danger?.command || "",
    dangerReason: viewState.danger?.reason || "",
    dangerNote: viewState.danger?.note || "",
    dangerInteractive: true,
    progressSegments: viewState.progress?.segments || null,
    progressCurrent: viewState.progress?.current || 1,
    progressTotal: viewState.progress?.total || 5,
    progressValueText: viewState.progress?.valueText || "",
    audioPlaying,
    showCameraScene,
    headingTag: "h1",
    onPause,
  };
}

function decorateHudDom(hud, viewState, { onAction = null, audioUnavailable = false, doc } = {}) {
  hud.setAttribute("data-screen-state", viewState.stateKey || "");

  if (audioUnavailable && viewState.status !== "danger") {
    hud.querySelector(".session-topbar__right")?.appendChild(el("span", {
      className: "session-topbar__timer",
      role: "status",
    }, "Không phát được lời nhắc", doc));
  }

  const stage = hud.querySelector(".session-stage");
  if (stage) {
    stage.setAttribute("role", "main");
    if (viewState.hudMode === "step") {
      stage.classList.add("session-stage--step");
      if (viewState.note) {
        const noteChildren = viewState.countdownParts
          ? [
              viewState.countdownParts.before,
              tnum(viewState.countdownParts.secText),
              viewState.countdownParts.after,
            ]
          : viewState.note;
        stage.appendChild(
          el("p", { className: "b6-stage-note" }, noteChildren, doc)
        );
      }

    }
    if (Array.isArray(viewState.actions) && viewState.actions.length > 0) {
      stage.classList.add("session-stage--with-actions");
      const actionButtons = viewState.actions.map((act) =>
        createButton({
          label: act.label,
          kind: act.kind || "secondary",
          size: "lg",
          fullWidth: false,
          onClick: () => onAction?.(act.id, viewState),
        })
      );
      stage.appendChild(
        el("div", { className: "b6-stage-actions" }, actionButtons, doc)
      );
    }
  }
}

/**
 * Bộ dựng HUD cũ dành cho các kiểm thử tương thích component.
 */
export function createB6HudRenderer(initialViewState, options = {}) {
  const {
    showCameraScene = true,
    onPause = null,
    onAction = null,
    doc = globalThis.document,
  } = options;

  let currentAudioPlaying = Boolean(options.audioPlaying);
  let currentAudioUnavailable = false;
  let lastSignature = "";

  const initialView = presentViewState(initialViewState);
  const initialProps = buildHudProps(initialView, {
    audioPlaying: currentAudioPlaying,
    showCameraScene,
    onPause,
  });

  const hud = createSessionHud(initialProps);

  function applyState(rawViewState, audioPlaying = currentAudioPlaying, audioUnavailable = currentAudioUnavailable) {
    const viewState = presentViewState(rawViewState);
    currentAudioPlaying = Boolean(audioPlaying);
    currentAudioUnavailable = Boolean(audioUnavailable);
    const sig = computeRenderSignature(viewState, currentAudioPlaying, currentAudioUnavailable);
    if (sig === lastSignature) {
      return hud;
    }
    lastSignature = sig;

    const nextProps = buildHudProps(viewState, {
      audioPlaying: currentAudioPlaying,
      showCameraScene,
      onPause,
    });

    hud.update(nextProps);
    decorateHudDom(hud, viewState, { onAction, audioUnavailable: currentAudioUnavailable, doc });
    return hud;
  }

  // Khởi tạo trang trí lần đầu
  lastSignature = computeRenderSignature(initialView, currentAudioPlaying, currentAudioUnavailable);
  decorateHudDom(hud, initialView, { onAction, doc });

  return {
    hud,
    applyState,
  };
}

function createB6PracticeRenderer(root, handlers, context) {
  const shell = createPracticeShell(root, handlers);
  let unavailable = false;
  let elapsedTimer = null;

  function applyState(viewState, audioPlaying = false, audioUnavailable = unavailable) {
    unavailable = audioUnavailable;
    const projected = presentViewState({
      ...viewState,
      level: context.level ?? viewState.level,
      // Engine đo thời gian chờ ở bước tự xác nhận. Kết quả của bước vẫn là chưa chấm.
      status: viewState.stateKey === "buoc-tu-xac-nhan" ? "unscored" : viewState.status,
    });
    const [moduleLabel, levelLabel, fixtureStep] = (viewState.contextText || "").split(" · ");
    const isL3 = projected.level === 3;
    const showScenario = context.module === "cpr" && viewState.level === 3;
    const title = isL3 && !showScenario
      ? [moduleLabel, levelLabel?.replace(/Cấp [12]/, "Cấp 3")].filter(Boolean).join(" · ")
      : undefined;
    const vm = toPracticeVM(projected, {
      ...context,
      title,
      stepLabel: projected.step?.barLabel || fixtureStep,
      notice: unavailable ? "Không phát được lời nhắc" : null,
    });
    root.setAttribute("data-screen-state", projected.stateKey || "");
    const timerText = viewState.timerText || [viewState.timerPrefix, viewState.timerValue].filter(Boolean).join(" ");
    const currentTimer = { timerText, timerAriaLabel: viewState.timerAriaLabel };
    const manuallyPaused = vm.state === "paused" && vm.actions.some(({ id }) => id === "resume-manual");
    if (viewState.timerPrefix === SESSION_COPY.timerElapsedPrefix || (!viewState.paused && viewState.timerText)) {
      elapsedTimer = currentTimer;
    }
    const timer = manuallyPaused ? elapsedTimer || currentTimer : currentTimer;
    const showStep = !isL3 && vm.state !== "stopped" && projected.stateKey !== "gian-doan";
    shell.update({
      ...vm,
      audioPlaying,
      hidePause: vm.state === "paused" && !manuallyPaused,
      stepLabel: showStep ? vm.stepLabel : "",
      streak: vm.streak ?? (vm.level === 1 && context.skillId ? { n: 0, of: 3 } : null),
      timerText: vm.notice && !manuallyPaused ? "" : timer.timerText,
      caption: vm.state === "lost" ? viewState.prompt : vm.caption,
      timerAriaLabel: timer.timerAriaLabel,
      progressValueText: projected.progress?.valueText,
      fatalReason: viewState.danger?.reason,
    });
  }

  function mountScene() {
    shell.overlaySlot.replaceChildren();
    shell.cameraSlot.replaceChildren(el("img", {
      className: "practice__scene",
      src: "./assets/scene/camera-room-neutral.svg",
      alt: "",
    }, null, root.ownerDocument), shell.overlaySlot);
  }

  return { ...shell, applyState, mountScene };
}

async function updateLevel1StreakInStore(store, result) {
  if (
    !store ||
    typeof store.getProgress !== "function" ||
    typeof store.setProgress !== "function" ||
    result.level !== 1 ||
    !result.skillId ||
    result.outcome === "interrupted"
  ) {
    return;
  }

  const lvl1 = store.getProgress(result.module, result.variant, 1) || {
    pct: 0,
    state: "current",
    bestScore: null,
    skills: {},
  };
  const prevSkill = lvl1.skills?.[result.skillId] || {
    streak: 0,
    confirmed: false,
    done: false,
  };
  const nextStreak = result.outcome === "pass" ? prevSkill.streak + 1 : 0;
  const nextDone = Boolean(prevSkill.done || nextStreak >= 3);
  await store.setProgress(result.module, result.variant, 1, {
    skills: {
      [result.skillId]: {
        ...prevSkill,
        streak: nextStreak,
        done: nextDone,
      },
    },
  });
}

function navigateToB7(ctx, result) {
  if (!ctx || typeof ctx.go !== "function") {
    return;
  }
  if (result.outcome === "interrupted") {
    ctx.go("b7-ket-qua", { state: "gian-doan", id: result.id }, { replace: true });
    return;
  }
  if (result.module === "cam-mau" && result.outcome === "pass") {
    ctx.go("b7-ket-qua", { state: "cam-mau", id: result.id }, { replace: true });
    return;
  }
  ctx.go("b7-tom-tat", {
    state: result.outcome === "pass" ? "dat" : "chua-dat",
    id: result.id,
  }, { replace: true });
}

function drawPoseSkeleton(canvas, msg, colorVar) {
  if (!canvas || typeof canvas.getContext !== "function") {
    return;
  }
  const ctx2d = canvas.getContext("2d");
  if (!ctx2d) {
    return;
  }
  const w = canvas.width || 844;
  const h = canvas.height || 390;
  ctx2d.clearRect(0, 0, w, h);
  if (!msg?.person_found) {
    return;
  }

  const shoulders = msg.debug?.shoulders || [];
  const wrists = msg.debug?.wrists || [];
  if (shoulders.length === 0 && wrists.length === 0) {
    return;
  }

  let strokeColor = "";
  if (typeof getComputedStyle === "function" && typeof document !== "undefined") {
    strokeColor = getComputedStyle(document.documentElement)
      .getPropertyValue(colorVar)
      .trim();
  }
  if (!strokeColor) {
    return;
  }

  ctx2d.strokeStyle = strokeColor;
  ctx2d.fillStyle = strokeColor;
  ctx2d.lineWidth = 3;

  if (shoulders.length === 2) {
    ctx2d.beginPath();
    ctx2d.moveTo(shoulders[0].x * w, shoulders[0].y * h);
    ctx2d.lineTo(shoulders[1].x * w, shoulders[1].y * h);
    ctx2d.stroke();
  }

  for (let i = 0; i < Math.min(shoulders.length, wrists.length); i += 1) {
    ctx2d.beginPath();
    ctx2d.moveTo(shoulders[i].x * w, shoulders[i].y * h);
    ctx2d.lineTo(wrists[i].x * w, wrists[i].y * h);
    ctx2d.stroke();
  }

  for (const pt of [...shoulders, ...wrists]) {
    ctx2d.beginPath();
    ctx2d.arc(pt.x * w, pt.y * h, 5, 0, Math.PI * 2);
    ctx2d.fill();
  }
}

/**
 * Gắn và khởi chạy màn hình phiên tập B6 / B6x theo tham số định tuyến.
 * @param {object} ctx - Ngữ cảnh từ router ({ id, params, store, go, back })
 * @param {{ defaultModule: "cpr" | "cam-mau", defaultState: string }} screenCfg
 */
export async function mountSessionScreen(ctx, screenCfg) {
  const params = ctx?.params || {};
  const store = ctx?.store || null;
  const doc = globalThis.document;

  const isFakeMode = isFakeVisionRequested(params.fake);
  const hasExplicitState = Boolean(params.state) && !isFakeMode && !params.live;

  // =========================================================================
  // CHẾ ĐỘ 1: HIỂN THỊ TRẠNG THÁI TĨNH (?state=...) CHO CHỤP ẢNH & KIỂM TRA
  // =========================================================================
  if (hasExplicitState) {
    const activeFixture = getGoi4Fixture(ctx.id, params.state);
    const pausedFixture = {
      ...activeFixture,
      stateKey: "mat-khung",
      status: "paused",
      paused: true,
      prompt: SESSION_COPY.timerPausedPrefix,
      note: "",
      actions: [
        { id: "resume-manual", label: "Tiếp tục", kind: "primary" },
        { id: "end", label: "Kết thúc", kind: "secondary" },
      ],
    };
    let manualPause = false;
    let staticRenderer = null;

    const handleStaticPause = () => {
      manualPause = !manualPause;
      staticRenderer.applyState(manualPause ? pausedFixture : activeFixture);
    };

    const handleStaticAction = (actionId) => {
      const modKey = screenCfg.defaultModule === "cam-mau" ? "cam-mau" : "cpr";
      if (actionId === "resume") {
        ctx.go(modKey === "cam-mau" ? "b6-cam-mau" : "b6-cpr", {
          state: modKey === "cam-mau" ? "dang-giu" : "dung-nhip",
        });
      } else if (actionId === "restart") {
        ctx.go("b4-can-chinh", {
          state: modKey === "cam-mau" ? "cam-mau" : "dang-khoa",
        });
      } else if (actionId === "exit" || actionId === "end") {
        ctx.go("a1-module", { state: modKey });
      }
    };

    const rootNode = el("div", {}, null, doc);
    const levelParam = Number(params.cap || params.level);
    const level = [1, 2, 3].includes(levelParam) ? levelParam : undefined;
    staticRenderer = createB6PracticeRenderer(rootNode, {
      onPause: handleStaticPause,
      onResume: handleStaticPause,
      onEnd: () => handleStaticAction("end"),
      onAction: handleStaticAction,
    }, {
      level,
      module: screenCfg.defaultModule,
      variant: params.variant,
      skillId: params.skill,
      store,
      tempoMs: 60000 / 110,
    });
    staticRenderer.mountScene();
    staticRenderer.applyState(activeFixture);
    rootNode.destroy = staticRenderer.destroy;
    return rootNode;
  }

  // =========================================================================
  // CHẾ ĐỘ 2 & 3: PHIÊN TẬP ĐỘNG (FAKE VISION THỜI GIAN THỰC HOẶC CAMERA THẬT)
  // =========================================================================
  const fakeMeta = isFakeMode
    ? resolveScenarioMeta(params.fake, screenCfg.defaultModule)
    : null;

  const sessionConfigFromStore = store?.getRuntime?.("sessionConfig", null) || null;
  const moduleId =
    fakeMeta?.module ||
    params.module ||
    sessionConfigFromStore?.module ||
    screenCfg.defaultModule;

  const activeProg = store?.getProgress?.(moduleId) || null;
  const variant =
    params.variant ||
    fakeMeta?.variant ||
    sessionConfigFromStore?.variant ||
    activeProg?.activeVariant ||
    (moduleId === "cam-mau" ? "mac-dinh" : "duoi-nuoc");

  const defaultLevel = ctx.fixturePreview ? fakeMeta?.level || sessionConfigFromStore?.level || 2 : 1;
  const levelRaw = Number(params.cap || params.level || defaultLevel);
  const level = levelRaw === 1 || levelRaw === 3 ? levelRaw : 2;
  const skillId = params.skill || sessionConfigFromStore?.skillId || null;

  const profile = store?.getProfile?.() || null;
  const prop =
    params.prop ||
    sessionConfigFromStore?.prop ||
    profile?.lastProp?.[moduleId] ||
    null;

  const settings = store?.getSettings?.() || {
    voiceVolume: 80,
    metronomeEnabled: true,
    skeletonEnabled: false,
  };

  // Chỉ so với lần trước của cùng cấp và cùng kỹ năng.
  const previousResult =
    store?.getResults?.({ module: moduleId, variant, level, includeInterrupted: false })
      .find((r) => level !== 1 || !skillId || r.skillId === skillId) || null;

  const lvl3Progress = store?.getProgress?.(moduleId, variant, 3) || null;
  const level3UnlockedBefore =
    lvl3Progress?.state === "current" || lvl3Progress?.state === "done";

  let destroyed = false;
  let resultSave = null;
  let endRequested = false;
  let activeVisionRef = null;
  let mediaStream = null;
  let wakeLockSentinel = null;
  let engine = null;
  let renderer = null;
  let hasFakeCprMeasurements = false;

  const audio = createSessionAudio({
    metronomeEnabled: settings.metronomeEnabled !== false,
    voiceVolume:
      typeof settings.voiceVolume === "number" ? settings.voiceVolume : 80,
    onSpeakingChange: (speaking) => {
      if (!destroyed && engine && renderer) {
        renderer.applyState(engine.getState(), speaking);
      }
    },
    onUnavailable: () => {
      if (!destroyed && engine && renderer) {
        renderer.applyState(engine.getState(), audio.isSpeaking(), true);
      }
    },
  });

  async function persistAndFinish(result) {
    if (resultSave) {
      return;
    }
    audio.stopMetronome();

    const missingMetrics = isFakeMode && !hasFakeCprMeasurements && moduleId === "cpr"
        ? { longestPauseSec: null, handsOffCount: null }
        : null;
    const recordedResult = missingMetrics
      ? { ...result, metrics: { ...result.metrics, ...missingMetrics } }
      : result;
    resultSave = (async () => {
      const savedResult = await store?.addSessionResult?.(recordedResult) || recordedResult;
      await updateLevel1StreakInStore(store, savedResult);
      return savedResult;
    })();
    const savedResult = await resultSave;

    if (destroyed) {
      return;
    }

    // Nếu bị gián đoạn (cuộc gọi đến / thoát nền), giữ trên màn B6x gián đoạn (Figma 80:392)
    // để người tập thấy rõ thông báo và chọn "Tập lại từ đầu" hoặc "Thoát".
    if (savedResult.outcome === "interrupted" && !endRequested) {
      if (renderer && engine) {
        renderer.applyState(engine.getState(), audio.isSpeaking());
      }
      return;
    }

    navigateToB7(ctx, savedResult);
  }

  // Kịch bản Fake Vision chuyên biệt bắt đầu ngay ở bước Ép tim hoặc Giữ ép.
  const tempProto = createSessionEngine({
    module: moduleId,
    variant,
    level,
    skillId,
  }).protocol;
  let initialStepIndex = 0;
  if (isFakeMode && params.full !== "1") {
    if (moduleId === "cam-mau") {
      initialStepIndex = tempProto.steps.reduce((lastHold, step, index) =>
        step.kind === "timed-hold" ? index : lastHold, 0);
    } else if (fakeMeta.startsAtCompression) {
      initialStepIndex = Math.max(0, tempProto.steps.length - 1);
    }
  }

  engine = createSessionEngine({
    module: moduleId,
    variant,
    level,
    skillId,
    prop,
    initialStepIndex,
    previousResult,
    level3UnlockedBefore,
    onResetCycleCount: () => {
      activeVisionRef?.meter?.resetCount?.();
    },
    onResetMeter: () => {
      activeVisionRef?.meter?.reset?.();
    },
    onComplete: (res) => {
      persistAndFinish(res);
    },
  });

  const pauseSession = () => {
    const next = engine.pause();
    audio.syncState(next);
    renderer.applyState(next, audio.isSpeaking());
  };

  const handleLivePause = () => {
    audio.unlock();
    pauseSession();
  };

  const handleLiveAction = async (actionId) => {
    audio.unlock();
    if (actionId === "resume" || actionId === "resume-manual") {
      const next = actionId === "resume" ? engine.resumeFromStopped() : engine.resume();
      audio.syncState(next);
      renderer.applyState(next, audio.isSpeaking());
      return;
    }
    if (actionId === "end") {
      const state = engine.getState();
      if (!state.paused || !state.actions.some(({ id }) => id === "end")) {
        return;
      }
      endRequested = true;
      engine.interrupt("Người tập chọn kết thúc");
      return;
    }
    if (actionId === "restart") {
      if (isFakeMode) {
        ctx.go(moduleId === "cam-mau" ? "b6-cam-mau" : "b6-cpr", {
          fake: fakeMeta.scenario,
        }, { replace: true });
      } else if (moduleId === "cam-mau") {
        // Cầm máu không có bước căn chỉnh camera: tập lại từ màn mục tiêu.
        stopClock();
        ctx.go("b5-muc-tieu", pickSessionFlowParams(params, {
          module: moduleId, variant, cap: level, skill: skillId, prop,
        }), { replace: true });
      } else {
        releaseCamera();
        ctx.go("b4-can-chinh", pickSessionFlowParams(params, {
          module: moduleId, variant, cap: level, skill: skillId, prop,
        }), { replace: true });
      }
      return;
    }
    if (actionId === "exit") {
      const result = await resultSave;
      if (destroyed) {
        return;
      }
      if (result && result.outcome === "interrupted") {
        navigateToB7(ctx, result);
      } else {
        ctx.go("a1-module", { state: moduleId }, { replace: true });
      }
    }
  };

  // Xác định có mở camera thật hay dùng cảnh phòng sáng trung tính (fake / không có camera)
  let sharedVision = store?.getActiveVision?.() || null;
  if (sharedVision?.isFake) {
    // B4 only uses this source for calibration. B6 chooses its own simulation.
    sharedVision.close?.();
    store?.clearActiveVision?.();
    sharedVision = null;
  }
  if (isFakeMode) sharedVision = null;
  let cameraReady = isFakeMode;

  const practice = el("div", {}, null, doc);
  const rootNode = el("div", { className: "b6-screen-host" }, practice, doc);
  renderer = createB6PracticeRenderer(practice, {
    onPause: handleLivePause,
    onResume: () => handleLiveAction("resume-manual"),
    onEnd: () => handleLiveAction("end"),
    onAction: handleLiveAction,
  }, {
    level, module: moduleId, variant, skillId: engine.protocol.skillId, store, tempoMs: audio.intervalMs,
  });
  renderer.applyState(engine.getState(), audio.isSpeaking(), audio.hasUnavailableOutput());

  let skeletonCanvas = null;
  let videoEl = null;

  function onVisionFrame(msg) {
    if (destroyed) {
      return;
    }
    if (skeletonCanvas && settings.skeletonEnabled) {
      if (videoEl?.videoWidth && videoEl?.videoHeight &&
        (skeletonCanvas.width !== videoEl.videoWidth || skeletonCanvas.height !== videoEl.videoHeight)) {
        skeletonCanvas.width = videoEl.videoWidth;
        skeletonCanvas.height = videoEl.videoHeight;
      }
      drawPoseSkeleton(
        skeletonCanvas,
        msg,
        level === 3 ? "--color-session-text-secondary" : "--color-status-correct"
      );
    }
    const nextState = engine.onFrame(msg);
    if (msg.person_found && !nextState.paused) {
      if (isFakeMode) hasFakeCprMeasurements = true;
    }
    audio.syncState(nextState);
    renderer.applyState(nextState, audio.isSpeaking());
  }

  function triggerBackgroundInterruption() {
    if (destroyed || !cameraReady || engine.getState().completed) {
      return;
    }
    activeVisionRef?.stop?.();
    const nextState = engine.interrupt("Có cuộc gọi đến");
    audio.syncState(nextState);
    renderer.applyState(nextState, audio.isSpeaking());
  }

  const onVisibilityChange = () => {
    if (doc && doc.visibilityState === "hidden") {
      triggerBackgroundInterruption();
    }
  };

  if (doc && typeof doc.addEventListener === "function") {
    doc.addEventListener("visibilitychange", onVisibilityChange);
  }

  // Xin giữ màn hình sáng (Wake Lock) trong suốt phiên tập
  if (typeof navigator !== "undefined" && navigator.wakeLock?.request) {
    navigator.wakeLock
      .request("screen")
      .then((sentinel) => {
        if (destroyed) {
          sentinel.release?.().catch?.(() => {});
        } else {
          wakeLockSentinel = sentinel;
        }
      })
      .catch(() => {});
  }

  // Cầm máu không dùng camera (Owner duyệt 04/12): nền tối, đồng hồ 15 nhịp/giây đẩy bộ máy phiên tập.
  // ?speed=N tua nhanh (thử nghiệm), như chế độ giả.
  // Plan mục 8: điện thoại nằm ngửa, người tập ép lòng bàn tay lên màn hình; cảm ứng toàn màn đo giữ ép
  // và nhấc tay. ?touch=0 tắt đo cảm ứng (đồng hồ chạy như cũ).
  let clockHandle = null;
  let detachTouch = () => {};
  function stopClock() {
    if (clockHandle !== null) {
      clearInterval(clockHandle);
      clockHandle = null;
    }
    detachTouch();
    detachTouch = () => {};
  }
  if (moduleId === "cam-mau") {
    if (sharedVision) {
      sharedVision.close?.();
      if (store?.getActiveVision?.() === sharedVision) store.clearActiveVision?.();
      sharedVision = null;
    }
    const speed = Number(params.speed) > 0 ? Number(params.speed) : 1;
    const startedAt = Date.now();
    cameraReady = true;
    // Chỉ đo cảm ứng khi gắn được bộ nghe sự kiện; không gắn được thì chạy theo đồng hồ như cũ.
    let touchTracker = null;
    if (params.touch !== "0" && typeof rootNode.addEventListener === "function" && typeof rootNode.removeEventListener === "function") {
      touchTracker = createTouchHoldTracker();
      const onDown = (e) => { touchTracker.down(e.pointerId, Date.now()); };
      const onUp = (e) => { touchTracker.up(e.pointerId, Date.now()); };
      const onCancel = (e) => { touchTracker.cancel(e.pointerId, Date.now()); };
      rootNode.addEventListener("pointerdown", onDown);
      rootNode.addEventListener("pointerup", onUp);
      rootNode.addEventListener("pointercancel", onCancel);
      if (rootNode.style) rootNode.style.touchAction = "none";
      detachTouch = () => {
        rootNode.removeEventListener("pointerdown", onDown);
        rootNode.removeEventListener("pointerup", onUp);
        rootNode.removeEventListener("pointercancel", onCancel);
      };
    }
    const tick = () => onVisionFrame({
      t: ((Date.now() - startedAt) / 1000) * speed,
      person_found: true,
      source: "clock",
      ...(touchTracker ? { signals: { palm_on_screen: touchTracker.sample(Date.now()).pressing } } : {}),
    });
    tick();
    clockHandle = setInterval(tick, 67); // ~15 nhịp/giây
    audio.syncState(engine.getState());
  } else if (isFakeMode) {
    renderer.mountScene();
    const speedNum = Number(params.speed) > 0 ? Number(params.speed) : 1;
    const fakeVision = createFakeVision({
      scenario: fakeMeta.scenario,
      speed: speedNum,
      onFrame: onVisionFrame,
      onInterrupt: (reason) => {
        const nextState = engine.interrupt(reason);
        audio.syncState(nextState);
        renderer.applyState(nextState, audio.isSpeaking());
      },
    });
    activeVisionRef = fakeVision;
    audio.syncState(engine.getState());
    fakeVision.start();
  } else {
    videoEl =
      sharedVision?.video ||
      el(
        "video",
        {
          autoplay: true,
          playsinline: true,
          muted: true,
        },
        null,
        doc
      );
    videoEl.setAttribute("data-mirrored", "");

    skeletonCanvas = settings.skeletonEnabled
      ? el(
          "canvas",
          {
            className: "b6-live-camera__skeleton",
            width: "844",
            height: "390",
          },
          null,
          doc
        )
      : null;

    renderer.cameraSlot.replaceChildren(videoEl, renderer.overlaySlot);
    if (skeletonCanvas) renderer.overlaySlot.appendChild(skeletonCanvas);

    async function startCamera() {
      const reusedCamera = Boolean(sharedVision);
      try {
        if (sharedVision?.video) {
          await videoEl.play?.();
        } else if (!sharedVision) {
          const stream = await openPracticeCamera(videoEl, 480);
          if (destroyed) {
            stream.getTracks().forEach((track) => track.stop());
            return;
          }
          mediaStream = stream;
        }
      } catch (error) {
        if (destroyed) {
          return;
        }
        if (sharedVision) {
          sharedVision.close?.();
          if (store?.getActiveVision?.() === sharedVision) {
            store.clearActiveVision();
          }
          sharedVision = null;
          videoEl.srcObject = null;
        }
        if ((!reusedCamera && await routeCameraDenial(error, ctx, () => destroyed)) || destroyed) {
          return;
        }
        rootNode.replaceChildren(el("section", {
          className: "session-frame",
          "data-v2-mode": "practice",
          "data-screen-state": "camera-error",
        }, [
          el("header", { className: "session-topbar" }, [
            el("h1", { className: "session-topbar__context" }, engine.getState().contextText, doc),
          ], doc),
          createCameraRecoveryStage({
            retry: startCamera,
            back: () => ctx.back("b2-dat-may", pickSessionFlowParams(params, { module: moduleId })),
            doc,
          }),
        ], doc));
        return;
      }
      if (destroyed) {
        return;
      }

      try {
        if (sharedVision) {
          const visionInstance = sharedVision.vision || sharedVision;
          activeVisionRef = visionInstance;
          if (moduleId === "cpr") {
            // Bộ đo vẫn chạy ngầm ở B4/B5: bỏ mọi thứ gom được lúc căn chỉnh và đếm ngược.
            visionInstance.meter?.reset?.();
            visionInstance.meter?.resetCount?.();
          }
          if (typeof sharedVision.setOnFrame === "function") {
            sharedVision.setOnFrame(onVisionFrame);
          } else if (typeof sharedVision.setFrameHandler === "function") {
            sharedVision.setFrameHandler(onVisionFrame);
          } else if ("onFrame" in sharedVision) {
            sharedVision.onFrame = onVisionFrame;
          } else if ("onFrame" in visionInstance) {
            visionInstance.onFrame = onVisionFrame;
          }
        } else if (moduleId === "cpr") {
          const { createVision } = await import("../../../../vision/pose.js");
          if (destroyed) {
            return;
          }
          const visionInstance = await createVision({ onFrame: onVisionFrame });
          if (destroyed) {
            visionInstance.close();
            return;
          }
          activeVisionRef = visionInstance;
          await visionInstance.attach(videoEl);
        }
        if (destroyed) {
          return;
        }
        cameraReady = true;
        if (practice.parentNode !== rootNode) rootNode.replaceChildren(practice);
        audio.syncState(engine.getState());
      } catch {
        // Lỗi model giữ nhánh dự phòng hiện có, tách khỏi lỗi mở camera.
        if (!destroyed) {
          releaseCamera();
          renderer.mountScene();
          if (practice.parentNode !== rootNode) rootNode.replaceChildren(practice);
        }
      }
    }
    startCamera();
  }

  function releaseCamera() {
    stopClock();
    if (sharedVision) {
      if (sharedVision.close) sharedVision.close();
      else activeVisionRef?.stop?.();
      if (sharedVision === store?.getActiveVision?.()) store.clearActiveVision?.();
      sharedVision = null;
    } else if (mediaStream) {
      activeVisionRef?.close?.();
      mediaStream.getTracks().forEach((track) => track.stop());
      mediaStream = null;
    } else {
      activeVisionRef?.stop?.();
    }
    activeVisionRef = null;
  }

  function cleanup() {
    if (destroyed) {
      return;
    }
    destroyed = true;
    if (doc && typeof doc.removeEventListener === "function") {
      doc.removeEventListener("visibilitychange", onVisibilityChange);
    }
    if (wakeLockSentinel && typeof wakeLockSentinel.release === "function") {
      wakeLockSentinel.release().catch(() => {});
      wakeLockSentinel = null;
    }
    stopClock();
    if (isFakeMode) {
      activeVisionRef?.close?.();
    } else {
      releaseCamera();
    }
    audio.destroy();
    renderer.destroy();
  }

  rootNode.onBrowserBack = () => {
    if (practice.parentNode !== rootNode) return false; // C07 giữ đường quay lại hiện có.
    const state = engine.getState();
    // Lỗi nguy hiểm cần tiếp tục nhận frame để người tập có thể sửa lỗi.
    if (!resultSave && !state.stopped && !state.danger) pauseSession();
    return true;
  };
  rootNode.destroy = cleanup;
  return rootNode;
}
