/**
 * Kho dữ liệu trung tâm của AIdRight (Gói 0b).
 * Quản lý hồ sơ người học, tiến độ theo module · biến thể · cấp, cài đặt phiên tập,
 * danh sách SessionResult (hợp đồng giữa Gói 4 ghi và Gói 5 đọc) và bộ nhớ tạm runtime.
 */

import { createStorage } from "./storage.js";

/**
 * Trạng thái chấm của từng bước trong quy trình.
 * - "ok": đúng chuẩn (✓ Đúng)
 * - "fail": sai chuẩn (✗ Sai)
 * - "warn": đạt một phần / cảnh báo (▲ Chậm, ...)
 * - "unseen": camera không thấy (Không thấy)
 * - "unscored": bước tự xác nhận chưa chấm bằng camera (– Chưa chấm)
 * @typedef {"ok" | "fail" | "warn" | "unseen" | "unscored"} StepCheckStatus
 */

/**
 * Kết quả từng bước trong phiên tập (mục B7 của spec).
 * @typedef {Object} SessionStepResult
 * @property {string} id - Mã bước (ví dụ: "kiem-tra-phan-ung", "ep-tim-30-2")
 * @property {string} label - Tên bước hiển thị trên B7
 * @property {StepCheckStatus} status - Kết quả chấm bước
 * @property {string} [detail] - Nhãn chi tiết nếu khác mặc định (ví dụ: "Chậm")
 */

/**
 * Chỉ số đo lường của phiên tập (mục B7 của spec).
 * Độ sâu ép ở Đợt 1 luôn cố định là "chưa đo".
 * @typedef {Object} SessionMetrics
 * @property {number | null} meanRateBpm - Nhịp ép trung bình (lần/phút), null với Cầm máu
 * @property {number | null} inTargetPct - Phần trăm thời gian/lần ép trong 100–120 lần/phút
 * @property {number | null} longestPauseSec - Khoảng dừng ép dài nhất (giây)
 * @property {number | null} handsOffCount - Số lần tay rời ngực (null = thiếu, không phải 0)
 * @property {"chưa đo"} depth - Độ sâu ép (luôn là "chưa đo" trong Đ1)
 * @property {number | null} [holdDurationSec] - Thời gian giữ ép liên tục (giây, cho Cầm máu)
 * @property {number | null} [liftCount] - Số lần nhấc tay sớm (cho Cầm máu)
 * @property {number | null} [offTargetSec] - Số giây ép lệch chỗ (cho Cầm máu)
 */

/**
 * Sự kiện lỗi nguy hiểm xảy ra trong phiên tập.
 * @typedef {Object} DangerErrorEvent
 * @property {string} code - Mã lỗi ("doll_lifted" | "long_pause" | "skipped_compressions" | "hand_lifted_early" | "off_target")
 * @property {string} label - Mô tả đầy đủ trên thẻ lỗi nguy hiểm B7
 * @property {string} [shortLabel] - Mô tả ngắn cho bản tóm tắt ngang B7
 * @property {number} atSec - Thời điểm xảy ra tính từ đầu phiên (giây)
 * @property {number | null} [resolvedAfterSec] - Số giây đến khi sửa xong (null nếu chưa sửa)
 */

/**
 * Mốc sự kiện trên dòng thời gian lỗi ở B7.
 * @typedef {Object} SessionTimelineEvent
 * @property {number} atSec - Thời điểm tính bằng giây từ đầu phiên
 * @property {string} label - Nội dung mốc thời gian
 * @property {"info" | "warn" | "danger"} severity - Mức độ hiển thị
 * @property {string} [chipLabel] - Nhãn chip đi kèm (ví dụ: "Nguy hiểm", "Chậm")
 */

/**
 * Thống kê tốc độ khung hình trong phiên (mục B6x của spec).
 * @typedef {Object} SessionFrameRate
 * @property {number | null} avg - Tốc độ khung hình trung bình (khung/giây)
 * @property {number | null} [min] - Tốc độ khung hình thấp nhất ghi nhận
 * @property {boolean} [throttled] - Máy có bị tụt khung hình kéo dài do nóng không
 */

