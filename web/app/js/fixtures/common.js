/**
 * Dữ liệu mẫu dùng chung cho First AIde (Gói 0b).
 * Toàn bộ con số, nhãn bước và dòng thời gian lấy nguyên văn từ Figma:
 * - Trang chủ · đang học (76:146) & A1 CPR (76:233)
 * - B7 Kết quả · đạt (79:143) & B7 Tóm tắt · đạt (92:992)
 * - B7 Kết quả · chưa đạt (79:199) & B7 Tóm tắt · chưa đạt (92:1012)
 */

import { createInitialState, normalizeSessionResult } from "../core/store.js";

/** @type {import("../core/store.js").UserProfile} */
export const SAMPLE_USER_LAN = Object.freeze({
  displayName: "Lan",
  welcomed: true,
  safetyAccepted: true,
  cameraPermission: "granted",
  onboarded: true,
  lastProp: Object.freeze({
    cpr: "goi",
    "cam-mau": "khan",
  }),
});

/**
 * Tiến độ mẫu: CPR biến thể Đuối nước đã xong Cấp 1 (100%), đang tập Cấp 2 (60%).
 * Người lớn 0%, Trẻ em 0%, Cầm máu 0% (khớp Figma 76:146 & 76:233).
 */
export const SAMPLE_PROGRESS_CPR_CAP2_60 = Object.freeze({
  cpr: {
    activeVariant: "duoi-nuoc",
    variants: {
      "nguoi-lon": {
        levels: {
          1: { pct: 0, state: "current", bestScore: null, skills: {} },
          2: { pct: 0, state: "locked", bestScore: null, skills: {} },
          3: { pct: 0, state: "locked", bestScore: null, skills: {} },
        },
      },
      "tre-em": {
        levels: {
          1: { pct: 0, state: "current", bestScore: null, skills: {} },
          2: { pct: 0, state: "locked", bestScore: null, skills: {} },
          3: { pct: 0, state: "locked", bestScore: null, skills: {} },
        },
      },
      "duoi-nuoc": {
        levels: {
          1: {
            pct: 100,
            state: "done",
            bestScore: null,
            skills: {
              "kiem-tra-phan-ung": { streak: 0, confirmed: true, done: true },
              "goi-115": { streak: 0, confirmed: true, done: true },
              "dat-tay": { streak: 3, confirmed: false, done: true },
              "ep-dung-nhip": { streak: 3, confirmed: false, done: true },
              "ngua-dau-nang-cam": { streak: 0, confirmed: true, done: true },
              "5-hoi-thoi-dau": { streak: 0, confirmed: true, done: true },
              "thoi-2-hoi": { streak: 0, confirmed: true, done: true },
            },
          },
          2: { pct: 60, state: "current", bestScore: null, skills: {} },
          3: { pct: 0, state: "locked", bestScore: null, skills: {} },
        },
      },
    },
  },
  "cam-mau": {
    activeVariant: "mac-dinh",
    variants: {
      "mac-dinh": {
        levels: {
          1: { pct: 0, state: "current", bestScore: null, skills: {} },
          2: { pct: 0, state: "locked", bestScore: null, skills: {} },
          3: { pct: 0, state: "locked", bestScore: null, skills: {} },
        },
      },
    },
  },
});

/**
 * Kết quả phiên ĐẠT mẫu — lấy nguyên văn số liệu từ Figma B7 Kết quả · đạt (79:143)
 * và B7 Tóm tắt · đạt (ngang) (92:992).
 * @type {import("../core/store.js").SessionResult}
 */
export const SAMPLE_RESULT_PASS = Object.freeze(
  normalizeSessionResult({
    id: "sample-b7-cpr-pass",
    module: "cpr",
    variant: "duoi-nuoc",
    level: 2,
    prop: "goi",
    timestamp: "2026-11-18T10:05:00+07:00",
    durationSec: 362,
    outcome: "pass",
    score: null,
    steps: [
      { id: "kiem-tra-phan-ung", label: "Kiểm tra phản ứng", status: "unscored" },
      { id: "goi-115", label: "Gọi 115", status: "unscored" },
      { id: "ngua-dau-nang-cam", label: "Ngửa đầu nâng cằm", status: "unscored" },
      { id: "5-hoi-thoi-dau", label: "5 hơi thổi đầu", status: "unscored" },
      { id: "ep-tim-30-2", label: "Ép tim 30 : 2, 5 chu kỳ", status: "ok" },
    ],
    metrics: {
      meanRateBpm: 112,
      inTargetPct: 86,
      longestPauseSec: 4,
      handsOffCount: 0,
      depth: "chưa đo",
    },
    dangerErrors: [],
    timeline: [
      { atSec: 0, label: "Bắt đầu", severity: "info" },
      { atSec: 362, label: "Kết thúc", severity: "info" },
    ],
    fps: { avg: 15, min: 14, throttled: false },
    comparisonText: "Nhịp đều hơn: 86% so với 71%.",
    unlockedLevel: 3,
    recommendedSkill: null,
  })
);

