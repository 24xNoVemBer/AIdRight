// Dữ liệu mẫu riêng cho Gói 5 (Kết quả B7, Tiến độ A2, Cá nhân A3)
// Toàn bộ con số và câu chữ lấy nguyên văn từ Figma 92:992, 92:1012, 79:143, 79:199, 79:274, 79:311, 77:150, 77:335.

import { normalizeSessionResult } from "../core/store.js";
import { SAMPLE_RESULT_PASS, SAMPLE_RESULT_FAIL } from "./common.js";

function toLocalIso(baseDate, dayOffset, hours, minutes) {
  const d = new Date(baseDate.getTime());
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hours, minutes, 0, 0);
  const pad2 = (n) => String(Math.abs(Math.trunc(n))).padStart(2, "0");
  const tzMin = -d.getTimezoneOffset();
  const sign = tzMin >= 0 ? "+" : "-";
  const tzH = pad2(Math.floor(Math.abs(tzMin) / 60));
  const tzM = pad2(Math.abs(tzMin) % 60);
  return (
    `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}` +
    `T${pad2(d.getHours())}:${pad2(d.getMinutes())}:00${sign}${tzH}:${tzM}`
  );
}

/**
 * B7 Kết quả – Cầm máu (Figma 79:274)
 * @type {import("../core/store.js").SessionResult}
 */
export const SAMPLE_RESULT_BLEED_PASS = Object.freeze(
  normalizeSessionResult({
    id: "sample-b7-bleed-pass",
    module: "cam-mau",
    variant: "mac-dinh",
    level: 1,
    skillId: "giu-ep-lien-tuc",
    prop: "khan",
    timestamp: "2026-11-18T09:15:00+07:00",
    durationSec: 60,
    outcome: "pass",
    score: null,
    steps: [
      { id: "dat-khan", label: "Đặt khăn đúng lên vết thương", status: "ok" },
      { id: "ep-long-ban-tay", label: "Ép bằng cả lòng bàn tay", status: "ok" },
      { id: "giu-ep-60s", label: "Giữ ép 60 giây", status: "ok" },
    ],
    metrics: {
      meanRateBpm: null,
      inTargetPct: null,
      longestPauseSec: null,
      handsOffCount: 0,
      depth: "chưa đo",
      holdDurationSec: 60,
      liftCount: 0,
      offTargetSec: 0,
    },
    dangerErrors: [],
    timeline: [
      { atSec: 0, label: "Bắt đầu", severity: "info" },
      { atSec: 60, label: "Kết thúc", severity: "info" },
    ],
    fps: { avg: 15, min: 14, throttled: false },
    comparisonText: null,
    unlockedLevel: null,
    recommendedSkill: null,
  })
);

/**
 * B7 · gián đoạn (Figma 79:311 & dòng 77:178 trên A2)
 * @type {import("../core/store.js").SessionResult}
 */
export const SAMPLE_RESULT_INTERRUPTED = Object.freeze(
  normalizeSessionResult({
    id: "sample-b7-interrupted",
    module: "cpr",
    variant: "duoi-nuoc",
    level: 1,
    skillId: "ep-dung-nhip",
    prop: "goi",
    timestamp: "2026-11-17T14:10:00+07:00",
    durationSec: 120,
    outcome: "interrupted",
    interruptionReason: "Có cuộc gọi đến",
    score: null,
    steps: [],
    metrics: {
      meanRateBpm: null,
      inTargetPct: null,
      longestPauseSec: null,
      handsOffCount: 0,
      depth: "chưa đo",
    },
    dangerErrors: [],
    timeline: [],
    fps: { avg: 15, min: 14, throttled: false },
    comparisonText: null,
    unlockedLevel: null,
    recommendedSkill: null,
  })
);

/**
 * Buổi CPR Cấp 2 chưa đạt do cảnh báo tay rời ngực 4 lần (dòng 77:170 trên A2 & Trang chủ 76:150)
 * @type {import("../core/store.js").SessionResult}
 */
