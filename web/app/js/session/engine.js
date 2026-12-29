/**
 * Bộ máy phiên tập B6 (không phụ thuộc DOM, kiểm thử trực tiếp trên Node).
 *
 * Nhận tin nhắn theo hợp đồng JSON của web/vision (~15 khung/giây) và trả về trạng thái HUD sạch:
 * - Tuyệt đối KHÔNG chứa số lần ép hay số hơi thổi ở bất kỳ trường nào của trạng thái trả ra màn.
 * - Cảnh báo (nhịp chậm, nhịp nhanh, tay rời ngực, máy nóng) ẩn ngay khi hết lỗi; KHÔNG có "đã sửa".
 * - Lỗi nguy hiểm (nhấc nạn nhân, dừng ép > 10s, bỏ qua ép tim). Cầm máu không dùng tín hiệu camera:
 *   đồng hồ lấy mẫu palm_on_screen từ touch-hold.js, không đo lực.
 *   Khi có lỗi nguy hiểm, phủ đỏ toàn màn, dừng đồng hồ bước; chỉ sau lỗi nguy hiểm mới hiện "đã sửa" 1,5 giây.
 * - Viền tiến độ 5 đoạn: bước 1–4 chia theo bước; bước ép tim chia theo chu kỳ và CHỈ cập nhật khi xong chu kỳ.
 */

import { normalizeSessionResult } from "../core/store.js";
import { createFpsMonitor } from "./fps-monitor.js";
import {
  SESSION_COPY,
  buildSessionProtocol,
  buildTopBarContext,
  formatClockSec,
  formatSelfConfirmCountdown,
  formatTimerAria,
} from "./steps.js";

const DEFAULT_ENGINE_OPTIONS = Object.freeze({
  module: "cpr",
  variant: "duoi-nuoc",
  level: 2,
  skillId: null,
  prop: null,
  selfConfirmSec: 10,
  breathDurationSec: 6,
  missingPauseSec: 2,
  missingStopSec: 30,
  longPauseDangerSec: 10,
  skipCompressDangerSec: 10,
  dangerResolveHoldSec: 1.0,
  resolvedBannerSec: 1.5,
  maxSessionSec: 360,
  initialStepIndex: 0,
  initialCompletedCycles: 0,
  initialElapsedSec: 0,
  previousResult: null,
  level3UnlockedBefore: false,
  onResetCycleCount: null,
  onResetMeter: null,
  onComplete: null,
});

function buildFiveSegments(doneCount, hasCurrent = true) {
  const safeDone = Math.max(0, Math.min(5, Math.floor(doneCount)));
  return Array.from({ length: 5 }, (_, idx) => {
    if (idx < safeDone) {
      return "done";
    }
    if (idx === safeDone && hasCurrent && safeDone < 5) {
      return "current";
    }
    return "todo";
  });
}

// Lời "Bé …" là bản V1 chỉ đúng cho tre-em; biến thể khác ẩn dòng lý do (chờ MED-01).
function dangerMetaForCode(code, isCompressStep, variant) {
  const meta = dangerMetaForCodeRaw(code, isCompressStep);
  if (variant !== "tre-em" && /^Bé /.test(meta.reason)) {
    return { ...meta, reason: "" };
  }
  return meta;
}

function dangerMetaForCodeRaw(code, isCompressStep) {
  switch (code) {
    case "doll_lifted":
      return {
        code,
        badge: SESSION_COPY.dangerBadge,
        command: SESSION_COPY.dangerLiftCommand,
        reason: isCompressStep
          ? SESSION_COPY.dangerLiftReasonCompress
          : SESSION_COPY.dangerLiftReasonPreStep,
        note: SESSION_COPY.dangerNote,
        resultLabel: SESSION_COPY.dangerLiftResultLabel,
        shortLabel: SESSION_COPY.dangerLiftShortLabel,
        timelineLabel: SESSION_COPY.dangerLiftTimelineLabel,
      };
    case "long_pause":
      return {
        code,
        badge: SESSION_COPY.dangerBadge,
        command: SESSION_COPY.dangerLongPauseCommand,
        reason: SESSION_COPY.dangerLongPauseReason,
        note: SESSION_COPY.dangerNote,
        resultLabel: SESSION_COPY.dangerLongPauseResultLabel,
        shortLabel: SESSION_COPY.dangerLongPauseShortLabel,
        timelineLabel: SESSION_COPY.dangerLongPauseResultLabel,
      };
    case "skipped_compressions":
      return {
        code,
        badge: SESSION_COPY.dangerBadge,
        command: SESSION_COPY.dangerSkippedCommand,
        reason: SESSION_COPY.dangerSkippedReason,
        note: SESSION_COPY.dangerNote,
        resultLabel: SESSION_COPY.dangerSkippedResultLabel,
        shortLabel: SESSION_COPY.dangerSkippedShortLabel,
        timelineLabel: SESSION_COPY.dangerSkippedResultLabel,
      };
    case "hand_lifted_early":
      return {
        code,
        badge: SESSION_COPY.dangerBadge,
        command: SESSION_COPY.dangerBleedLiftCommand,
        reason: SESSION_COPY.dangerBleedLiftReason,
        note: SESSION_COPY.dangerNote,
        resultLabel: SESSION_COPY.dangerBleedLiftResultLabel,
        shortLabel: SESSION_COPY.dangerBleedLiftShortLabel,
        timelineLabel: SESSION_COPY.dangerBleedLiftResultLabel,
      };
    case "off_target":
      return {
        code,
        badge: SESSION_COPY.dangerBadge,
        command: SESSION_COPY.dangerBleedOffTargetCommand,
        reason: SESSION_COPY.dangerBleedOffTargetReason,
        note: SESSION_COPY.dangerNote,
        resultLabel: SESSION_COPY.dangerBleedOffTargetResultLabel,
        shortLabel: SESSION_COPY.dangerBleedOffTargetShortLabel,
        timelineLabel: SESSION_COPY.dangerBleedOffTargetResultLabel,
      };
    default:
      return {
        code: String(code || "danger"),
        badge: SESSION_COPY.dangerBadge,
        command: SESSION_COPY.dangerLiftCommand,
        reason: SESSION_COPY.dangerLiftReasonCompress,
        note: SESSION_COPY.dangerNote,
        resultLabel: SESSION_COPY.dangerLiftResultLabel,
        shortLabel: SESSION_COPY.dangerLiftShortLabel,
        timelineLabel: SESSION_COPY.dangerLiftTimelineLabel,
      };
  }
}

/**
 * Khởi tạo bộ máy trạng thái phiên tập B6.
 * @param {Partial<typeof DEFAULT_ENGINE_OPTIONS>} [rawOptions]
 */