/**
 * Kết quả phiên CHƯA ĐẠT mẫu — lấy nguyên văn số liệu từ Figma B7 Kết quả · chưa đạt (79:199)
 * và B7 Tóm tắt · chưa đạt (ngang) (92:1012).
 * @type {import("../core/store.js").SessionResult}
 */
export const SAMPLE_RESULT_FAIL = Object.freeze(
  normalizeSessionResult({
    id: "sample-b7-cpr-fail",
    module: "cpr",
    variant: "duoi-nuoc",
    level: 2,
    prop: "goi",
    timestamp: "2026-11-17T16:20:00+07:00",
    durationSec: 302,
    outcome: "fail",
    score: null,
    steps: [
      { id: "kiem-tra-phan-ung", label: "Kiểm tra phản ứng", status: "unscored" },
      { id: "goi-115", label: "Gọi 115", status: "unscored" },
      { id: "ngua-dau-nang-cam", label: "Ngửa đầu nâng cằm", status: "unscored" },
      { id: "5-hoi-thoi-dau", label: "5 hơi thổi đầu", status: "unscored" },
      { id: "ep-tim-30-2", label: "Ép tim 30 : 2, 5 chu kỳ", status: "warn", detail: "Chậm" },
    ],
    metrics: {
      meanRateBpm: 96,
      inTargetPct: 58,
      longestPauseSec: 9,
      handsOffCount: 4,
      depth: "chưa đo",
    },
    dangerErrors: [
      {
        code: "doll_lifted",
        label: "Nhấc nạn nhân lên khỏi sàn",
        shortLabel: "nhấc nạn nhân lên",
        atSec: 48,
        resolvedAfterSec: 3,
      },
    ],
    timeline: [
      { atSec: 0, label: "Bắt đầu", severity: "info" },
      { atSec: 48, label: "Nhấc nạn nhân lên", severity: "danger", chipLabel: "Nguy hiểm" },
      { atSec: 130, label: "Ép chậm 14 giây", severity: "warn", chipLabel: "Chậm" },
      { atSec: 302, label: "Kết thúc", severity: "info" },
    ],
    fps: { avg: 15, min: 13, throttled: false },
    comparisonText: "Nhịp kém đều hơn lần trước: 58% so với 71%.",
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
 * Sinh nhanh bản chụp trạng thái mẫu cho store.hydrate(...) ở các trạng thái Figma.
 * @param {"nguoi-moi" | "dang-hoc" | "day-du"} [preset]
 */
export function createCommonFixtureState(preset = "dang-hoc") {
  const base = createInitialState();
  if (preset === "nguoi-moi") {
    return {
      ...base,
      profile: {
        ...base.profile,
        onboarded: true,
        welcomed: true,
        safetyAccepted: true,
      },
    };
  }
  if (preset === "dang-hoc") {
    return {
      ...base,
      profile: JSON.parse(JSON.stringify(SAMPLE_USER_LAN)),
      progress: JSON.parse(JSON.stringify(SAMPLE_PROGRESS_CPR_CAP2_60)),
      results: [JSON.parse(JSON.stringify(SAMPLE_RESULT_FAIL))],
    };
  }
  return {
    ...base,
    profile: JSON.parse(JSON.stringify(SAMPLE_USER_LAN)),
    progress: JSON.parse(JSON.stringify(SAMPLE_PROGRESS_CPR_CAP2_60)),
    results: [
      JSON.parse(JSON.stringify(SAMPLE_RESULT_PASS)),
      JSON.parse(JSON.stringify(SAMPLE_RESULT_FAIL)),
    ],
  };
}

export default {
  SAMPLE_USER_LAN,
  SAMPLE_PROGRESS_CPR_CAP2_60,
  SAMPLE_RESULT_PASS,
  SAMPLE_RESULT_FAIL,
  createCommonFixtureState,
};