/**
 * Hợp đồng dữ liệu kết quả phiên tập giữa Gói 4 (ghi) và Gói 5 (đọc).
 * Định nghĩa đầy đủ theo spec mục B7 và B6x.
 * @typedef {Object} SessionResult
 * @property {string} id - Mã định danh phiên duy nhất
 * @property {"cpr" | "cam-mau"} module - Mã module
 * @property {"nguoi-lon" | "tre-em" | "duoi-nuoc" | "mac-dinh" | null} variant - Biến thể bài tập
 * @property {1 | 2 | 3} level - Cấp bài tập (1, 2 hoặc 3)
 * @property {string | null} [skillId] - Mã kỹ năng lẻ nếu tập ở cấp 1
 * @property {string | null} [prop] - Đạo cụ đã chọn ở B1 ("bup-be" | "goi" | "thu-bong" | "khan" | "ao")
 * @property {string} timestamp - Thời điểm hoàn thành (ISO 8601)
 * @property {number} durationSec - Thời lượng đã tập (giây)
 * @property {"pass" | "fail" | "interrupted"} outcome - Kết luận: đạt / chưa đạt / gián đoạn
 * @property {string | null} [interruptionReason] - Lý do gián đoạn (ví dụ: "Có cuộc gọi đến")
 * @property {number | null} score - Điểm số thang 100 (chỉ có ở cấp 3, cấp 1–2 là null)
 * @property {SessionStepResult[]} steps - Kết quả chấm từng bước
 * @property {SessionMetrics} metrics - Các chỉ số đo được trong phiên
 * @property {DangerErrorEvent[]} dangerErrors - Danh sách lỗi nguy hiểm (đặt lên đầu B7)
 * @property {SessionTimelineEvent[]} timeline - Dòng thời gian các mốc và lỗi trong phiên
 * @property {SessionFrameRate} fps - Tốc độ khung hình ghi nhận kèm kết quả
 * @property {string | null} [comparisonText] - Câu đối chiếu so với lần tập liền trước
 * @property {number | null} [unlockedLevel] - Cấp mới vừa mở khoá sau phiên này (nếu có)
 * @property {{ module: string, level: number, skillId: string, label: string } | null} [recommendedSkill] - Gợi ý kỹ năng nên tập lại
 */

/**
 * Hồ sơ người tự tập lưu trên thiết bị.
 * @typedef {Object} UserProfile
 * @property {string} displayName - Tên hiển thị (rỗng = người mới "Chào bạn")
 * @property {boolean} welcomed - Đã xem 3 màn chào A0 chưa
 * @property {boolean} safetyAccepted - Đã bấm "Tôi hiểu" ở màn A0 An toàn chưa
 * @property {"prompt" | "granted" | "denied" | "skipped"} cameraPermission - Trạng thái quyền camera
 * @property {boolean} onboarded - Đã hoàn tất luồng mở đầu để vào thẳng Trang chủ lần sau chưa
 * @property {{ cpr: string, "cam-mau": string }} lastProp - Đạo cụ chọn lần gần nhất ở B1
 */

/**
 * Cài đặt phiên tập ở màn A3.1.
 * @typedef {Object} SessionSettings
 * @property {number} voiceVolume - Âm lượng lời nhắc (0–100)
 * @property {boolean} metronomeEnabled - Bật/tắt tiếng bíp giữ nhịp
 * @property {boolean} skeletonEnabled - Hiện khung xương trên camera
 * @property {"right" | "left"} dominantHand - Tay thuận để hướng dẫn đặt máy
 * @property {boolean} modelCached - Đã tải sẵn phần nhận diện tư thế 9 MB chưa
 */

/**
 * Tiến độ của một cấp trong một biến thể.
 * @typedef {Object} LevelProgress
 * @property {number} pct - Phần trăm hoàn thành (0–100)
 * @property {"locked" | "current" | "done"} state - Trạng thái mở khoá
 * @property {number | null} bestScore - Điểm cao nhất (dùng cho cấp 3)
 * @property {Record<string, { streak: number, confirmed: boolean, done: boolean }>} skills - Tiến độ kỹ năng lẻ (cấp 1)
 */

const STATE_STORAGE_KEY = "app_state_v1";

