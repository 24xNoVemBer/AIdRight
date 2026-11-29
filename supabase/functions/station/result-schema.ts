/**
 * Kiểm tra cấu trúc sâu (strict whitelist) cho thân yêu cầu `POST /station/results`
 * và hợp đồng `SessionResult` (đối chiếu `web/app/js/core/store.js`, `station-api.js`).
 */

export const MAX_SHORT_TEXT_LEN = 256;
export const MAX_TIMESTAMP_LEN = 64;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALID_MODULES = new Set(["cpr", "cam-mau"]);
const VALID_VARIANTS = new Set(["nguoi-lon", "tre-em", "duoi-nuoc", "mac-dinh"]);
const VALID_OUTCOMES = new Set(["pass", "fail", "interrupted"]);
const VALID_STEP_STATUSES = new Set(["ok", "fail", "warn", "unseen", "unscored"]);
const VALID_TIMELINE_SEVERITIES = new Set(["info", "warn", "danger"]);

const ENVELOPE_KEYS = new Set(["sessionId", "studentId", "result", "isTest", "captureMode"]);

const RESULT_KEYS = new Set([
  "id",
  "module",
  "variant",
  "level",
  "skillId",
  "prop",
  "timestamp",
  "durationSec",
  "outcome",
  "interruptionReason",
  "score",
  "steps",
  "metrics",
  "dangerErrors",
  "timeline",
  "fps",
  "comparisonText",
  "unlockedLevel",
  "recommendedSkill",
]);

const STEP_KEYS = new Set(["id", "label", "status", "detail"]);

const METRICS_KEYS = new Set([
  "meanRateBpm",
  "inTargetPct",
  "longestPauseSec",
  "handsOffCount",
  "depth",
  "holdDurationSec",
  "liftCount",
  "offTargetSec",
]);

const DANGER_ERROR_KEYS = new Set([
  "code",
  "label",
  "shortLabel",
  "atSec",
  "resolvedAfterSec",
]);

const TIMELINE_KEYS = new Set(["atSec", "label", "severity", "chipLabel"]);

const FPS_KEYS = new Set(["avg", "min", "throttled"]);

const RECOMMENDED_SKILL_KEYS = new Set(["module", "level", "skillId", "label"]);

const TOP_LEVEL_RESULT_COLUMNS = new Set(["id", "module", "level", "outcome", "timestamp"]);

export interface ValidatedStationResultInput {
  sessionId: string;
  studentId: string;
  resultId: string;
  module: "cpr" | "cam-mau";
  level: 1 | 2 | 3;
  outcome: "pass" | "fail" | "interrupted";
  recordedAt: string;
  liveCapture: boolean;
  resultObj: Record<string, unknown>;
  payload: Record<string, unknown>;
}

export type StationResultValidationOutcome =
  | { ok: true; value: ValidatedStationResultInput }
  | { ok: false; status: number; error: string };

function isPlainObject(val: unknown): val is Record<string, unknown> {
  if (!val || typeof val !== "object" || Array.isArray(val)) {
    return false;
  }
  const proto = Object.getPrototypeOf(val);
  return proto === Object.prototype || proto === null;
}

function hasOnlyAllowedKeys(obj: Record<string, unknown>, allowed: Set<string>): boolean {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) {
      return false;
    }
  }
  return true;
}

function isShortString(val: unknown, { allowEmpty = true, maxLen = MAX_SHORT_TEXT_LEN } = {}): val is string {
  if (typeof val !== "string") {
    return false;
  }
  if (!allowEmpty && val.trim().length === 0) {
    return false;
  }
  return val.length <= maxLen;
}

function isOptionalNullableShortString(
  val: unknown,
  opts: { allowEmpty?: boolean; maxLen?: number } = {}
): boolean {
  if (val === undefined || val === null) {
    return true;
  }
  return isShortString(val, opts);
}

function isFiniteNonNegative(val: unknown): val is number {
  return typeof val === "number" && Number.isFinite(val) && val >= 0;
}

function isNullableNonNegative(val: unknown, { allowUndefined = false, maxVal = Infinity } = {}): boolean {
  if (val === null) {
    return true;
  }
  if (val === undefined) {
    return allowUndefined;
  }
  return isFiniteNonNegative(val) && val <= maxVal;
}

