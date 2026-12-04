import { SESSION_COPY } from "./steps.js";

const FIVE_TODO = ["todo", "todo", "todo", "todo", "todo"];

function promptVM(text, glyph = null) {
  const length = Array.from(String(text || "").normalize("NFC")).length;
  return { text: text || "", glyph, size: length <= 12 ? "s" : length <= 20 ? "m" : "l" };
}

/** Số nhịp và vùng nhịp cho vòng nhịp (spec 5.3 B6: số nhịp trong vòng, màu theo trạng thái nhịp). */
function ringRate(state) {
  const bpm = state.rateRing?.bpm;
  const zone = state.rateRing?.state;
  return {
    bpm: typeof bpm === "number" && Number.isFinite(bpm) ? Math.round(bpm) : null,
    zone: zone === "ok" || zone === "slow" || zone === "fast" ? zone : "measuring",
  };
}

function resolveLevel(state, ctx) {
  const level = Number(ctx.level ?? state.level ?? /Cấp\s*([123])/.exec(state.contextText || "")?.[1]);
  return level === 1 || level === 2 || level === 3 ? level : null;
}

function toProgress(segments, level) {
  if (level === 3 || !Array.isArray(segments)) return [...FIVE_TODO];
  return Array.from({ length: 5 }, (_, i) => {
    const value = segments[i];
    return value === "done" || value === "current" ? value : "todo";
  });
}

function mapActions(actions, stateKey) {
  return (actions || []).map((action) => ({
    id: action.id,
    label: action.id === "resume" && stateKey === "da-dung"
      ? SESSION_COPY.stoppedResumeLabel
      : action.id === "exit" && stateKey === "da-dung"
        ? SESSION_COPY.stoppedExitLabel
        : action.id === "resume-manual"
          ? "Tiếp tục"
          : action.id === "end"
            ? "Kết thúc"
            : action.label,
    primary: action.kind === "primary",
  }));
}

/** Convert the existing engine/HUD snapshot to the presentation contract used by Practice screens. */
export function toPracticeVM(engineState = {}, ctx = {}) {
  const state = engineState || {};
  const level = resolveLevel(state, ctx);
  const stateKey = state.stateKey || state.state || "measuring";
  const module = ctx.module || (state.hudMode === "bleed" ? "cam-mau" : "cpr");
  const l3 = level === 3;
  const streak = level === 1 && ctx.store && ctx.skillId
    ? ctx.store.getProgress?.(module, ctx.variant, 1)?.skills?.[ctx.skillId]?.streak
    : null;
  const progress = toProgress(state.progress?.segments, level);
  const base = {
    state: "measuring",
    level,
    module,
    title: ctx.title || state.contextText || "",
    stepLabel: l3 ? "" : ctx.stepLabel || state.step?.barLabel || state.step?.label || "",
    chip: null,
    streak: Number.isFinite(streak) ? { n: Math.max(0, Math.min(streak, 3)), of: 3 } : null,
    timerText: state.timerText || state.timerValue || "",
    notice: ctx.notice || null,
    prompt: promptVM(state.prompt),
    caption: state.note || null,
    ring: null,
    band: null,
    progress,
    actions: [],
    checklist: ctx.checklist || null,
    fatal: null,
  };

  if (state.status === "danger" || state.danger) {
    return { ...base, state: "fatal", prompt: null, caption: null, progress, fatal: {
      chipLabel: state.danger?.badge || SESSION_COPY.dangerBadge,
      command: state.danger?.command || state.prompt || "",
      note: state.danger?.note || "",
    } };
  }
  if (stateKey === "may-nong") {
    return { ...base, state: "thermal", chip: { kind: "warning", label: "Cảnh báo" },
      band: { label: state.warning?.label || SESSION_COPY.thermalBand } };
  }
  if (stateKey === "calibrating" || state.status === "calibrating") {
    return { ...base, state: "calibrating", chip: { kind: "calibrating", label: "Đang căn chỉnh" },
      prompt: promptVM(state.prompt) };
  }
  if (state.status === "unscored" || stateKey === "unscored") {
    return { ...base, state: "unscored", chip: { kind: "unscored", label: "Bước chưa chấm" }, ring: null };
  }
  // Cầm máu: hộp tự đánh giá cuối phiên, dùng bố cục lời nhắc + nút của màn đã dừng.
  if (stateKey === "tu-danh-gia") {
    return { ...base, state: "stopped", chip: null, prompt: promptVM(state.prompt), caption: null,
      actions: mapActions(state.actions, stateKey) };
  }
  if (state.stopped || stateKey === "da-dung") {
    return { ...base, state: "stopped", chip: null, prompt: promptVM(state.prompt || SESSION_COPY.stoppedPrompt),
      caption: state.note || SESSION_COPY.stoppedNote, actions: mapActions(state.actions, stateKey) };
  }
  if (state.interrupted || stateKey === "gian-doan") {
    return { ...base, state: "paused", chip: { kind: "paused", label: "Đã tạm dừng" },
      prompt: promptVM(state.prompt || SESSION_COPY.interruptedPrompt, "pause"),
      actions: mapActions(state.actions, stateKey) };
  }
  if (stateKey === "mat-khung" && state.status === "paused") {
    const manuallyPaused = (state.actions || []).length > 0;
    return { ...base, state: manuallyPaused ? "paused" : "lost",
      chip: { kind: manuallyPaused ? "paused" : "lost", label: manuallyPaused ? "Đã tạm dừng" : "Tạm dừng đo" },
      prompt: promptVM(manuallyPaused ? (state.prompt || SESSION_COPY.timerPausedPrefix) : SESSION_COPY.timerPausedPrefix, "pause"),
      actions: mapActions(state.actions, stateKey) };
  }
  if (l3 && module === "cam-mau") {
    // Cầm máu không đo bằng camera: không có nhãn "Đang đo".
    return { ...base, state: "l3", chip: null, prompt: { ...promptVM(SESSION_COPY.level3SilentPrompt), size: "l" },
      caption: null, ring: null, band: null };
  }
  if (l3) {
    return { ...base, state: "l3", chip: { kind: "neutral", label: "Đang đo" },
      prompt: { ...promptVM("Đang đo"), size: "l" },
      caption: null,
      ring: state.rateRing?.visible ? { visible: true, still: true, tempoMs: null } : null,
      band: null };
  }
  if (state.hudMode === "bleed" && state.holdTimer?.visible) {
    return { ...base, state: "hold", chip: null,
      prompt: promptVM(state.prompt),
      caption: state.holdTimer.elapsedText || "0:00" };
  }
  if (state.status === "warn") {
    return { ...base, state: "warning", chip: { kind: "warning", label: "Cảnh báo" },
      prompt: promptVM(state.prompt),
      ring: !l3 && state.rateRing?.visible ? { visible: true, still: false, tempoMs: ctx.tempoMs || null, ...ringRate(state) } : null,
      band: { label: state.warning?.label || "" } };
  }
  if (state.stateKey === "dung-nhip" && state.status === "ok" && !l3) {
    return { ...base, state: "correct", chip: { kind: "measuring", label: "Đang đo" },
      prompt: promptVM(state.prompt, "check"),
      ring: { visible: true, still: false, tempoMs: ctx.tempoMs || null, ...ringRate(state) } };
  }
  return { ...base, state: state.status === "measuring" ? "measuring" : "measuring",
    chip: { kind: "measuring", label: "Đang đo" },
    ring: state.rateRing?.visible ? { visible: true, still: true, tempoMs: null, ...ringRate(state) } : null };
}

export default toPracticeVM;