export function createSessionEngine(rawOptions = {}) {
  const cfg = { ...DEFAULT_ENGINE_OPTIONS, ...rawOptions };
  const protocol = buildSessionProtocol({
    module: cfg.module,
    variant: cfg.variant,
    level: cfg.level,
    skillId: cfg.skillId,
    selfConfirmSec: cfg.selfConfirmSec,
    breathDurationSec: cfg.breathDurationSec,
  });

  const fpsMonitor = createFpsMonitor(rawOptions.fps || {});

  // --- Biến trạng thái nội bộ (tuyệt đối không rò rỉ count ra ngoài) ---
  const maxStepIdx = Math.max(0, protocol.steps.length - 1);
  let stepIndex = Math.max(0, Math.min(maxStepIdx, Number(cfg.initialStepIndex) || 0));
  let stepElapsedSec = 0;

  let subPhase = "compress"; // "compress" | "breath"
  let breathElapsedSec = 0;
  let completedCycles = Math.max(0, Number(cfg.initialCompletedCycles) || 0);

  let cycleBaseCount = null;
  let cycleCompressionCount = 0;
  let cycleHandsEngaged = false;
  let prevRawCount = 0;
  let prevActive = false;

  let everCompressedInStep = false;
  let noStartElapsedSec = 0;
  let currentPauseSec = 0;
  let longestPauseSec = 0;

  let prevHandsOnChest = true;
  let handsOffCount = 0;
  let totalHoldDurationSec = 0;
  // Cầm máu đo bằng cảm ứng màn hình (tín hiệu `palm_on_screen`, plan mục 8).
  // touchMode = false khi chưa từng có tín hiệu cảm ứng (ví dụ trạm): chạy theo đồng hồ, không đo nhấc tay.
  let touchMode = false;
  let palmDown = false;
  let bleedLiftCount = 0;
  let holdPressedOnce = false;
  // Cả phiên đã từng ép lên màn hình chưa; chưa từng thì số lần nhấc tay là "chưa đo" (null), không phải 0.
  let bleedEverPressed = false;
  let waitingTouchSec = 0;

  let lastBpm = null;
  let lastZone = null;
  let lastHandsOnChest = true;
  let placeHandsSeen = false; // Bài Đặt tay: chưa có khung nào thấy tay đúng thì chưa báo ✓
  const rateSamples = [];
  let okZoneSamples = 0;
  let slowZoneSamples = 0;
  let fastZoneSamples = 0;
  let totalZoneSamples = 0;

  // Theo dõi đợt cảnh báo kéo dài để ghi vào timeline B7
  let activeWarnEpisode = null; // { code, startSec, durationSec }

  let lastClockT = null;
  let elapsedActiveSec = Math.max(0, Number(cfg.initialElapsedSec) || 0);

  let missingPersonSec = 0;
  let manualPaused = false;
  let manualPauseSec = 0;
  let stopped = false;

  let interrupted = false;
  let interruptionReason = null;

  let forcedThermal = false;

  /** @type {{ code: string, startedAtElapsed: number, safeHoldSec: number } | null} */
  let activeDanger = null;
  let resolvedRemainingSec = 0;

  let completed = false;
  let finalResult = null;

  /** @type {Map<string, { status: string, detail?: string }>} */
  const stepOutcomes = new Map();
  for (let i = 0; i < stepIndex; i += 1) {
    const s = protocol.steps[i];
    if (s.kind === "self-confirm") {
      stepOutcomes.set(s.id, { status: "unscored" });
    } else {
      stepOutcomes.set(s.id, { status: "ok" });
    }
  }

  /** @type {import("../core/store.js").DangerErrorEvent[]} */
  const dangerErrors = [];
  /** @type {import("../core/store.js").SessionTimelineEvent[]} */
  const timeline = [{ atSec: 0, label: "Bắt đầu", severity: "info" }];

  function currentStep() {
    return protocol.steps[Math.min(stepIndex, protocol.steps.length - 1)];
  }

  function flushWarnEpisode() {
    if (!activeWarnEpisode) {
      return;
    }
    if (activeWarnEpisode.durationSec >= 5) {
      const dur = Math.round(activeWarnEpisode.durationSec);
      if (activeWarnEpisode.code === "slow") {
        timeline.push({
          atSec: Math.round(activeWarnEpisode.startSec),
          label: `Ép chậm ${dur} giây`,
          severity: "warn",
          chipLabel: "Chậm",
        });
      } else if (activeWarnEpisode.code === "fast") {
        timeline.push({
          atSec: Math.round(activeWarnEpisode.startSec),
          label: `Ép nhanh ${dur} giây`,
          severity: "warn",
          chipLabel: "Nhanh",
        });
      }
    }
    activeWarnEpisode = null;
  }

  function triggerDanger(code) {
    if (activeDanger) {
      return;
    }
    flushWarnEpisode();
    const step = currentStep();
    const meta = dangerMetaForCode(code, step.kind === "cpr-compressions", protocol.variant);
    const atSec = Math.round(elapsedActiveSec);

    activeDanger = {
      code,
      startedAtElapsed: elapsedActiveSec,
      totalDangerSec: 0,
      safeHoldSec: 0,
      recordIndex: dangerErrors.length,
    };
    resolvedRemainingSec = 0;

    dangerErrors.push({
      code,
      label: meta.resultLabel,
      shortLabel: meta.shortLabel,
      atSec,
      resolvedAfterSec: null,
    });

    timeline.push({
      atSec,
      label: meta.timelineLabel,
      severity: "danger",
      chipLabel: "Nguy hiểm",
    });
  }

  function checkDangerResolved(dt, msg) {
    if (!activeDanger) {
      return;
    }
    const code = activeDanger.code;
    let isSafeNow = false;

    if (code === "doll_lifted") {
      isSafeNow =
        msg.person_found === true && msg.signals?.doll_lifted === false;
    } else if (code === "long_pause" || code === "skipped_compressions") {
      isSafeNow =
        msg.person_found === true &&
        msg.compression?.active === true &&
        msg.signals?.hands_on_chest !== false;
    }

    if (isSafeNow) {
      activeDanger.safeHoldSec += dt;
      if (activeDanger.safeHoldSec >= cfg.dangerResolveHoldSec) {
        const rec = dangerErrors[activeDanger.recordIndex];
        if (rec) {
          rec.resolvedAfterSec = Math.max(1, Math.round(activeDanger.totalDangerSec));
        }
        activeDanger = null;
        resolvedRemainingSec = cfg.resolvedBannerSec;
        noStartElapsedSec = 0;
        currentPauseSec = 0;
      }
    } else {
      activeDanger.safeHoldSec = 0;
    }
  }

  function advanceToNextStepOrFinish() {
    if (stepIndex < protocol.steps.length - 1) {
      stepIndex += 1;
      stepElapsedSec = 0;
      subPhase = "compress";
      breathElapsedSec = 0;
      cycleBaseCount = null;
      cycleCompressionCount = 0;
      cycleHandsEngaged = false;
      noStartElapsedSec = 0;
      currentPauseSec = 0;
      palmDown = false;
      holdPressedOnce = false;
      waitingTouchSec = 0;
      if (typeof cfg.onResetCycleCount === "function") {
        cfg.onResetCycleCount();
      }
    } else {
      completeSession("finished");
    }
  }

  // Cầm máu: liftCount là số lần nhấc tay đo bằng cảm ứng; null khi bài không có bước giữ ép
  // hoặc không có tín hiệu cảm ứng. Ép lệch chỗ không đo được nên luôn null.
  function bleedMetrics() {
    const hasHold = protocol.steps.some((s) => s.kind === "timed-hold");
    return {
      holdDurationSec: hasHold ? Math.round(totalHoldDurationSec) : null,
      liftCount: hasHold && touchMode && bleedEverPressed ? bleedLiftCount : null,
      offTargetSec: null,
    };
  }

  function bleedLiftFailed() {
    return touchMode && bleedLiftCount > 0;
  }

  function buildFinalSessionResult(reason) {
    flushWarnEpisode();
    const durationSec = Math.max(1, Math.round(elapsedActiveSec));

    if (reason === "interrupted") {
      const steps = protocol.steps.map((s) => ({
        id: s.id,
        label: s.label,
        status: "unscored",
        ...stepOutcomes.get(s.id),
      }));
      return normalizeSessionResult({
        module: protocol.module,
        variant: protocol.variant,
        level: protocol.level,
        skillId: protocol.skillId,
        prop: cfg.prop,
        durationSec,
        outcome: "interrupted",
        interruptionReason:
          interruptionReason || SESSION_COPY.interruptedDefaultReason,
        score: null,
        steps,
        metrics: {
          meanRateBpm:
            rateSamples.length > 0
              ? Math.round(
                  rateSamples.reduce((a, b) => a + b, 0) / rateSamples.length
                )
              : null,
          inTargetPct:
            totalZoneSamples > 0
              ? Math.round((okZoneSamples / totalZoneSamples) * 100)
              : null,
          longestPauseSec: protocol.module === "cpr" ? Math.round(longestPauseSec) : null,
          handsOffCount,
          depth: "chưa đo",
          ...(protocol.module === "cam-mau" ? bleedMetrics() : {}),
        },
        dangerErrors,
        timeline: [
          ...timeline,
          { atSec: durationSec, label: "Gián đoạn", severity: "info" },
        ],
        fps: fpsMonitor.toResultFps(),
      });
    }

    // Mỗi mẫu là một frame hợp lệ (xem onFrame), không phải một lần ép riêng.
    // null nghĩa là thiếu dữ liệu. Giữ tách biệt với 0% khi hiển thị và đối chiếu.
    const meanRateBpm =
      protocol.module === "cpr" && rateSamples.length > 0
        ? Math.round(rateSamples.reduce((a, b) => a + b, 0) / rateSamples.length)
        : null;
    const inTargetPct =
      protocol.module === "cpr" && totalZoneSamples > 0
        ? Math.round((okZoneSamples / totalZoneSamples) * 100)
        : null;

    // Xác định kết quả bước cuối nếu chưa ghi
    for (const s of protocol.steps) {
      if (!stepOutcomes.has(s.id)) {
        if (s.kind === "self-confirm") {
          stepOutcomes.set(s.id, { status: "unscored" });
        } else if (s.kind === "cpr-compressions") {
          const targetThreshold = protocol.level === 1 ? 80 : 75;
          if (completedCycles < s.cycles) {
            // Hết thời gian tối đa mà chưa ép đủ số chu kỳ
            stepOutcomes.set(s.id, { status: "fail" });
          } else if (inTargetPct !== null && inTargetPct < targetThreshold) {
            const detail =
              slowZoneSamples >= fastZoneSamples ? "Chậm" : "Nhanh";
            stepOutcomes.set(s.id, { status: "warn", detail });
          } else {
            stepOutcomes.set(s.id, { status: "ok" });
          }
        } else {
          stepOutcomes.set(s.id, { status: "ok" });
        }
      }
    }

    const steps = protocol.steps.map((s) => {
      const outcomeItem = s.kind === "timed-hold" && bleedLiftFailed()
        ? { status: "fail" }
        : stepOutcomes.get(s.id) || { status: "unscored" };
      return {
        id: s.id,
        label: s.label,
        status: outcomeItem.status,
        ...(outcomeItem.detail ? { detail: outcomeItem.detail } : {}),
      };
    });

    let score = null;
    let outcome = "pass";

    if (protocol.module === "cpr") {
      if (protocol.level === 3) {
        const pctPenalty =
          inTargetPct !== null ? Math.max(0, 85 - inTargetPct) * 0.6 : 0;
        const pausePenalty = Math.max(0, longestPauseSec - 5) * 2;
        const handsPenalty = handsOffCount * 4;
        const dangerPenalty = dangerErrors.length > 0 ? 40 : 0;
        score = Math.max(
          0,
          Math.min(
            100,
            Math.round(100 - pctPenalty - pausePenalty - handsPenalty - dangerPenalty)
          )
        );
        outcome = score >= 80 && dangerErrors.length === 0 ? "pass" : "fail";
      } else if (protocol.level === 1 && protocol.skillId === "ep-dung-nhip") {
        const ratePass = inTargetPct === null || inTargetPct >= 80;
        outcome =
          ratePass && handsOffCount === 0 && dangerErrors.length === 0
            ? "pass"
            : "fail";
      } else {
        const ratePass = inTargetPct === null || inTargetPct >= 75;
        outcome = ratePass && dangerErrors.length === 0 ? "pass" : "fail";
      }
    } else {
      // Cầm máu: chưa đạt khi cảm ứng đo được có nhấc tay; không có điểm do máy chấm.
      outcome = bleedLiftFailed() ? "fail" : "pass";
    }

    if (dangerErrors.length > 0 || steps.some((s) => s.status === "fail")) {
      outcome = "fail";
    }

    let comparisonText = null;
    if (
      protocol.module === "cpr" &&
      inTargetPct !== null &&
      cfg.previousResult?.metrics?.inTargetPct != null
    ) {
      const prevPct = Math.round(cfg.previousResult.metrics.inTargetPct);
      if (inTargetPct >= prevPct) {
        comparisonText = `Nhịp đều hơn: ${inTargetPct}% so với ${prevPct}%.`;
      } else {
        comparisonText = `Nhịp kém đều hơn lần trước: ${inTargetPct}% so với ${prevPct}%.`;
      }
    }

    const unlockedLevel =
      outcome === "pass" && protocol.level === 2 && !cfg.level3UnlockedBefore
        ? 3
        : null;

    let recommendedSkill = null;
    if (outcome === "fail") {
      if (protocol.module === "cpr" && protocol.skillId === "dat-tay") {
        recommendedSkill = {
          module: "cpr",
          level: 1,
          skillId: "dat-tay",
          label: "Đặt tay đúng chỗ (cấp 1).",
        };
      } else if (protocol.module === "cpr") {
        recommendedSkill = {
          module: "cpr",
          level: 1,
          skillId: "ep-dung-nhip",
          label: "Ép đúng nhịp (cấp 1), khoảng 2 phút.",
        };
      } else {
        recommendedSkill = {
          module: "cam-mau",
          level: 1,
          skillId: "giu-ep-60-giay",
          label: "Giữ ép liên tục 60 giây (cấp 1).",
        };
      }
    }

    const fullTimeline = [
      ...timeline,
      { atSec: durationSec, label: "Kết thúc", severity: "info" },
    ];

    return normalizeSessionResult({
      module: protocol.module,
      variant: protocol.variant,
      level: protocol.level,
      skillId: protocol.skillId,
      prop: cfg.prop,
      durationSec,
      outcome,
      score,
      steps,
      metrics: {
        meanRateBpm,
        inTargetPct,
        longestPauseSec:
          protocol.module === "cpr" ? Math.round(longestPauseSec) : null,
        handsOffCount,
        depth: "chưa đo",
        ...(protocol.module === "cam-mau" ? bleedMetrics() : {}),
      },
      dangerErrors,
      timeline: fullTimeline,
      fps: fpsMonitor.toResultFps(),
      comparisonText,
      unlockedLevel,
      recommendedSkill,
    });
  }

  function completeSession(reason = "finished") {
    if (completed) {
      return finalResult;
    }
    completed = true;
    finalResult = buildFinalSessionResult(reason);
    if (typeof cfg.onComplete === "function") {
      cfg.onComplete(finalResult);
    }
    return finalResult;
  }

  function computeProgressState() {
    const step = currentStep();
    if (completed && !interrupted) {
      return {
        segments: buildFiveSegments(5, false),
        current: 5,
        total: 5,
        valueText:
          step.kind === "cpr-compressions"
            ? "Chu kỳ 5 trên 5"
            : `Bước ${protocol.steps.length} trên ${protocol.steps.length}`,
      };
    }

    if (step.kind === "cpr-compressions") {
      const totalCycles = step.cycles || 5;
      if (totalCycles === 1) {
        const done = completedCycles >= 1 ? 5 : 0;
        return {
          segments: buildFiveSegments(done, done < 5),
          current: done >= 5 ? 5 : 1,
          total: 5,
          valueText: "Chu kỳ 1 trên 1",
        };
      }
      const clampedDone = Math.min(5, completedCycles);
      const curCycle = Math.min(5, clampedDone + 1);
      return {
        segments: buildFiveSegments(clampedDone, clampedDone < 5),
        current: curCycle,
        total: 5,
        valueText: `Chu kỳ ${curCycle} trên 5`,
      };
    }

    // Bước 1–4 (hoặc các bước Cầm máu): chia theo bước, KHÔNG cập nhật theo lần ép
    const curStepNum = Math.min(5, stepIndex + 1);
    return {
      segments: buildFiveSegments(stepIndex, true),
      current: curStepNum,
      total: 5,
      valueText: `Bước ${stepIndex + 1} trên ${protocol.steps.length}`,
    };
  }

  function onFrame(msg = {}) {
    if (completed) {
      return getState();
    }

    const nowT =
      typeof msg.t === "number" && Number.isFinite(msg.t)
        ? msg.t
        : lastClockT !== null
          ? lastClockT + 1 / 15
          : 0;
    const rawDt = lastClockT === null ? 0 : Math.max(0, nowT - lastClockT);
    const dt = Math.min(rawDt, 5.0);
    lastClockT = nowT;

    // Nhịp đồng hồ (Cầm máu không camera) không phải khung hình: không tính vào đo tụt khung / máy nóng.
    const fpsSnap = msg.source === "clock" ? fpsMonitor.getSnapshot() : fpsMonitor.recordFrame(nowT);

    // 1. Nếu đang ở trạng thái "Phiên đã dừng" hoặc tạm dừng tay thì đứng yên chờ nút bấm
    if (stopped) {
      return getState();
    }
    if (manualPaused) {
      manualPauseSec += dt;
      return getState();
    }

    // 2. Kiểm tra lỗi nguy hiểm ưu tiên cao nhất (nhấc nạn nhân kiểm ở MỌI bước!)
    if (!activeDanger && protocol.module === "cpr" && msg.signals?.doll_lifted === true) {
      triggerDanger("doll_lifted");
    }

    if (activeDanger) {
      // Đang phủ đỏ lỗi nguy hiểm: dừng đồng hồ bước, chờ người tập sửa liên tục >= 1 giây
      activeDanger.totalDangerSec += dt;
      if (activeDanger.code === "doll_lifted" && msg.signals?.doll_lifted === true) {
        activeDanger.safeHoldSec = 0;
      } else {
        checkDangerResolved(dt, msg);
      }
      return getState();
    }

    // 3. Kiểm tra mất người trong khung (> 2s tạm dừng, > 30s sang "Phiên đã dừng")
    const personVisible = msg.person_found !== false;
    if (!personVisible) {
      missingPersonSec += dt;
      if (missingPersonSec > cfg.missingStopSec) {
        stopped = true;
        flushWarnEpisode();
      }
      return getState();
    }

    if (missingPersonSec > 0) {
      if (missingPersonSec > cfg.missingPauseSec && typeof cfg.onResetMeter === "function") {
        cfg.onResetMeter();
      }
      missingPersonSec = 0;
    }

    // 4. Cảnh báo máy nóng / tụt khung hình kéo dài (tạm dừng nhịp để nghỉ máy, hết nóng ẩn ngay)
    const isThermalNow = forcedThermal || Boolean(fpsSnap.activeWarning);
    if (isThermalNow) {
      flushWarnEpisode();
      return getState();
    }

    // 5. Đang hiện màn "Đã sửa" (1,5 giây sau lỗi nguy hiểm)
    if (resolvedRemainingSec > 0) {
      elapsedActiveSec += dt;
      resolvedRemainingSec = Math.max(0, resolvedRemainingSec - dt);
      return getState();
    }

    // 6. Thời gian tập thực tế tăng lên
    elapsedActiveSec += dt;
    stepElapsedSec += dt;

    const step = currentStep();

    // 6a. Bước tự xác nhận (chờ đúng 10 giây rồi ghi "chưa chấm" và tự chuyển bước)
    if (step.kind === "self-confirm") {
      if (stepElapsedSec >= step.durationSec) {
        stepOutcomes.set(step.id, { status: "unscored" });
        advanceToNextStepOrFinish();
      }
      return getState();
    }

    // 6b. Kỹ năng Cấp 1 Đặt tay đúng chỗ (giữ tay trên ngực 10 giây)
    if (step.kind === "cpr-place-hands") {
      const handsOk = msg.signals?.hands_on_chest !== false;
      lastHandsOnChest = handsOk;
      if (!handsOk) {
        if (prevHandsOnChest) {
          handsOffCount += 1;
        }
        prevHandsOnChest = false;
        stepElapsedSec = Math.max(0, stepElapsedSec - dt);
      } else {
        prevHandsOnChest = true;
        placeHandsSeen = true;
        if (stepElapsedSec >= step.targetHoldSec) {
          stepOutcomes.set(step.id, { status: "ok" });
          advanceToNextStepOrFinish();
        }
      }
      return getState();
    }

    // 6c. Bước Cầm máu giữ ép: đồng hồ đếm xuôi, không đọc tín hiệu camera.
    // Có tín hiệu cảm ứng thì đồng hồ chỉ chạy khi đang ép; chuyển từ ép sang rời tay là một lần nhấc tay.
    if (step.kind === "timed-hold") {
      const palm = msg.signals?.palm_on_screen;
      if (typeof palm === "boolean") {
        touchMode = true;
        if (palm) {
          palmDown = true;
          holdPressedOnce = true;
          bleedEverPressed = true;
        } else {
          if (palmDown) bleedLiftCount += 1;
          palmDown = false;
          if (!holdPressedOnce) waitingTouchSec += dt;
          stepElapsedSec = Math.max(0, stepElapsedSec - dt);
          return getState();
        }
      }
      totalHoldDurationSec += dt;
      if (stepElapsedSec >= step.targetHoldSec) {
        stepOutcomes.set(step.id, { status: "ok" });
        advanceToNextStepOrFinish();
      }
      return getState();
    }

    // 6d. Bước Ép tim (CPR 30:2 × 5 chu kỳ hoặc Cấp 1 30 lần ép)
    if (step.kind === "cpr-compressions") {
      if (subPhase === "breath") {
        if (
          typeof msg.compression?.count === "number" &&
          msg.compression.count < prevRawCount
        ) {
          prevRawCount = msg.compression.count;
        }
        breathElapsedSec += dt;
        // Xong bước thổi 2 hơi -> HOÀN THÀNH MỘT CHU KỲ -> lúc này viền tiến độ mới nhảy!
        const resumedEarly =
          breathElapsedSec >= 3.0 &&
          msg.compression?.active === true &&
          msg.signals?.hands_on_chest !== false;
        if (breathElapsedSec >= step.breathDurationSec || resumedEarly) {
          completedCycles += 1;
          subPhase = "compress";
          breathElapsedSec = 0;
          cycleBaseCount = null;
          cycleCompressionCount = 0;
          cycleHandsEngaged = false;
          currentPauseSec = 0;
          if (typeof cfg.onResetCycleCount === "function") {
            cfg.onResetCycleCount();
          }
          if (completedCycles >= step.cycles) {
            advanceToNextStepOrFinish();
            return getState();
          }
        }
        return getState();
      }

      // Đang ở pha ép tim (subPhase === "compress")
      const comp = msg.compression || {};
      const rawCount =
        typeof comp.count === "number" && Number.isFinite(comp.count)
          ? Math.max(0, Math.floor(comp.count))
          : 0;

      if (cycleBaseCount === null) {
        cycleBaseCount = rawCount < prevRawCount ? 0 : prevRawCount;
      } else if (rawCount < cycleBaseCount) {
        cycleBaseCount = 0;
      }
      prevRawCount = rawCount;
      cycleCompressionCount = Math.max(0, rawCount - cycleBaseCount);

      const handsOnChest = msg.signals?.hands_on_chest !== false;
      lastHandsOnChest = handsOnChest;

      if (handsOnChest && (Boolean(comp.active) || cycleCompressionCount > 0)) {
        cycleHandsEngaged = true;
      }

      if (cycleHandsEngaged) {
        if (!handsOnChest && prevHandsOnChest) {
          handsOffCount += 1;
        }
        prevHandsOnChest = handsOnChest;
      } else {
        prevHandsOnChest = handsOnChest;
      }

      if (typeof comp.rate_bpm === "number" && Number.isFinite(comp.rate_bpm)) {
        lastBpm = comp.rate_bpm;
        if (comp.active && handsOnChest) {
          rateSamples.push(comp.rate_bpm);
        }
      } else if (comp.rate_bpm === null) {
        lastBpm = null;
      }

      if (comp.zone === "slow" || comp.zone === "ok" || comp.zone === "fast") {
        lastZone = comp.zone;
        if (comp.active && handsOnChest) {
          totalZoneSamples += 1;
          if (comp.zone === "ok") {
            okZoneSamples += 1;
          } else if (comp.zone === "slow") {
            slowZoneSamples += 1;
          } else if (comp.zone === "fast") {
            fastZoneSamples += 1;
          }
        }
      } else if (comp.zone === null && comp.rate_bpm === null) {
        lastZone = null;
      }

      // Ghi nhận đợt cảnh báo nhịp kéo dài cho dòng thời gian B7
      const currentWarnCode = !handsOnChest
        ? "hands_off"
        : lastZone === "slow"
          ? "slow"
          : lastZone === "fast"
            ? "fast"
            : null;
      if (currentWarnCode === "slow" || currentWarnCode === "fast") {
        if (!activeWarnEpisode || activeWarnEpisode.code !== currentWarnCode) {
          flushWarnEpisode();
          activeWarnEpisode = {
            code: currentWarnCode,
            startSec: elapsedActiveSec,
            durationSec: dt,
          };
        } else {
          activeWarnEpisode.durationSec += dt;
        }
      } else {
        flushWarnEpisode();
      }

      const isActivelyCompressing =
        (Boolean(comp.active) || cycleCompressionCount > 0) && handsOnChest;

      if (Boolean(comp.active) && handsOnChest) {
        everCompressedInStep = true;
        noStartElapsedSec = 0;
        currentPauseSec = 0;
      } else if (cycleCompressionCount > 0 && handsOnChest && comp.rate_bpm === null) {
        // 5 lần ép đầu đang khởi động bộ đo
        everCompressedInStep = true;
        noStartElapsedSec = 0;
        currentPauseSec = 0;
      } else if (!everCompressedInStep) {
        noStartElapsedSec += dt;
        if (
          msg.signals?.mouth_to_mouth === true ||
          noStartElapsedSec > cfg.skipCompressDangerSec
        ) {
          triggerDanger("skipped_compressions");
          return getState();
        }
      } else if (!Boolean(comp.active) || !handsOnChest) {
        currentPauseSec += dt;
        if (currentPauseSec > longestPauseSec) {
          longestPauseSec = currentPauseSec;
        }
        if (currentPauseSec > cfg.longPauseDangerSec) {
          triggerDanger("long_pause");
          return getState();
        }
      }

      // Chuyển sang bước thổi (hoặc kết thúc chu kỳ ở Cấp 1) theo web/vision/README.md:
      // count >= 30, hoặc đã ép >= 26 lần rồi tự dừng ép (active: true -> false) để nghiêng sang thổi
      const stoppedNearThirty =
        step.breathsPerCycle > 0 &&
        cycleCompressionCount >= Math.max(26, step.compressionsPerCycle - 4) &&
        prevActive === true &&
        comp.active === false;
      prevActive = Boolean(comp.active);

      if (
        (cycleCompressionCount >= step.compressionsPerCycle || stoppedNearThirty) &&
        isActivelyCompressing !== undefined
      ) {
        flushWarnEpisode();
        if (step.breathsPerCycle > 0 && step.breathDurationSec > 0) {
          subPhase = "breath";
          breathElapsedSec = 0;
          currentPauseSec = 0;
          if (typeof cfg.onResetCycleCount === "function") {
            cfg.onResetCycleCount();
          }
        } else {
          completedCycles += 1;
          cycleBaseCount = null;
          cycleCompressionCount = 0;
          cycleHandsEngaged = false;
          if (typeof cfg.onResetCycleCount === "function") {
            cfg.onResetCycleCount();
          }
          if (completedCycles >= step.cycles) {
            advanceToNextStepOrFinish();
            return getState();
          }
        }
      }

      // Tối đa 6 phút cho phiên CPR theo spec
      if (elapsedActiveSec >= cfg.maxSessionSec) {
        completeSession("finished");
      }
    }

    return getState();
  }

  function getState() {
    return { ...buildViewState(), level: protocol.level };
  }

  function buildViewState() {
    const step = currentStep();
    const progress = computeProgressState();
    const fpsSnap = fpsMonitor.getSnapshot();
    const isThermalNow =
      !interrupted &&
      !stopped &&
      !activeDanger &&
      (forcedThermal || Boolean(fpsSnap.activeWarning));

    const stepBarLabel =
      step.kind === "cpr-compressions" && subPhase === "breath"
        ? step.breathBarLabel || "Thổi hơi"
        : step.barLabel;
    const contextText = buildTopBarContext(protocol, stepBarLabel);

    // 1. Phiên bị gián đoạn (B6x · gián đoạn — 80:392)
    if (interrupted) {
      return {
        screenId: "b6x",
        stateKey: "gian-doan",
        hudMode: "step",
        status: "paused",
        contextText,
        timerPrefix: "",
        timerValue: "",
        timerText: SESSION_COPY.timerInterruptedText,
        timerAriaLabel: SESSION_COPY.timerInterruptedText,
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "paused",
        },
        prompt: SESSION_COPY.interruptedPrompt,
        note: SESSION_COPY.interruptedNote,
        countdownParts: null,
        rateRing: { visible: false, state: "measuring", bpm: null },
        holdTimer: { visible: false, state: "ok", elapsedText: "", targetText: "" },
        warning: null,
        danger: null,
        progress,
        paused: true,
        stopped: false,
        interrupted: true,
        completed,
        actions: [
          {
            id: "restart",
            label: SESSION_COPY.interruptedRestartLabel,
            kind: "primary",
          },
          {
            id: "exit",
            label: SESSION_COPY.interruptedExitLabel,
            kind: "secondary",
          },
        ],
        metronomeActive: false,
        speechText: SESSION_COPY.interruptedPrompt,
      };
    }

    // 2. Phiên đã dừng do mất người > 30 giây (B6 · đã dừng — 80:347)
    if (stopped) {
      return {
        screenId: protocol.module === "cam-mau" ? "b6-cam-mau" : "b6-cpr",
        stateKey: "da-dung",
        hudMode: "step",
        status: "paused",
        contextText,
        timerPrefix: "",
        timerValue: "",
        timerText: SESSION_COPY.timerStoppedText,
        timerAriaLabel: SESSION_COPY.timerStoppedText,
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "paused",
        },
        prompt: SESSION_COPY.stoppedPrompt,
        note: SESSION_COPY.stoppedNote,
        countdownParts: null,
        rateRing: { visible: false, state: "measuring", bpm: null },
        holdTimer: { visible: false, state: "ok", elapsedText: "", targetText: "" },
        warning: null,
        danger: null,
        progress,
        paused: true,
        stopped: true,
        interrupted: false,
        completed,
        actions: [
          {
            id: "resume",
            label: SESSION_COPY.stoppedResumeLabel,
            kind: "primary",
          },
          {
            id: "exit",
            label: SESSION_COPY.stoppedExitLabel,
            kind: "secondary",
          },
        ],
        metronomeActive: false,
        speechText: SESSION_COPY.stoppedPrompt,
      };
    }

    // 3. Lỗi nguy hiểm phủ đỏ toàn màn (80:311 / 80:384)
    if (activeDanger) {
      const meta = dangerMetaForCode(
        activeDanger.code,
        step.kind === "cpr-compressions",
        protocol.variant
      );
      const isBleed = protocol.module === "cam-mau";
      const clockVal = formatClockSec(elapsedActiveSec);
      return {
        screenId: isBleed ? "b6-cam-mau" : "b6-cpr",
        stateKey: isBleed ? "nhac-tay" : "loi-nguy-hiem",
        hudMode: isBleed ? "bleed" : "cpr",
        status: "danger",
        contextText,
        timerPrefix: SESSION_COPY.timerElapsedPrefix,
        timerValue: clockVal,
        timerText: "",
        timerAriaLabel: formatTimerAria(
          SESSION_COPY.timerElapsedPrefix,
          elapsedActiveSec
        ),
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "danger",
        },
        prompt: meta.command,
        note: "",
        countdownParts: null,
        rateRing: { visible: false, state: "measuring", bpm: null },
        holdTimer: {
          visible: false,
          state: "lifted",
          elapsedText: formatClockSec(stepElapsedSec),
          targetText: step.targetHoldSec ? formatClockSec(step.targetHoldSec) : "",
        },
        warning: null,
        danger: {
          code: meta.code,
          badge: meta.badge,
          command: meta.command,
          reason: meta.reason,
          note: meta.note,
        },
        progress,
        paused: true,
        stopped: false,
        interrupted: false,
        completed,
        actions: [],
        metronomeActive: false,
        speechText: meta.command,
      };
    }

    // 4. Tạm dừng do bước ra khỏi khung > 2 giây hoặc bấm nút tạm dừng (80:333)
    if (manualPaused || missingPersonSec > cfg.missingPauseSec) {
      const pauseSec = manualPaused ? manualPauseSec : missingPersonSec;
      const pauseVal = formatClockSec(pauseSec);
      return {
        screenId: protocol.module === "cam-mau" ? "b6-cam-mau" : "b6-cpr",
        stateKey: "mat-khung",
        hudMode: "step",
        status: "paused",
        contextText,
        timerPrefix: SESSION_COPY.timerPausedPrefix,
        timerValue: pauseVal,
        timerText: "",
        timerAriaLabel: formatTimerAria(SESSION_COPY.timerPausedPrefix, pauseSec),
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "paused",
        },
        prompt: manualPaused ? SESSION_COPY.timerPausedPrefix : SESSION_COPY.outOfFramePrompt,
        note: manualPaused ? "" : SESSION_COPY.outOfFrameNote,
        countdownParts: null,
        rateRing: { visible: false, state: "measuring", bpm: null },
        holdTimer: { visible: false, state: "ok", elapsedText: "", targetText: "" },
        warning: null,
        danger: null,
        progress,
        paused: true,
        stopped: false,
        interrupted: false,
        completed,
        actions: manualPaused ? [
          { id: "resume-manual", label: "Tiếp tục", kind: "primary" },
          { id: "end", label: "Kết thúc", kind: "secondary" },
        ] : [],
        metronomeActive: false,
        speechText: manualPaused ? "" : SESSION_COPY.outOfFramePrompt,
      };
    }

    // 5. Cảnh báo máy nóng / tụt FPS kéo dài (B6x · máy nóng — 80:411)
    if (isThermalNow) {
      return {
        screenId: "b6x",
        stateKey: "may-nong",
        hudMode: "step",
        status: "warn",
        contextText,
        timerPrefix: "",
        timerValue: "",
        timerText: SESSION_COPY.timerThermalText,
        timerAriaLabel: SESSION_COPY.timerThermalText,
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "paused",
        },
        prompt: SESSION_COPY.thermalPrompt,
        note: SESSION_COPY.thermalNote,
        countdownParts: null,
        rateRing: { visible: false, state: "measuring", bpm: null },
        holdTimer: { visible: false, state: "ok", elapsedText: "", targetText: "" },
        warning: {
          code: "thermal",
          label: SESSION_COPY.thermalBand,
        },
        danger: null,
        progress,
        paused: true,
        stopped: false,
        interrupted: false,
        completed,
        actions: [],
        metronomeActive: false,
        speechText: SESSION_COPY.thermalPrompt,
      };
    }

    const elapsedVal = formatClockSec(elapsedActiveSec);
    const elapsedAria = formatTimerAria(
      SESSION_COPY.timerElapsedPrefix,
      elapsedActiveSec
    );

    // 6. Trạng thái "Đã sửa" (CHỈ có sau lỗi nguy hiểm — Figma 80:319)
    if (resolvedRemainingSec > 0) {
      const resumeText = `Tốt. Tiếp tục ${step.resumeLabel || "ép tim"}`;
      return {
        screenId: protocol.module === "cam-mau" ? "b6-cam-mau" : "b6-cpr",
        stateKey: "da-sua",
        hudMode: "step",
        status: "resolved",
        contextText,
        timerPrefix: SESSION_COPY.timerElapsedPrefix,
        timerValue: elapsedVal,
        timerText: "",
        timerAriaLabel: elapsedAria,
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "resolved",
        },
        prompt: resumeText,
        note: SESSION_COPY.resolvedNote,
        countdownParts: null,
        rateRing: { visible: false, state: "measuring", bpm: null },
        holdTimer: { visible: false, state: "ok", elapsedText: "", targetText: "" },
        warning: null,
        danger: null,
        progress,
        paused: false,
        stopped: false,
        interrupted: false,
        completed,
        actions: [],
        metronomeActive: false,
        speechText: resumeText,
      };
    }

    // 7. Bước tự xác nhận (Figma 80:276)
    if (step.kind === "self-confirm") {
      const rem = Math.max(1, Math.ceil(step.durationSec - stepElapsedSec));
      const parts = formatSelfConfirmCountdown(rem);
      const promptText = protocol.silentPrompts
        ? SESSION_COPY.level3SilentPrompt
        : step.prompt;
      return {
        screenId: protocol.module === "cam-mau" ? "b6-cam-mau" : "b6-cpr",
        stateKey: "buoc-tu-xac-nhan",
        hudMode: "step",
        status: "measuring",
        contextText,
        timerPrefix: SESSION_COPY.timerElapsedPrefix,
        timerValue: elapsedVal,
        timerText: "",
        timerAriaLabel: elapsedAria,
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "self-confirm",
        },
        prompt: promptText,
        note: parts.fullText,
        countdownParts: parts,
        rateRing: { visible: false, state: "measuring", bpm: null },
        holdTimer: { visible: false, state: "ok", elapsedText: "", targetText: "" },
        warning: null,
        danger: null,
        progress,
        paused: false,
        stopped: false,
        interrupted: false,
        completed,
        actions: [],
        metronomeActive: false,
        speechText: protocol.silentPrompts ? "" : promptText,
      };
    }

    // 8. Kỹ năng Cấp 1 Đặt tay đúng chỗ
    if (step.kind === "cpr-place-hands") {
      const warnHands = !lastHandsOnChest;
      const promptText = warnHands
        ? SESSION_COPY.cprHandsOffPrompt
        : SESSION_COPY.cprPlaceHandsPrompt;
      return {
        screenId: "b6-cpr",
        stateKey: warnHands ? "tay-roi-nguc" : placeHandsSeen ? "dung-nhip" : "dang-do",
        hudMode: "step",
        status: warnHands ? "warn" : placeHandsSeen ? "ok" : "measuring",
        contextText,
        timerPrefix: SESSION_COPY.timerElapsedPrefix,
        timerValue: elapsedVal,
        timerText: "",
        timerAriaLabel: elapsedAria,
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "place-hands",
        },
        prompt: promptText,
        note: "",
        countdownParts: null,
        rateRing: { visible: false, state: "measuring", bpm: null },
        holdTimer: { visible: false, state: "ok", elapsedText: "", targetText: "" },
        warning: warnHands
          ? { code: "hands_off", label: SESSION_COPY.cprHandsOffBand }
          : null,
        danger: null,
        progress,
        paused: false,
        stopped: false,
        interrupted: false,
        completed,
        actions: [],
        metronomeActive: false,
        speechText: promptText,
      };
    }

    // 9. Bước Cầm máu đang giữ (Figma 80:370), đồng hồ đếm xuôi
    if (step.kind === "timed-hold") {
      const holdElapsed = formatClockSec(
        Math.min(step.targetHoldSec, stepElapsedSec)
      );
      const holdTarget = formatClockSec(step.targetHoldSec);
      const liftedNow = touchMode && !palmDown && holdPressedOnce;
      const waitingTouch = touchMode && !holdPressedOnce && waitingTouchSec >= 10;
      let promptText = protocol.silentPrompts ? SESSION_COPY.level3SilentPrompt : step.prompt;
      if (!protocol.silentPrompts && liftedNow) promptText = SESSION_COPY.dangerBleedLiftCommand;
      if (waitingTouch) promptText = SESSION_COPY.bleedNoTouchPrompt;
      return {
        screenId: "b6-cam-mau",
        stateKey: "dang-giu",
        hudMode: "bleed",
        status: "ok",
        contextText,
        timerPrefix: SESSION_COPY.timerElapsedPrefix,
        timerValue: elapsedVal,
        timerText: "",
        timerAriaLabel: elapsedAria,
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "hold",
        },
        prompt: promptText,
        note: "",
        countdownParts: null,
        rateRing: { visible: false, state: "measuring", bpm: null },
        holdTimer: {
          visible: true,
          state: liftedNow ? "lifted" : "ok",
          elapsedText: holdElapsed,
          targetText: holdTarget,
        },
        warning: null,
        danger: null,
        progress,
        paused: false,
        stopped: false,
        interrupted: false,
        completed,
        actions: [{ id: "end", label: "Kết thúc", kind: "secondary" }],
        metronomeActive: false,
        speechText: protocol.silentPrompts && !waitingTouch ? "" : promptText,
      };
    }

    // 10. Bước Thổi 2 hơi xen giữa các chu kỳ ép tim (Figma 80:296)
    if (subPhase === "breath") {
      const promptText = protocol.silentPrompts
        ? SESSION_COPY.level3SilentPrompt
        : SESSION_COPY.cprBreathPrompt;
      return {
        screenId: "b6-cpr",
        stateKey: "thoi-hoi",
        hudMode: "step",
        status: "measuring",
        contextText,
        timerPrefix: SESSION_COPY.timerElapsedPrefix,
        timerValue: elapsedVal,
        timerText: "",
        timerAriaLabel: elapsedAria,
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "breath",
        },
        prompt: promptText,
        note: protocol.silentPrompts ? "" : SESSION_COPY.cprBreathNote,
        countdownParts: null,
        rateRing: { visible: false, state: "measuring", bpm: null },
        holdTimer: { visible: false, state: "ok", elapsedText: "", targetText: "" },
        warning: null,
        danger: null,
        progress,
        paused: false,
        stopped: false,
        interrupted: false,
        completed,
        actions: [],
        metronomeActive: false,
        speechText: protocol.silentPrompts ? "" : promptText,
      };
    }

    // 11. Bước Ép tim CPR (80:187, 80:212, 80:237, 75:27, 80:262)
    // Cấp 3 không nhắc cảnh báo kỹ thuật, chỉ dừng khi gặp lỗi nguy hiểm
    if (protocol.silentPrompts) {
      const hasRate = typeof lastBpm === "number" && Number.isFinite(lastBpm);
      const ringState = !hasRate
        ? "measuring"
        : lastZone === "slow" || lastZone === "fast"
          ? lastZone
          : "ok";
      return {
        screenId: "b6-cpr",
        stateKey: hasRate ? "dung-nhip" : "dang-do",
        hudMode: "cpr",
        status: hasRate ? "ok" : "measuring",
        contextText,
        timerPrefix: SESSION_COPY.timerElapsedPrefix,
        timerValue: elapsedVal,
        timerText: "",
        timerAriaLabel: elapsedAria,
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "compress",
        },
        prompt: SESSION_COPY.level3SilentPrompt,
        note: "",
        countdownParts: null,
        rateRing: {
          visible: true,
          state: ringState,
          bpm: hasRate ? Math.round(lastBpm) : null,
        },
        holdTimer: { visible: false, state: "ok", elapsedText: "", targetText: "" },
        warning: null,
        danger: null,
        progress,
        paused: false,
        stopped: false,
        interrupted: false,
        completed,
        actions: [],
        metronomeActive: false,
        speechText: "",
      };
    }

    const hasBpm = typeof lastBpm === "number" && Number.isFinite(lastBpm);
    const roundedBpm = hasBpm ? Math.round(lastBpm) : null;

    if (cycleHandsEngaged && !lastHandsOnChest) {
      const ringState = !hasBpm
        ? "measuring"
        : lastZone === "slow" || lastZone === "fast"
          ? lastZone
          : "ok";
      return {
        screenId: "b6-cpr",
        stateKey: "tay-roi-nguc",
        hudMode: "cpr",
        status: "warn",
        contextText,
        timerPrefix: SESSION_COPY.timerElapsedPrefix,
        timerValue: elapsedVal,
        timerText: "",
        timerAriaLabel: elapsedAria,
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "compress",
        },
        prompt: SESSION_COPY.cprHandsOffPrompt,
        note: "",
        countdownParts: null,
        rateRing: {
          visible: true,
          state: ringState,
          bpm: roundedBpm,
        },
        holdTimer: { visible: false, state: "ok", elapsedText: "", targetText: "" },
        warning: {
          code: "hands_off",
          label: SESSION_COPY.cprHandsOffBand,
        },
        danger: null,
        progress,
        paused: false,
        stopped: false,
        interrupted: false,
        completed,
        actions: [],
        metronomeActive: true,
        speechText: SESSION_COPY.cprHandsOffPrompt,
      };
    }

    if (!hasBpm || lastZone === null) {
      return {
        screenId: "b6-cpr",
        stateKey: "dang-do",
        hudMode: "cpr",
        status: "measuring",
        contextText,
        timerPrefix: SESSION_COPY.timerElapsedPrefix,
        timerValue: elapsedVal,
        timerText: "",
        timerAriaLabel: elapsedAria,
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "compress",
        },
        prompt: SESSION_COPY.cprMeasuringPrompt,
        note: "",
        countdownParts: null,
        rateRing: {
          visible: true,
          state: "measuring",
          bpm: null,
        },
        holdTimer: { visible: false, state: "ok", elapsedText: "", targetText: "" },
        warning: null,
        danger: null,
        progress,
        paused: false,
        stopped: false,
        interrupted: false,
        completed,
        actions: [],
        metronomeActive: true,
        speechText: SESSION_COPY.cprMeasuringPrompt,
      };
    }

    if (lastZone === "slow") {
      return {
        screenId: "b6-cpr",
        stateKey: "cham",
        hudMode: "cpr",
        status: "warn",
        contextText,
        timerPrefix: SESSION_COPY.timerElapsedPrefix,
        timerValue: elapsedVal,
        timerText: "",
        timerAriaLabel: elapsedAria,
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "compress",
        },
        prompt: SESSION_COPY.cprSlowPrompt,
        note: "",
        countdownParts: null,
        rateRing: {
          visible: true,
          state: "slow",
          bpm: roundedBpm,
        },
        holdTimer: { visible: false, state: "ok", elapsedText: "", targetText: "" },
        warning: {
          code: "slow",
          label: SESSION_COPY.cprSlowBand,
        },
        danger: null,
        progress,
        paused: false,
        stopped: false,
        interrupted: false,
        completed,
        actions: [],
        metronomeActive: true,
        speechText: SESSION_COPY.cprSlowPrompt,
      };
    }

    if (lastZone === "fast") {
      return {
        screenId: "b6-cpr",
        stateKey: "nhanh",
        hudMode: "cpr",
        status: "warn",
        contextText,
        timerPrefix: SESSION_COPY.timerElapsedPrefix,
        timerValue: elapsedVal,
        timerText: "",
        timerAriaLabel: elapsedAria,
        step: {
          index: stepIndex,
          number: stepIndex + 1,
          total: protocol.steps.length,
          id: step.id,
          barLabel: stepBarLabel,
          kind: step.kind,
          phase: "compress",
        },
        prompt: SESSION_COPY.cprFastPrompt,
        note: "",
        countdownParts: null,
        rateRing: {
          visible: true,
          state: "fast",
          bpm: roundedBpm,
        },
        holdTimer: { visible: false, state: "ok", elapsedText: "", targetText: "" },
        warning: {
          code: "fast",
          label: SESSION_COPY.cprFastBand,
        },
        danger: null,
        progress,
        paused: false,
        stopped: false,
        interrupted: false,
        completed,
        actions: [],
        metronomeActive: true,
        speechText: SESSION_COPY.cprFastPrompt,
      };
    }

    return {
      screenId: "b6-cpr",
      stateKey: "dung-nhip",
      hudMode: "cpr",
      status: "ok",
      contextText,
      timerPrefix: SESSION_COPY.timerElapsedPrefix,
      timerValue: elapsedVal,
      timerText: "",
      timerAriaLabel: elapsedAria,
      step: {
        index: stepIndex,
        number: stepIndex + 1,
        total: protocol.steps.length,
        id: step.id,
        label: step.label,
        barLabel: stepBarLabel,
        kind: step.kind,
        phase: "compress",
      },
      prompt: SESSION_COPY.cprOkPrompt,
      note: "",
      countdownParts: null,
      rateRing: {
        visible: true,
        state: "ok",
        bpm: roundedBpm,
      },
      holdTimer: { visible: false, state: "ok", elapsedText: "", targetText: "" },
      warning: null,
      danger: null,
      progress,
      paused: false,
      stopped: false,
      interrupted: false,
      completed,
      actions: [],
      metronomeActive: true,
      speechText: SESSION_COPY.cprOkPrompt,
    };
  }

  return {
    protocol,
    onFrame,
    getState,
    getResult() {
      return finalResult;
    },
    pause() {
      if (!completed && !interrupted && !stopped) {
        manualPaused = true;
        manualPauseSec = 0;
      }
      return getState();
    },
    resume() {
      manualPaused = false;
      manualPauseSec = 0;
      return getState();
    },
    togglePause() {
      if (manualPaused) {
        return this.resume();
      }
      return this.pause();
    },
    resumeFromStopped() {
      if (stopped && !completed && !interrupted) {
        stopped = false;
        missingPersonSec = 0;
        noStartElapsedSec = 0;
        currentPauseSec = 0;
        if (typeof cfg.onResetMeter === "function") {
          cfg.onResetMeter();
        }
      }
      return getState();
    },
    setThermalWarning(active) {
      forcedThermal = Boolean(active);
      return getState();
    },
    interrupt(reason = SESSION_COPY.interruptedDefaultReason) {
      if (!completed) {
        interrupted = true;
        interruptionReason = String(reason || SESSION_COPY.interruptedDefaultReason);
        completeSession("interrupted");
      }
      return getState();
    },
    finishNow() {
      return completeSession(interrupted ? "interrupted" : "finished");
    },
  };
}

export default createSessionEngine;