function isValidLevel(val: unknown): val is 1 | 2 | 3 {
  return val === 1 || val === 2 || val === 3;
}

function validateSteps(raw: unknown): boolean {
  if (!Array.isArray(raw)) {
    return false;
  }
  for (const item of raw) {
    if (!isPlainObject(item) || !hasOnlyAllowedKeys(item, STEP_KEYS)) {
      return false;
    }
    if (!isShortString(item.id, { allowEmpty: false })) {
      return false;
    }
    if (!isShortString(item.label, { allowEmpty: true })) {
      return false;
    }
    if (typeof item.status !== "string" || !VALID_STEP_STATUSES.has(item.status)) {
      return false;
    }
    if (!isOptionalNullableShortString(item.detail)) {
      return false;
    }
  }
  return true;
}

function validateMetrics(raw: unknown): boolean {
  if (!isPlainObject(raw) || !hasOnlyAllowedKeys(raw, METRICS_KEYS)) {
    return false;
  }
  if (!isNullableNonNegative(raw.meanRateBpm, { allowUndefined: false })) {
    return false;
  }
  if (!isNullableNonNegative(raw.inTargetPct, { allowUndefined: false, maxVal: 100 })) {
    return false;
  }
  if (!isNullableNonNegative(raw.longestPauseSec, { allowUndefined: false })) {
    return false;
  }
  if (!isFiniteNonNegative(raw.handsOffCount)) {
    return false;
  }
  if (raw.depth !== "chưa đo") {
    return false;
  }
  if (!isNullableNonNegative(raw.holdDurationSec, { allowUndefined: true })) {
    return false;
  }
  if (!isNullableNonNegative(raw.liftCount, { allowUndefined: true })) {
    return false;
  }
  if (!isNullableNonNegative(raw.offTargetSec, { allowUndefined: true })) {
    return false;
  }
  return true;
}

function validateDangerErrors(raw: unknown): boolean {
  if (!Array.isArray(raw)) {
    return false;
  }
  for (const item of raw) {
    if (!isPlainObject(item) || !hasOnlyAllowedKeys(item, DANGER_ERROR_KEYS)) {
      return false;
    }
    if (!isShortString(item.code, { allowEmpty: false })) {
      return false;
    }
    if (!isShortString(item.label, { allowEmpty: true })) {
      return false;
    }
    if (!isOptionalNullableShortString(item.shortLabel)) {
      return false;
    }
    if (!isFiniteNonNegative(item.atSec)) {
      return false;
    }
    if (!isNullableNonNegative(item.resolvedAfterSec, { allowUndefined: true })) {
      return false;
    }
  }
  return true;
}

function validateTimeline(raw: unknown): boolean {
  if (!Array.isArray(raw)) {
    return false;
  }
  for (const item of raw) {
    if (!isPlainObject(item) || !hasOnlyAllowedKeys(item, TIMELINE_KEYS)) {
      return false;
    }
    if (!isFiniteNonNegative(item.atSec)) {
      return false;
    }
    if (!isShortString(item.label, { allowEmpty: true })) {
      return false;
    }
    if (typeof item.severity !== "string" || !VALID_TIMELINE_SEVERITIES.has(item.severity)) {
      return false;
    }
    if (!isOptionalNullableShortString(item.chipLabel)) {
      return false;
    }
  }
  return true;
}

function validateFps(raw: unknown): boolean {
  if (!isPlainObject(raw) || !hasOnlyAllowedKeys(raw, FPS_KEYS)) {
    return false;
  }
  if (!isNullableNonNegative(raw.avg, { allowUndefined: false })) {
    return false;
  }
  if (!isNullableNonNegative(raw.min, { allowUndefined: true })) {
    return false;
  }
  if (raw.throttled !== undefined && typeof raw.throttled !== "boolean") {
    return false;
  }
  return true;
}

function validateRecommendedSkill(raw: unknown): boolean {
  if (raw === undefined || raw === null) {
    return true;
  }
  if (!isPlainObject(raw) || !hasOnlyAllowedKeys(raw, RECOMMENDED_SKILL_KEYS)) {
    return false;
  }
  if (typeof raw.module !== "string" || !VALID_MODULES.has(raw.module)) {
    return false;
  }
  if (!isValidLevel(raw.level)) {
    return false;
  }
  if (!isShortString(raw.skillId, { allowEmpty: false })) {
    return false;
  }
  if (!isShortString(raw.label, { allowEmpty: true })) {
    return false;
  }
  return true;
}