export const SAMPLE_RESULT_A2_CPR_WARN = Object.freeze(
  normalizeSessionResult({
    id: "sample-a2-cpr-warn",
    module: "cpr",
    variant: "duoi-nuoc",
    level: 2,
    prop: "goi",
    timestamp: "2026-11-17T16:20:00+07:00",
    durationSec: 300,
    outcome: "fail",
    score: null,
    steps: [
      { id: "kiem-tra-phan-ung", label: "Kiểm tra phản ứng", status: "unscored" },
      { id: "goi-115", label: "Gọi 115", status: "unscored" },
      { id: "ngua-dau-nang-cam", label: "Ngửa đầu nâng cằm", status: "unscored" },
      { id: "5-hoi-thoi-dau", label: "5 hơi thổi đầu", status: "unscored" },
      { id: "ep-tim-30-2", label: "Ép tim 30 : 2, 5 chu kỳ", status: "warn", detail: "Tay rời ngực" },
    ],
    metrics: {
      meanRateBpm: 108,
      inTargetPct: 71,
      longestPauseSec: 6,
      handsOffCount: 4,
      depth: "chưa đo",
    },
    dangerErrors: [],
    timeline: [
      { atSec: 0, label: "Bắt đầu", severity: "info" },
      { atSec: 94, label: "Tay rời ngực 4 lần", severity: "warn", chipLabel: "Cảnh báo" },
      { atSec: 300, label: "Kết thúc", severity: "info" },
    ],
    fps: { avg: 15, min: 14, throttled: false },
    comparisonText: null,
    unlockedLevel: null,
    recommendedSkill: {
      module: "cpr",
      level: 1,
      skillId: "ep-dung-nhip",
      label: "Ép đúng nhịp (cấp 1), khoảng 2 phút.",
    },
  })
);

/**
 * Buổi Cầm máu Cấp 1 có 1 lỗi nguy hiểm nhấc tay sớm (dòng 77:185 trên A2)
 * @type {import("../core/store.js").SessionResult}
 */
export const SAMPLE_RESULT_A2_BLEED_DANGER = Object.freeze(
  normalizeSessionResult({
    id: "sample-a2-bleed-danger",
    module: "cam-mau",
    variant: "mac-dinh",
    level: 1,
    skillId: null,
    prop: "khan",
    timestamp: "2026-11-17T09:30:00+07:00",
    durationSec: 60,
    outcome: "fail",
    score: null,
    steps: [
      { id: "dat-khan", label: "Đặt khăn đúng lên vết thương", status: "ok" },
      { id: "ep-long-ban-tay", label: "Ép bằng cả lòng bàn tay", status: "ok" },
      { id: "giu-ep-60s", label: "Giữ ép 60 giây", status: "fail", detail: "Nhấc tay sớm" },
    ],
    metrics: {
      meanRateBpm: null,
      inTargetPct: null,
      longestPauseSec: null,
      handsOffCount: 0,
      depth: "chưa đo",
      holdDurationSec: 38,
      liftCount: 1,
      offTargetSec: 0,
    },
    dangerErrors: [
      {
        code: "hand_lifted_early",
        label: "Nhấc tay khỏi khăn trước khi hết giờ",
        shortLabel: "nhấc tay sớm",
        atSec: 38,
        resolvedAfterSec: 2,
      },
    ],
    timeline: [
      { atSec: 0, label: "Bắt đầu", severity: "info" },
      { atSec: 38, label: "Nhấc tay sớm", severity: "danger", chipLabel: "Nguy hiểm" },
      { atSec: 60, label: "Kết thúc", severity: "info" },
    ],
    fps: { avg: 15, min: 14, throttled: false },
    comparisonText: null,
    unlockedLevel: null,
    recommendedSkill: {
      module: "cam-mau",
      level: 1,
      skillId: "dat-khan",
      label: "Đặt khăn đúng lên vết thương (cấp 1), khoảng 1 phút.",
    },
  })
);