function createDefaultVariantLevels(firstLevelState = "current") {
  return {
    1: { pct: 0, state: firstLevelState, bestScore: null, skills: {} },
    2: { pct: 0, state: "locked", bestScore: null, skills: {} },
    3: { pct: 0, state: "locked", bestScore: null, skills: {} },
  };
}

export function createInitialState() {
  return {
    profile: {
      displayName: "",
      welcomed: false,
      safetyAccepted: false,
      cameraPermission: "prompt",
      onboarded: false,
      lastProp: {
        cpr: "goi",
        "cam-mau": "khan",
      },
    },
    settings: {
      voiceVolume: 80,
      metronomeEnabled: true,
      skeletonEnabled: false,
      dominantHand: "right",
      modelCached: false,
    },
    progress: {
      cpr: {
        activeVariant: "duoi-nuoc",
        variants: {
          "nguoi-lon": { levels: createDefaultVariantLevels("current") },
          "tre-em": { levels: createDefaultVariantLevels("current") },
          "duoi-nuoc": { levels: createDefaultVariantLevels("current") },
        },
      },
      "cam-mau": {
        activeVariant: "mac-dinh",
        variants: {
          "mac-dinh": { levels: createDefaultVariantLevels("current") },
        },
      },
    },
    results: [],
  };
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

let resultSeq = 0;

/**
 * Chuẩn hoá một đối tượng SessionResult theo đúng hợp đồng B7 / B6x.
 * Đảm bảo depth luôn là "chưa đo" và có lỗi nguy hiểm thì không bao giờ tính là "pass".
 * @param {Partial<SessionResult>} raw
 * @returns {SessionResult}
 */
export function normalizeSessionResult(raw = {}) {
  resultSeq += 1;
  const moduleId = raw.module === "cam-mau" ? "cam-mau" : "cpr";
  const levelNum = raw.level === 3 ? 3 : raw.level === 2 ? 2 : 1;
  const variant =
    raw.variant !== undefined
      ? raw.variant
      : moduleId === "cam-mau"
        ? "mac-dinh"
        : "duoi-nuoc";

  const dangerErrors = Array.isArray(raw.dangerErrors)
    ? raw.dangerErrors.map((d) => ({
        code: String(d.code || "danger"),
        label: String(d.label || ""),
        ...(d.shortLabel ? { shortLabel: String(d.shortLabel) } : {}),
        atSec: Number(d.atSec || 0),
        resolvedAfterSec:
          d.resolvedAfterSec === undefined || d.resolvedAfterSec === null
            ? null
            : Number(d.resolvedAfterSec),
      }))
    : [];

  let outcome =
    raw.outcome === "pass" || raw.outcome === "fail" || raw.outcome === "interrupted"
      ? raw.outcome
      : "fail";

  // Quy tắc chuyên môn bắt buộc: có lỗi nguy hiểm thì chưa đạt, dù đã sửa (trừ phiên gián đoạn)
  if (outcome === "pass" && dangerErrors.length > 0) {
    outcome = "fail";
  }

  const rawMetrics = raw.metrics || {};
  /** @type {SessionMetrics} */
  const metrics = {
    meanRateBpm:
      rawMetrics.meanRateBpm === undefined || rawMetrics.meanRateBpm === null
        ? null
        : Number(rawMetrics.meanRateBpm),
    inTargetPct:
      rawMetrics.inTargetPct === undefined || rawMetrics.inTargetPct === null
        ? null
        : Number(rawMetrics.inTargetPct),
    longestPauseSec:
      rawMetrics.longestPauseSec === undefined || rawMetrics.longestPauseSec === null
        ? null
        : Number(rawMetrics.longestPauseSec),
    handsOffCount:
      rawMetrics.handsOffCount === undefined || rawMetrics.handsOffCount === null
        ? null
        : Number(rawMetrics.handsOffCount),
    depth: "chưa đo",
  };

  if (rawMetrics.holdDurationSec !== undefined) {
    metrics.holdDurationSec =
      rawMetrics.holdDurationSec === null ? null : Number(rawMetrics.holdDurationSec);
  }
  if (rawMetrics.liftCount !== undefined) {
    metrics.liftCount = rawMetrics.liftCount === null ? null : Number(rawMetrics.liftCount);
  }
  if (rawMetrics.offTargetSec !== undefined) {
    metrics.offTargetSec =
      rawMetrics.offTargetSec === null ? null : Number(rawMetrics.offTargetSec);
  }

  const steps = Array.isArray(raw.steps)
    ? raw.steps.map((s, idx) => ({
        id: String(s.id || `step-${idx + 1}`),
        label: String(s.label || ""),
        status:
          s.status === "ok" ||
          s.status === "fail" ||
          s.status === "warn" ||
          s.status === "unseen" ||
          s.status === "unscored"
            ? s.status
            : "unscored",
        ...(s.detail ? { detail: String(s.detail) } : {}),
      }))
    : [];

  const timeline = Array.isArray(raw.timeline)
    ? raw.timeline.map((ev) => ({
        atSec: Number(ev.atSec || 0),
        label: String(ev.label || ""),
        severity:
          ev.severity === "danger" || ev.severity === "warn" ? ev.severity : "info",
        ...(ev.chipLabel ? { chipLabel: String(ev.chipLabel) } : {}),
      }))
    : [];

  let fps = { avg: null, min: null, throttled: false };
  if (typeof raw.fps === "number") {
    fps = { avg: raw.fps, min: raw.fps, throttled: false };
  } else if (raw.fps && typeof raw.fps === "object") {
    fps = {
      avg: raw.fps.avg === undefined || raw.fps.avg === null ? null : Number(raw.fps.avg),
      min: raw.fps.min === undefined || raw.fps.min === null ? null : Number(raw.fps.min),
      throttled: Boolean(raw.fps.throttled),
    };
  }

  return {
    id: String(raw.id || `session-${Date.now()}-${resultSeq}`),
    module: moduleId,
    variant,
    level: levelNum,
    skillId: raw.skillId ? String(raw.skillId) : null,
    prop: raw.prop ? String(raw.prop) : null,
    timestamp: String(raw.timestamp || new Date().toISOString()),
    durationSec: Math.max(0, Number(raw.durationSec || 0)),
    outcome,
    interruptionReason: raw.interruptionReason ? String(raw.interruptionReason) : null,
    score:
      levelNum === 3 && raw.score !== undefined && raw.score !== null
        ? Number(raw.score)
        : null,
    steps,
    metrics,
    dangerErrors,
    timeline,
    fps,
    comparisonText: raw.comparisonText ? String(raw.comparisonText) : null,
    unlockedLevel:
      raw.unlockedLevel === undefined || raw.unlockedLevel === null
        ? null
        : Number(raw.unlockedLevel),
    recommendedSkill: raw.recommendedSkill ? { ...raw.recommendedSkill } : null,
  };
}

function mergeState(base, saved) {
  if (!saved || typeof saved !== "object") {
    return base;
  }
  const next = deepClone(base);
  if (saved.profile && typeof saved.profile === "object") {
    next.profile = {
      ...next.profile,
      ...saved.profile,
      lastProp: {
        ...next.profile.lastProp,
        ...(saved.profile.lastProp || {}),
      },
    };
  }
  if (saved.settings && typeof saved.settings === "object") {
    next.settings = {
      ...next.settings,
      ...saved.settings,
    };
  }
  if (saved.progress && typeof saved.progress === "object") {
    for (const [modKey, modVal] of Object.entries(saved.progress)) {
      if (!modVal || typeof modVal !== "object") {
        continue;
      }
      if (!next.progress[modKey]) {
        next.progress[modKey] = deepClone(modVal);
        continue;
      }
      if (modVal.activeVariant) {
        next.progress[modKey].activeVariant = modVal.activeVariant;
      }
      if (modVal.variants && typeof modVal.variants === "object") {
        for (const [varKey, varVal] of Object.entries(modVal.variants)) {
          if (!varVal || typeof varVal !== "object") {
            continue;
          }
          const baseVar = next.progress[modKey].variants[varKey] || {
            levels: createDefaultVariantLevels("current"),
          };
          const mergedLevels = { ...baseVar.levels };
          if (varVal.levels && typeof varVal.levels === "object") {
            for (const [lvlKey, lvlVal] of Object.entries(varVal.levels)) {
              mergedLevels[lvlKey] = {
                ...(mergedLevels[lvlKey] || {
                  pct: 0,
                  state: "locked",
                  bestScore: null,
                  skills: {},
                }),
                ...lvlVal,
              };
            }
          }
          next.progress[modKey].variants[varKey] = {
            ...baseVar,
            ...varVal,
            levels: mergedLevels,
          };
        }
      }
    }
  }
  if (Array.isArray(saved.results)) {
    next.results = saved.results.map((r) => normalizeSessionResult(r));
  }
  return next;
}

/**
 * Khởi tạo kho dữ liệu ứng dụng.
 * @param {{ storage?: ReturnType<typeof createStorage>, initialState?: object }} [options]
 */
export function createStore(options = {}) {
  const storage = options.storage || createStorage();
  let state = mergeState(createInitialState(), options.initialState || null);
  const listeners = new Set();

  // Bộ nhớ tạm trong phiên chạy (dùng truyền đối tượng vision/camera từ B4-B5 sang B6)
  const runtime = new Map();
  let initPromise = null;

  function notify() {
    const snapshot = deepClone(state);
    for (const fn of listeners) {
      try {
        fn(snapshot);
      } catch {
        // Không để một listener lỗi chặn các listener khác
      }
    }
  }

  async function persist() {
    try {
      await storage.set(STATE_STORAGE_KEY, state);
      return true;
    } catch {
      return false;
    }
  }

  const store = {
    /** Đọc dữ liệu đã lưu trên máy lên bộ nhớ. Gọi nhiều lần vẫn an toàn. */
    async init() {
      if (!initPromise) {
        initPromise = (async () => {
          try {
            const saved = await storage.get(STATE_STORAGE_KEY, null);
            if (saved) {
              state = mergeState(createInitialState(), saved);
              notify();
            }
          } catch {
            // Giữ nguyên state mặc định nếu storage lỗi
          }
          return store;
        })();
      }
      return initPromise;
    },

    getState() {
      return deepClone(state);
    },

    subscribe(listener) {
      if (typeof listener !== "function") {
        return () => {};
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    /* ---------------- Hồ sơ & Luồng mở đầu ---------------- */
    getProfile() {
      return deepClone(state.profile);
    },

    isOnboarded() {
      return Boolean(state.profile.onboarded);
    },

    async updateProfile(patch = {}) {
      state.profile = {
        ...state.profile,
        ...patch,
        lastProp: {
          ...state.profile.lastProp,
          ...(patch.lastProp || {}),
        },
      };
      await persist();
      notify();
      return deepClone(state.profile);
    },

    /* ---------------- Cài đặt phiên tập (A3.1) ---------------- */
    getSettings() {
      return deepClone(state.settings);
    },

    async updateSettings(patch = {}) {
      state.settings = {
        ...state.settings,
        ...patch,
      };
      await persist();
      notify();
      return deepClone(state.settings);
    },

    /* ---------------- Tiến độ theo module · biến thể · cấp ---------------- */
    getProgress(moduleId, variantId, level) {
      if (!moduleId) {
        return deepClone(state.progress);
      }
      const mod = state.progress[moduleId];
      if (!mod) {
        return null;
      }
      if (!variantId) {
        return deepClone(mod);
      }
      const vKey = variantId || mod.activeVariant;
      const variant = mod.variants[vKey];
      if (!variant) {
        return null;
      }
      if (level === undefined || level === null) {
        return deepClone(variant);
      }
      const lvl = variant.levels[String(level)];
      return lvl ? deepClone(lvl) : null;
    },

    async setProgress(moduleId, variantId, level, patch = {}) {
      if (!state.progress[moduleId]) {
        state.progress[moduleId] = {
          activeVariant: variantId || "mac-dinh",
          variants: {},
        };
      }
      const mod = state.progress[moduleId];
      const vKey = variantId || mod.activeVariant || "mac-dinh";
      if (!mod.variants[vKey]) {
        mod.variants[vKey] = { levels: createDefaultVariantLevels("current") };
      }
      if (patch && patch.activeVariant) {
        mod.activeVariant = patch.activeVariant;
      }
      if (level !== undefined && level !== null) {
        const lKey = String(level);
        const currentLvl = mod.variants[vKey].levels[lKey] || {
          pct: 0,
          state: "locked",
          bestScore: null,
          skills: {},
        };
        mod.variants[vKey].levels[lKey] = {
          ...currentLvl,
          ...patch,
          skills: {
            ...(currentLvl.skills || {}),
            ...(patch.skills || {}),
          },
        };
      }
      await persist();
      notify();
      return store.getProgress(moduleId, vKey, level);
    },

    /* ---------------- Kết quả phiên tập (B6 -> B7, A2, Home) ---------------- */
    /**
     * Lấy danh sách kết quả phiên (mới nhất đứng đầu).
     * @param {{ module?: string, variant?: string, level?: number, includeInterrupted?: boolean }} [filter]
     * @returns {SessionResult[]}
     */
    getResults(filter = {}) {
      const includeInterrupted = filter.includeInterrupted !== false;
      return state.results
        .filter((r) => {
          if (!includeInterrupted && r.outcome === "interrupted") {
            return false;
          }
          if (filter.module && r.module !== filter.module) {
            return false;
          }
          if (filter.variant && r.variant !== filter.variant) {
            return false;
          }
          if (filter.level !== undefined && filter.level !== null && r.level !== Number(filter.level)) {
            return false;
          }
          return true;
        })
        .map((r) => deepClone(r));
    },

    /**
     * Lấy kết quả phiên gần nhất theo bộ lọc (mặc định bao gồm cả phiên gián đoạn cho B7).
     * @param {{ module?: string, variant?: string, level?: number, includeInterrupted?: boolean }} [filter]
     * @returns {SessionResult | null}
     */
    getLatestResult(filter = {}) {
      const list = store.getResults(filter);
      return list.length > 0 ? list[0] : null;
    },

    /**
     * Ghi một kết quả phiên mới (từ Gói 4) và lưu xuống thiết bị.
     * Phiên bị gián đoạn ("interrupted") được lưu lịch sử nhưng không tính là chưa đạt hay trừ tiến độ.
     * @param {Partial<SessionResult>} rawResult
     * @returns {Promise<SessionResult>}
     */
    async addSessionResult(rawResult) {
      const normalized = normalizeSessionResult(rawResult);
      state.results = [normalized, ...state.results.filter((r) => r.id !== normalized.id)];

      if (normalized.outcome === "pass") {
        const mod = state.progress[normalized.module];
        const vKey = normalized.variant || ( mod ? mod.activeVariant : "mac-dinh");
        if (mod && mod.variants[vKey]) {
          const levels = mod.variants[vKey].levels;
          const curKey = String(normalized.level);
          if (levels[curKey] && normalized.level >= 2) {
            levels[curKey] = {
              ...levels[curKey],
              pct: 100,
              state: "done",
              bestScore:
                normalized.score !== null
                  ? Math.max(levels[curKey].bestScore ?? 0, normalized.score)
                  : levels[curKey].bestScore,
            };
            if (normalized.level === 2 && levels["3"] && levels["3"].state === "locked") {
              levels["3"] = { ...levels["3"], state: "current" };
            }
          }
        }
      }

      await persist();
      notify();
      return deepClone(normalized);
    },

    /* ---------------- Dữ liệu mẫu / Nạp lại & Xoá sạch (A3.2) ---------------- */
    async hydrate(snapshot = {}) {
      state = mergeState(createInitialState(), snapshot);
      await persist();
      notify();
      return store.getState();
    },

    async clearAll() {
      state = createInitialState();
      runtime.clear();
      await storage.remove(STATE_STORAGE_KEY);
      notify();
      return store.getState();
    },

    /* ---------------- Bộ nhớ tạm Runtime (truyền vision B4/B5 -> B6) ---------------- */
    setRuntime(key, value) {
      runtime.set(key, value);
    },

    getRuntime(key, fallback = null) {
      return runtime.has(key) ? runtime.get(key) : fallback;
    },

    clearRuntime(key) {
      if (key === undefined) {
        runtime.clear();
      } else {
        runtime.delete(key);
      }
    },

    setActiveVision(visionSession) {
      runtime.set("activeVision", visionSession);
    },

    getActiveVision() {
      return runtime.get("activeVision") || null;
    },

    clearActiveVision() {
      runtime.delete("activeVision");
    },
  };

  return store;
}

export const appStore = createStore();
export default appStore;