export function validateStationResultRequest(parsed: unknown): StationResultValidationOutcome {
  if (!isPlainObject(parsed)) {
    return { ok: false, status: 400, error: "invalid_json" };
  }

  if (!hasOnlyAllowedKeys(parsed, ENVELOPE_KEYS)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (parsed.isTest !== undefined && typeof parsed.isTest !== "boolean") {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (parsed.captureMode !== undefined && parsed.captureMode !== "live") {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  const rawSessionId = typeof parsed.sessionId === "string" ? parsed.sessionId.trim() : "";
  if (!UUID_RE.test(rawSessionId)) {
    return { ok: false, status: 400, error: "invalid_session_id" };
  }

  const rawStudentId = typeof parsed.studentId === "string" ? parsed.studentId.trim() : "";
  if (!UUID_RE.test(rawStudentId)) {
    return { ok: false, status: 400, error: "invalid_student_id" };
  }

  const rawResult = parsed.result;
  if (!isPlainObject(rawResult)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  const rawResultId = typeof rawResult.id === "string" ? rawResult.id.trim() : "";
  if (!UUID_RE.test(rawResultId)) {
    return { ok: false, status: 400, error: "invalid_result_id" };
  }

  const outcomeVal = typeof rawResult.outcome === "string" ? rawResult.outcome : "";
  if (!VALID_OUTCOMES.has(outcomeVal)) {
    return { ok: false, status: 400, error: "invalid_outcome" };
  }

  if (!hasOnlyAllowedKeys(rawResult, RESULT_KEYS)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  const moduleVal = typeof rawResult.module === "string" ? rawResult.module : "";
  if (!VALID_MODULES.has(moduleVal)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (
    rawResult.variant !== undefined &&
    rawResult.variant !== null &&
    (typeof rawResult.variant !== "string" || !VALID_VARIANTS.has(rawResult.variant))
  ) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (!isValidLevel(rawResult.level)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (!isOptionalNullableShortString(rawResult.skillId)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (!isOptionalNullableShortString(rawResult.prop)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  const rawTs = typeof rawResult.timestamp === "string" ? rawResult.timestamp.trim() : "";
  if (!rawTs || rawTs.length > MAX_TIMESTAMP_LEN || !Number.isFinite(Date.parse(rawTs))) {
    return { ok: false, status: 400, error: "invalid_result" };
  }
  const recordedAt = new Date(rawTs).toISOString();

  if (!isFiniteNonNegative(rawResult.durationSec)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (!isOptionalNullableShortString(rawResult.interruptionReason)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (!isNullableNonNegative(rawResult.score, { allowUndefined: true, maxVal: 100 })) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (!validateSteps(rawResult.steps)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (!validateMetrics(rawResult.metrics)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (!validateDangerErrors(rawResult.dangerErrors)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (!validateTimeline(rawResult.timeline)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (!validateFps(rawResult.fps)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (!isOptionalNullableShortString(rawResult.comparisonText)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (
    rawResult.unlockedLevel !== undefined &&
    rawResult.unlockedLevel !== null &&
    !isValidLevel(rawResult.unlockedLevel)
  ) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  if (!validateRecommendedSkill(rawResult.recommendedSkill)) {
    return { ok: false, status: 400, error: "invalid_result" };
  }

  const payload: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rawResult)) {
    if (TOP_LEVEL_RESULT_COLUMNS.has(k)) {
      continue;
    }
    payload[k] = v;
  }

  return {
    ok: true,
    value: {
      sessionId: rawSessionId.toLowerCase(),
      studentId: rawStudentId.toLowerCase(),
      resultId: rawResultId.toLowerCase(),
      module: moduleVal as "cpr" | "cam-mau",
      level: rawResult.level,
      outcome: outcomeVal as "pass" | "fail" | "interrupted",
      recordedAt,
      liveCapture: parsed.captureMode === "live",
      resultObj: rawResult,
      payload,
    },
  };
}