export const SAMPLE_RESULT_UNSCORED = Object.freeze(
  normalizeSessionResult({
    ...SAMPLE_RESULT_FAIL,
    id: "sample-b7-unscored",
    steps: SAMPLE_RESULT_FAIL.steps.map((step) => ({ ...step, status: "unscored", detail: undefined })),
    metrics: {},
    dangerErrors: [],
    timeline: [],
    comparisonText: null,
    recommendedSkill: null,
  })
);

export const SAMPLE_RESULT_MISSING_METRICS = Object.freeze(
  normalizeSessionResult({
    ...SAMPLE_RESULT_PASS,
    id: "sample-b7-missing-metrics",
    metrics: {},
    comparisonText: null,
    unlockedLevel: null,
  })
);

/**
 * Sinh 4 bản ghi lịch sử khớp nguyên văn Figma A2 Tiến độ (77:150) với mốc Hôm nay / Hôm qua.
 * @param {Date} [referenceDate]
 * @returns {import("../core/store.js").SessionResult[]}
 */
export function createA2FixtureResults(referenceDate = new Date()) {
  return [
    normalizeSessionResult({
      ...SAMPLE_RESULT_PASS,
      timestamp: toLocalIso(referenceDate, 0, 10, 5),
    }),
    normalizeSessionResult({
      ...SAMPLE_RESULT_A2_CPR_WARN,
      timestamp: toLocalIso(referenceDate, -1, 16, 20),
    }),
    normalizeSessionResult({
      ...SAMPLE_RESULT_INTERRUPTED,
      timestamp: toLocalIso(referenceDate, -1, 14, 10),
    }),
    normalizeSessionResult({
      ...SAMPLE_RESULT_A2_BLEED_DANGER,
      timestamp: toLocalIso(referenceDate, -1, 9, 30),
    }),
  ];
}

/** Cài đặt mẫu khớp nguyên văn Figma A3.1 Cài đặt phiên tập (77:335). */
export const SAMPLE_SETTINGS_FIGMA = Object.freeze({
  voiceVolume: 70,
  metronomeEnabled: true,
  skeletonEnabled: false,
  dominantHand: "right",
  modelCached: true,
});

const FIXTURE_BY_B7_STATE = Object.freeze({
  dat: SAMPLE_RESULT_PASS,
  "chua-dat": SAMPLE_RESULT_FAIL,
  "cam-mau": SAMPLE_RESULT_BLEED_PASS,
  "gian-doan": SAMPLE_RESULT_INTERRUPTED,
  "chua-cham": SAMPLE_RESULT_UNSCORED,
  "thieu-chi-so": SAMPLE_RESULT_MISSING_METRICS,
});

const ALL_FIXTURE_RESULTS = Object.freeze([
  SAMPLE_RESULT_PASS,
  SAMPLE_RESULT_FAIL,
  SAMPLE_RESULT_BLEED_PASS,
  SAMPLE_RESULT_INTERRUPTED,
  SAMPLE_RESULT_A2_CPR_WARN,
  SAMPLE_RESULT_A2_BLEED_DANGER,
  SAMPLE_RESULT_UNSCORED,
  SAMPLE_RESULT_MISSING_METRICS,
]);

export function getB7FixtureByState(state) {
  return FIXTURE_BY_B7_STATE[state] || SAMPLE_RESULT_PASS;
}

export function findGoi5FixtureResultById(id) {
  if (!id) {
    return null;
  }
  return ALL_FIXTURE_RESULTS.find((r) => r.id === id) || null;
}

export const goi5Fixtures = Object.freeze({
  b7TomTat: Object.freeze({
    dat: SAMPLE_RESULT_PASS,
    "chua-dat": SAMPLE_RESULT_FAIL,
  }),
  b7KetQua: FIXTURE_BY_B7_STATE,
  a2History: createA2FixtureResults,
  a3Settings: SAMPLE_SETTINGS_FIGMA,
  findResultById: findGoi5FixtureResultById,
});

export default goi5Fixtures;
