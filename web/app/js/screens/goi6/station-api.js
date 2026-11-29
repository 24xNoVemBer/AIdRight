/**
 * Lớp giao tiếp dữ liệu Chế độ Trạm (Gói 6).
 * - Chế độ mặc định (`fixtures`): toàn bộ dữ liệu đọc từ `fixtures/goi6.js`, không gọi mạng.
 * - Chế độ máy chủ (`getApiMode() === "live"`): rẽ sang `station-remote.js` gọi Supabase Edge Function `station`,
 *   lưu bền hàng đợi kết quả qua `web/app/js/core/storage.js`.
 *
 * Cờ cấu hình chờ cố vấn y tế quyết định (mục 7.1 Spec & Việc 12):
 * - `STATION_TEST_DANGER_MODE`: `"dung"` (dừng và sửa như khi tập, Figma 82:328)
 *   hoặc `"chi-ghi"` (chỉ ghi lại lỗi nguy hiểm, cho chạy tiếp, Figma 82:336).
 *   Mặc định: `"dung"`.
 */

import {
  DEFAULT_INSTRUCTOR_PIN,
  GOI6_COPY,
  STATION_BEEPS,
  STATION_CLASSES,
  STATION_QR_CODES,
} from "../../fixtures/goi6.js";
import { getApiMode } from "../../../../shared/api-config.js";
import { createStationRemote, ensureResultUuid } from "./station-remote.js";

/** @type {"dung" | "chi-ghi"} */
export let STATION_TEST_DANGER_MODE = "dung";

/**
 * Đọc chế độ xử lý lỗi nguy hiểm khi làm bài kiểm tra tại trạm.
 * Ưu tiên tham số truyền vào -> cờ runtime trên store -> hằng `STATION_TEST_DANGER_MODE`.
 * @param {object | null} [store]
 * @param {string | null} [overrideMode]
 * @returns {"dung" | "chi-ghi"}
 */
export function getStationTestDangerMode(store = null, overrideMode = null) {
  if (overrideMode === "dung" || overrideMode === "chi-ghi") {
    return overrideMode;
  }
  const runtimeMode = store?.getRuntime?.("stationTestDangerMode", null);
  if (runtimeMode === "dung" || runtimeMode === "chi-ghi") {
    return runtimeMode;
  }
  return STATION_TEST_DANGER_MODE;
}

/**
 * Đổi cờ cấu hình xử lý lỗi nguy hiểm trong bài kiểm tra tại trạm (phục vụ kiểm thử & cấu hình thí điểm).
 * @param {"dung" | "chi-ghi"} mode
 * @param {object | null} [store]
 * @returns {"dung" | "chi-ghi"}
 */
export function setStationTestDangerMode(mode, store = null) {
  if (mode !== "dung" && mode !== "chi-ghi") {
    throw new Error('STATION_TEST_DANGER_MODE chỉ nhận "dung" hoặc "chi-ghi".');
  }
  STATION_TEST_DANGER_MODE = mode;
  if (store && typeof store.setRuntime === "function") {
    store.setRuntime("stationTestDangerMode", mode);
  }
  return STATION_TEST_DANGER_MODE;
}

const RUNTIME_STATION_SESSION = "stationSession";
const RUNTIME_PENDING_BY_CLASS = "stationPendingByClass";
const RUNTIME_SYNCED_BY_CLASS = "stationSyncedByClass";
const RUNTIME_NETWORK_OVERRIDE = "stationOnlineOverride";

const PROBE_STATION_ORDER = [2, 1, 3, 4, 5, 6];
const HEARTBEAT_INTERVAL_MS = 15_000;

let turnSeq = 0;
let tempSeq = 0;

let customStationRemote = null;
let defaultStationRemote = null;
let pendingLiveQr = null;
let heartbeatTimer = null;
const liveClassInfoByKey = new Map();

function isLiveApiMode() {
  return getApiMode() === "live";
}

/**
 * Tiêm client `station-remote` tuỳ chỉnh (dùng cho kiểm thử hoặc cấu hình runtime).
 * Truyền `null` để khôi phục mặc định và xoá trạng thái thăm dò tạm.
 */
export function setStationRemote(remoteInstance) {
  stopHeartbeatLoop();
  pendingLiveQr = null;
  liveClassInfoByKey.clear();
  customStationRemote = remoteInstance || null;
}

export function getStationRemote() {
  if (customStationRemote) {
    return customStationRemote;
  }
  if (!defaultStationRemote) {
    defaultStationRemote = createStationRemote();
  }
  return defaultStationRemote;
}

function stopHeartbeatLoop() {
  if (heartbeatTimer !== null) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
}

function startHeartbeatLoop(store) {
  stopHeartbeatLoop();
  if (!isLiveApiMode()) {
    return;
  }
  heartbeatTimer = setInterval(async () => {
    try {
      const session = store?.getRuntime?.(RUNTIME_STATION_SESSION, null);
      if (!session || !session.active || !isLiveApiMode()) {
        stopHeartbeatLoop();
        return;
      }
      const remote = getStationRemote();
      if (!remote.getToken?.()) {
        return;
      }
      const pendingCount = await remote.getPendingCount({
        sessionId: session.sessionId || session.classInfo?.sessionId || null,
        classId: session.classKey,
      });
      await remote.heartbeat({
        currentStudentId: session.turnInProgress ? session.activeLearner?.id || null : null,
        pendingCount,
      });
    } catch {
      // Bỏ qua lỗi mạng nền
    }
  }, HEARTBEAT_INTERVAL_MS);
  if (heartbeatTimer && typeof heartbeatTimer.unref === "function") {
    heartbeatTimer.unref();
  }
}

function clone(val) {
  return JSON.parse(JSON.stringify(val));
}

function mapSessionKindTitle(kind) {
  switch (kind) {
    case "kiem-tra-truoc":
      return "Kiểm tra trước";
    case "kiem-tra-sau":
      return "Kiểm tra sau";
    case "kiem-tra-sau-2-tuan":
      return "Kiểm tra sau 2 tuần";
    case "tap":
    default:
      return "Buổi Tập";
  }
}

function mapAssignedPropCode(propLabel) {
  const raw = String(propLabel || "").trim().toLowerCase();
  if (!raw || raw.includes("búp bê") || raw === "bup-be") {
    return "bup-be";
  }
  if (raw.includes("gối") || raw === "goi") {
    return "goi";
  }
  if (raw.includes("thú bông") || raw === "thu-bong") {
    return "thu-bong";
  }
  if (raw.includes("khăn") || raw === "khan") {
    return "khan";
  }
  if (raw.includes("áo") || raw === "ao") {
    return "ao";
  }
  return String(propLabel).trim();
}

function buildLiveClassInfo(openData, defaultStationNumber = 2) {
  const cls = openData?.class || {};
  const ses = openData?.session || {};
  const assign = openData?.assignment || {};

  const classId = String(cls.id || "live-class");
  const classCode = String(cls.name || "Lớp học");
  const sessionKind = String(ses.kind || "tap");
  const sessionTitle = mapSessionKindTitle(sessionKind);
  const isAssessment = sessionKind !== "tap";
  const pilot = cls.kind !== "thuong";
  const under18 = Boolean(cls.under18);
  const moduleId = assign.module === "cam-mau" ? "cam-mau" : "cpr";
  const levelNum = Number(assign.level) === 3 ? 3 : Number(assign.level) === 1 ? 1 : 2;
  const moduleShort = moduleId === "cam-mau" ? "Cầm máu" : "CPR";

  const assignmentText =
    isAssessment && pilot
      ? `Bài: ${sessionTitle} (lớp thí điểm)`
      : `Bài: ${moduleShort} cấp ${levelNum}`;

  return {
    classKey: classId,
    classId,
    sessionId: String(ses.id || ""),
    classCode,
    setupHeaderTitle: `Lớp ${classCode} · ${sessionTitle}`,
    sessionKind,
    sessionTitle,
    isAssessment,
    pilot,
    under18,
    stationCount: Number(cls.stationCount) >= 1 && Number(cls.stationCount) <= 6 ? Number(cls.stationCount) : 6,
    defaultStationNumber,
    assignmentText,
    turnPromptTitle: isAssessment ? "Ai làm bài lượt này?" : "Ai tập lượt này?",
    consentNotice: pilot
      ? "Người chưa có phiếu đồng ý vẫn làm bài được, nhưng kết quả không được ghi vào dữ liệu nghiên cứu."
      : "",
    privacyNotice: under18 ? "Lớp này chỉ hiện mã số, không hiện tên." : "",
    module: moduleId,
    variant: moduleId === "cam-mau" ? "mac-dinh" : "duoi-nuoc",
    level: levelNum,
    skillId: null,
    prop: mapAssignedPropCode(assign.prop),
  };
}

function mapRemoteStudentToLearner(student, classInfo) {
  const under18 = Boolean(classInfo?.under18);
  const pilot = Boolean(classInfo?.pilot);
  const consent = Boolean(student.consent);
  const done = Boolean(student.done);
  const busyAt = student.busyAtStation ?? null;

  let tileState = "default";
  let statusText = "Chưa tập";

  if (busyAt !== null && busyAt !== undefined) {
    tileState = "busy";
    statusText = `Đang tập ở trạm ${busyAt}`;
  } else if (done) {
    tileState = "done";
    statusText = "Đã xong";
  } else if (pilot && !consent) {
    tileState = "consent-missing";
    statusText = "Chưa có phiếu đồng ý";
  } else if (pilot && consent) {
    tileState = "default";
    statusText = "Đã có phiếu đồng ý";
  }

  return sanitizeLearnerForDisplay(
    {
      id: student.id,
      code: student.code,
      ...(under18 ? {} : { displayLabel: student.displayName || student.code }),
      tileState,
      statusText,
      consent,
      isTemp: Boolean(student.isTemp),
    },
    { under18 }
  );
}

/**
 * Chuẩn hoá một bản ghi học viên từ fixture hoặc máy chủ.
 * Với lớp dưới 18 tuổi (`under18 === true`), xoá triệt để mọi trường tên nếu có,
 * chỉ giữ mã số học sinh (`HS-01`...).
 */
export function sanitizeLearnerForDisplay(rawLearner, { under18 = false } = {}) {
  if (!rawLearner || typeof rawLearner !== "object") {
    return null;
  }
  if (under18) {
    const safeCode = String(rawLearner.code || rawLearner.id || "").trim().toUpperCase();
    return {
      id: String(rawLearner.id || safeCode.toLowerCase()),
      code: safeCode,
      label: safeCode,
      tileState: rawLearner.tileState || "default",
      statusText: String(rawLearner.statusText || "Chưa tập"),
      consent: rawLearner.consent !== false,
      isTemp: Boolean(rawLearner.isTemp),
      under18: true,
    };
  }

  const label = String(rawLearner.displayLabel || rawLearner.label || rawLearner.code || "").trim();
  return {
    id: String(rawLearner.id || label),
    label,
    tileState: rawLearner.tileState || "default",
    statusText: String(rawLearner.statusText || "Chưa tập"),
    consent: rawLearner.consent !== false,
    isTemp: Boolean(rawLearner.isTemp),
    under18: false,
  };
}

function getPendingMap(store) {
  if (!store || typeof store.getRuntime !== "function") {
    return {};
  }
  return store.getRuntime(RUNTIME_PENDING_BY_CLASS, null) || {};
}

function setPendingMap(store, nextMap) {
  if (store && typeof store.setRuntime === "function") {
    store.setRuntime(RUNTIME_PENDING_BY_CLASS, clone(nextMap));
  }
}

function getSyncedMap(store) {
  if (!store || typeof store.getRuntime !== "function") {
    return {};
  }
  return store.getRuntime(RUNTIME_SYNCED_BY_CLASS, null) || {};
}

function setSyncedMap(store, nextMap) {
  if (store && typeof store.setRuntime === "function") {
    store.setRuntime(RUNTIME_SYNCED_BY_CLASS, clone(nextMap));
  }
}

/**
 * Kiểm tra trạng thái mạng hiện tại của trạm (hỗ trợ ghi đè trong kiểm thử).
 */
export function isStationOnline(store = null) {
  const override = store?.getRuntime?.(RUNTIME_NETWORK_OVERRIDE, null);
  if (typeof override === "boolean") {
    return override;
  }
  if (typeof globalThis.navigator !== "undefined" && typeof globalThis.navigator.onLine === "boolean") {
    return globalThis.navigator.onLine;
  }
  return true;
}

/**
 * Ghi đè trạng thái có mạng / mất mạng cho trạm (phục vụ kiểm thử không cần mạng thật).
 */
export function setStationOnlineOverride(store, online) {
  if (!store || typeof store.setRuntime !== "function") {
    return;
  }
  if (online === null || online === undefined) {
    store.clearRuntime?.(RUNTIME_NETWORK_OVERRIDE);
  } else {
    store.setRuntime(RUNTIME_NETWORK_OVERRIDE, Boolean(online));
  }
}

/**
 * Tra cứu cấu hình tiếng bíp theo số trạm (1..6).
 */
export function getStationBeepConfig(stationNumber = 2) {
  const num = Math.max(1, Math.min(6, Math.round(Number(stationNumber) || 2)));
  return STATION_BEEPS[num] || STATION_BEEPS[2];
}

function extractQrToken(rawInput, { preserveCase = false } = {}) {
  const trimmed = String(rawInput || "").trim();
  if (!trimmed) {
    return "";
  }
  const normalize = (val) =>
    preserveCase ? String(val || "").trim() : String(val || "").trim().toUpperCase();
  try {
    if (trimmed.startsWith("{")) {
      const parsed = JSON.parse(trimmed);
      return normalize(parsed.qrToken || parsed.code || parsed.qr || "");
    }
    if (
      trimmed.includes("://") ||
      trimmed.includes("?qr=") ||
      trimmed.includes("?code=") ||
      trimmed.includes("?qrToken=")
    ) {
      const qIdx = trimmed.indexOf("?");
      if (qIdx >= 0) {
        const usp = new URLSearchParams(trimmed.slice(qIdx + 1));
        const fromParam = usp.get("qrToken") || usp.get("qr") || usp.get("code");
        if (fromParam) {
          return normalize(fromParam);
        }
      }
    }
  } catch {
    // Coi là mã thuần
  }
  return normalize(trimmed);
}

/**
 * Kiểm tra mã QR hoặc mã lớp do giảng viên quét / nhập tại C1.
 * @param {string} rawInput
 */
export async function verifyStationQr(rawInput) {
  if (isLiveApiMode()) {
    // Ở chế độ live, mã QR là base64url phân biệt hoa-thường — tuyệt đối không .toUpperCase()
    const qrToken = extractQrToken(rawInput, { preserveCase: true });
    if (!qrToken) {
      return {
        ok: false,
        reason: "empty",
        message: GOI6_COPY.c1.qrInvalidError,
      };
    }

    const remote = getStationRemote();
    if (pendingLiveQr && pendingLiveQr.probedStationNumber !== null) {
      await remote.close().catch(() => {});
      pendingLiveQr = null;
    }

    let lastConflict = false;
    for (const candidateNumber of PROBE_STATION_ORDER) {
      const res = await remote.open({ qrToken, stationNumber: candidateNumber });
      if (res.ok) {
        const classInfo = buildLiveClassInfo(res, candidateNumber);
        liveClassInfoByKey.set(classInfo.classKey, classInfo);
        pendingLiveQr = {
          qrToken,
          classKey: classInfo.classKey,
          probedStationNumber: candidateNumber,
          openedData: res,
          classInfo,
        };
        return {
          ok: true,
          code: classInfo.classCode,
          classKey: classInfo.classKey,
          classInfo: clone(classInfo),
        };
      }

      if (res.status === 410 || res.error === "qr_expired") {
        return {
          ok: false,
          reason: "expired",
          chipLabel: GOI6_COPY.c1.expiredChip,
          message: GOI6_COPY.c1.expiredMessage,
        };
      }

      if (res.status === 409 || res.error === "station_taken") {
        lastConflict = true;
        continue;
      }

      if (res.status === 404 || res.error === "qr_invalid") {
        return {
          ok: false,
          reason: "invalid",
          message: GOI6_COPY.c1.qrInvalidError,
        };
      }

      return {
        ok: false,
        reason: res.isNetworkError ? "network" : "invalid",
        message: GOI6_COPY.c1.qrInvalidError,
      };
    }

    if (lastConflict) {
      return {
        ok: false,
        reason: "station_taken",
        message: GOI6_COPY.c1.qrInvalidError,
      };
    }

    return {
      ok: false,
      reason: "invalid",
      message: GOI6_COPY.c1.qrInvalidError,
    };
  }

  const token = extractQrToken(rawInput, { preserveCase: false });
  if (!token) {
    return {
      ok: false,
      reason: "empty",
      message: GOI6_COPY.c1.qrInvalidError,
    };
  }

  const record = STATION_QR_CODES[token] || null;
  if (!record) {
    if (token.includes("EXPIRED") || token.includes("HETHAN") || token.includes("HET-HAN")) {
      return {
        ok: false,
        reason: "expired",
        chipLabel: GOI6_COPY.c1.expiredChip,
        message: GOI6_COPY.c1.expiredMessage,
      };
    }
    return {
      ok: false,
      reason: "invalid",
      message: GOI6_COPY.c1.qrInvalidError,
    };
  }

  if (record.expired) {
    return {
      ok: false,
      reason: "expired",
      chipLabel: GOI6_COPY.c1.expiredChip,
      message: GOI6_COPY.c1.expiredMessage,
    };
  }

  const classDef = STATION_CLASSES[record.classKey];
  return {
    ok: true,
    code: record.code,
    classKey: record.classKey,
    classInfo: buildPublicClassInfo(classDef),
  };
}

function buildPublicClassInfo(classDef) {
  const safeClass = classDef || STATION_CLASSES["ctd-07-tap"];
  return {
    classKey: safeClass.classKey,
    classCode: safeClass.classCode,
    setupHeaderTitle: safeClass.setupHeaderTitle,
    sessionKind: safeClass.sessionKind,
    sessionTitle: safeClass.sessionTitle,
    isAssessment: Boolean(safeClass.isAssessment),
    pilot: Boolean(safeClass.pilot),
    under18: Boolean(safeClass.under18),
    stationCount: safeClass.stationCount || 6,
    defaultStationNumber: safeClass.defaultStationNumber || 2,
    assignmentText: safeClass.assignmentText,
    turnPromptTitle: safeClass.turnPromptTitle,
    consentNotice: safeClass.consentNotice || "",
    privacyNotice: safeClass.privacyNotice || "",
    module: safeClass.module,
    variant: safeClass.variant,
    level: safeClass.level,
    skillId: safeClass.skillId,
    prop: safeClass.prop,
  };
}

/**
 * Mở phiên trạm sau khi chọn số trạm và đặt mã PIN 4 chữ số ở C1.
 */
export async function openStationSession(
  store,
  { classKey = "ctd-07-tap", stationNumber = 2, pin = "", qrToken = "" } = {}
) {
  const cleanPin = String(pin || "").trim();
  if (!/^\d{4}$/.test(cleanPin)) {
    return {
      ok: false,
      error: GOI6_COPY.c1.pinInvalidError,
    };
  }

  const beep = getStationBeepConfig(stationNumber);

  if (isLiveApiMode()) {
    const remote = getStationRemote();
    const desiredStationNumber = beep.stationNumber;
    let openedData = null;
    let classInfo = null;

    if (pendingLiveQr && (!classKey || pendingLiveQr.classKey === classKey)) {
      if (pendingLiveQr.probedStationNumber === desiredStationNumber && pendingLiveQr.openedData) {
        openedData = pendingLiveQr.openedData;
        classInfo = pendingLiveQr.classInfo;
      } else {
        if (pendingLiveQr.probedStationNumber !== null) {
          await remote.close().catch(() => {});
          pendingLiveQr.probedStationNumber = null;
        }
        const reopenRes = await remote.open({
          qrToken: pendingLiveQr.qrToken,
          stationNumber: desiredStationNumber,
        });
        if (!reopenRes.ok) {
          if (reopenRes.status === 410 || reopenRes.error === "qr_expired") {
            pendingLiveQr = null;
            return {
              ok: false,
              reason: "expired",
              error: GOI6_COPY.c1.expiredMessage,
            };
          }
          if (reopenRes.status === 409 || reopenRes.error === "station_taken") {
            return {
              ok: false,
              reason: "station_taken",
              error: GOI6_COPY.c1.qrInvalidError,
            };
          }
          return {
            ok: false,
            reason: reopenRes.error || "open_failed",
            error: GOI6_COPY.c1.qrInvalidError,
          };
        }
        openedData = reopenRes;
        classInfo = buildLiveClassInfo(reopenRes, desiredStationNumber);
      }
      pendingLiveQr = null;
    } else if (qrToken) {
      const cleanQr = extractQrToken(qrToken, { preserveCase: true });
      const openRes = await remote.open({
        qrToken: cleanQr,
        stationNumber: desiredStationNumber,
      });
      if (!openRes.ok) {
        return {
          ok: false,
          reason: openRes.status === 410 ? "expired" : openRes.error || "open_failed",
          error:
            openRes.status === 410 ? GOI6_COPY.c1.expiredMessage : GOI6_COPY.c1.qrInvalidError,
        };
      }
      openedData = openRes;
      classInfo = buildLiveClassInfo(openRes, desiredStationNumber);
    } else {
      const existingCtx = remote.getSessionContext?.();
      if (existingCtx?.class) {
        openedData = existingCtx;
        classInfo = buildLiveClassInfo(existingCtx, desiredStationNumber);
      } else {
        return {
          ok: false,
          reason: "qr_required",
          error: GOI6_COPY.c1.qrInvalidError,
        };
      }
    }

    liveClassInfoByKey.set(classInfo.classKey, classInfo);

    const session = {
      active: true,
      live: true,
      classKey: classInfo.classKey,
      stationId: openedData?.stationId || null,
      sessionId: classInfo.sessionId || null,
      stationNumber: beep.stationNumber,
      beep,
      pin: cleanPin,
      pinVerifiedForExit: false,
      aligned: false,
      activeLearner: null,
      tempLearners: [],
      completedLearnerIds: [],
      lastTurnRecord: null,
      cachedLearners: [],
      classInfo: clone(classInfo),
    };

    if (store && typeof store.setRuntime === "function") {
      store.setRuntime(RUNTIME_STATION_SESSION, clone(session));
    }

    // Nếu mở lại trạm của cùng buổi khi đang có mạng, tự đồng bộ các kết quả còn nằm chờ trên máy
    if (isStationOnline(store)) {
      await remote
        .flushQueue({
          sessionId: classInfo.sessionId || null,
          classId: classInfo.classKey,
        })
        .catch(() => {});
    }

    const pendingCount = await remote.getPendingCount({
      sessionId: classInfo.sessionId || null,
      classId: classInfo.classKey,
    });
    await remote.heartbeat({ currentStudentId: null, pendingCount }).catch(() => {});
    startHeartbeatLoop(store);

    return {
      ok: true,
      session: clone(session),
      classInfo: clone(classInfo),
    };
  }

  const classDef = STATION_CLASSES[classKey] || STATION_CLASSES["ctd-07-tap"];

  // Nếu mở lại trạm của cùng lớp khi đang có mạng, tự đồng bộ các kết quả còn nằm chờ trên máy
  if (store && isStationOnline(store)) {
    await retrySyncPendingResults(store, { classKey: classDef.classKey, online: true });
  }

  const session = {
    active: true,
    classKey: classDef.classKey,
    stationNumber: beep.stationNumber,
    beep,
    pin: cleanPin,
    pinVerifiedForExit: false,
    aligned: false,
    activeLearner: null,
    tempLearners: [],
    completedLearnerIds: [],
    lastTurnRecord: null,
  };

  if (store && typeof store.setRuntime === "function") {
    store.setRuntime(RUNTIME_STATION_SESSION, clone(session));
  }

  return {
    ok: true,
    session: clone(session),
    classInfo: buildPublicClassInfo(classDef),
  };
}

/**
 * Đọc trạng thái phiên trạm hiện tại (nếu chưa khởi tạo qua C1 thì tạo ngữ cảnh mặc định từ fixture).
 */
export async function getStationSession(store, { fallbackClassKey = "ctd-07-tap" } = {}) {
  const existing = store?.getRuntime?.(RUNTIME_STATION_SESSION, null);
  if (existing && existing.active) {
    if (existing.classInfo) {
      return {
        session: clone(existing),
        classInfo: clone(existing.classInfo),
      };
    }
    if (liveClassInfoByKey.has(existing.classKey)) {
      return {
        session: clone(existing),
        classInfo: clone(liveClassInfoByKey.get(existing.classKey)),
      };
    }
    const classDef =
      STATION_CLASSES[existing.classKey] ||
      STATION_CLASSES[fallbackClassKey] ||
      STATION_CLASSES["ctd-07-tap"];
    return {
      session: clone(existing),
      classInfo: buildPublicClassInfo(classDef),
    };
  }

  if (isLiveApiMode() && liveClassInfoByKey.has(fallbackClassKey)) {
    const liveInfo = liveClassInfoByKey.get(fallbackClassKey);
    const beep = getStationBeepConfig(liveInfo.defaultStationNumber || 2);
    return {
      session: {
        active: false,
        live: true,
        classKey: liveInfo.classKey,
        stationNumber: beep.stationNumber,
        beep,
        pin: DEFAULT_INSTRUCTOR_PIN,
        pinVerifiedForExit: false,
        aligned: false,
        activeLearner: null,
        tempLearners: [],
        completedLearnerIds: [],
        lastTurnRecord: null,
        classInfo: clone(liveInfo),
      },
      classInfo: clone(liveInfo),
    };
  }

  const classDef = STATION_CLASSES[fallbackClassKey] || STATION_CLASSES["ctd-07-tap"];
  const beep = getStationBeepConfig(classDef.defaultStationNumber || 2);
  return {
    session: {
      active: false,
      classKey: classDef.classKey,
      stationNumber: beep.stationNumber,
      beep,
      pin: DEFAULT_INSTRUCTOR_PIN,
      pinVerifiedForExit: false,
      aligned: false,
      activeLearner: null,
      tempLearners: [],
      completedLearnerIds: [],
      lastTurnRecord: null,
    },
    classInfo: buildPublicClassInfo(classDef),
  };
}

async function updateStationSession(store, mutator, fallbackClassKey = "ctd-07-tap") {
  const { session } = await getStationSession(store, { fallbackClassKey });
  const next = mutator({ ...session, active: true }) || session;
  if (store && typeof store.setRuntime === "function") {
    store.setRuntime(RUNTIME_STATION_SESSION, clone(next));
  }
  return clone(next);
}

/**
 * Đánh dấu trạm đã hoàn tất bước căn chỉnh ban đầu ở C2.
 */
export async function markStationAligned(store) {
  return updateStationSession(store, (s) => ({
    ...s,
    aligned: true,
  }));
}

/**
 * Lấy danh sách học viên của lớp cho màn C3 / C5 "Không phải tôi".
 * Tuyệt đối không lộ tên thật khi `classInfo.under18 === true`.
 */
export async function getClassRoster(store, { classKey = null } = {}) {
  const { session, classInfo } = await getStationSession(store, {
    fallbackClassKey: classKey || "ctd-07-tap",
  });

  if (isLiveApiMode() && (session.live || getStationRemote().getToken?.())) {
    const remote = getStationRemote();
    const effectiveInfo = clone(session.classInfo || classInfo);
    let online = isStationOnline(store);
    let learners = Array.isArray(session.cachedLearners) ? clone(session.cachedLearners) : [];

    if (online) {
      const res = await remote.roster();
      if (res.ok) {
        learners = res.students.map((student) => mapRemoteStudentToLearner(student, effectiveInfo));
        if (store) {
          await updateStationSession(store, (s) => ({
            ...s,
            cachedLearners: clone(learners),
          }));
        }
      } else if (res.isNetworkError) {
        online = false;
      }
    }

    const pendingCount = await remote.getPendingCount({
      sessionId: session.sessionId || effectiveInfo.sessionId || null,
      classId: effectiveInfo.classKey,
    });

    return {
      classInfo: effectiveInfo,
      stationNumber: session.stationNumber || 2,
      beep: session.beep || getStationBeepConfig(2),
      learners,
      online,
      pendingCount,
    };
  }

  const effectiveKey = classKey || session.classKey || "ctd-07-tap";
  const classDef = STATION_CLASSES[effectiveKey] || STATION_CLASSES["ctd-07-tap"];
  const effectiveInfo = buildPublicClassInfo(classDef);

  const completedSet = new Set(session.completedLearnerIds || []);
  const baseLearners = classDef.learners.map((item) => {
    const sanitized = sanitizeLearnerForDisplay(item, { under18: effectiveInfo.under18 });
    if (completedSet.has(sanitized.id) && sanitized.tileState !== "busy") {
      return {
        ...sanitized,
        tileState: "done",
        statusText: "Đã xong",
      };
    }
    return sanitized;
  });

  const tempList =
    effectiveKey === session.classKey && Array.isArray(session.tempLearners)
      ? session.tempLearners.map((t) => {
          const sanitized = sanitizeLearnerForDisplay(t, { under18: effectiveInfo.under18 });
          if (completedSet.has(sanitized.id)) {
            return {
              ...sanitized,
              tileState: "done",
              statusText: "Đã xong",
            };
          }
          return sanitized;
        })
      : [];

  const pendingList = await getPendingStationResults(store, effectiveKey);

  return {
    classInfo: effectiveInfo,
    stationNumber: session.stationNumber || 2,
    beep: session.beep || getStationBeepConfig(2),
    learners: [...baseLearners, ...tempList],
    online: isStationOnline(store),
    pendingCount: pendingList.length,
  };
}

/**
 * Chọn học viên cho lượt tập sắp bắt đầu ở C3.
 */
export async function selectStationLearner(store, learner, { classKey = null } = {}) {
  const { session, classInfo } = await getStationSession(store, {
    fallbackClassKey: classKey || "ctd-07-tap",
  });
  const safeLearner = sanitizeLearnerForDisplay(learner, { under18: classInfo.under18 });
  const next = await updateStationSession(
    store,
    (s) => ({
      ...s,
      classKey: classKey || s.classKey,
      activeLearner: safeLearner,
      turnInProgress: true,
      pinVerifiedForExit: false,
    }),
    classKey || "ctd-07-tap"
  );

  if (isLiveApiMode() && (session.live || getStationRemote().getToken?.())) {
    const remote = getStationRemote();
    const pendingCount = await remote.getPendingCount({
      sessionId: next.sessionId || classInfo.sessionId || null,
      classId: next.classKey,
    });
    await remote
      .heartbeat({
        currentStudentId: safeLearner?.id || null,
        pendingCount,
      })
      .catch(() => {});
  }

  return next.activeLearner;
}

/**
 * Đăng ký tên tạm (hoặc mã tạm ở lớp dưới 18 tuổi) tại màn `C3 · tên chưa có`, chờ giảng viên ghép trên D4.
 */
export async function registerTempStudent(store, rawInput, { classKey = null } = {}) {
  const cleaned = String(rawInput || "").trim();
  if (!cleaned) {
    return {
      ok: false,
      error: GOI6_COPY.c3.tempInputError,
    };
  }

  const { session, classInfo } = await getStationSession(store, {
    fallbackClassKey: classKey || "ctd-07-tap",
  });

  if (isLiveApiMode() && (session.live || getStationRemote().getToken?.())) {
    const remote = getStationRemote();
    const labelToSend = classInfo.under18 ? cleaned.toUpperCase() : cleaned;
    const res = await remote.addTempStudent({ label: labelToSend });

    if (!res.ok) {
      if (res.status === 422 || res.error === "under18_code_only") {
        return {
          ok: false,
          reason: "under18_code_only",
          error: classInfo.privacyNotice || GOI6_COPY.c3.tempInputError,
        };
      }
      return {
        ok: false,
        reason: res.error || "temp_student_failed",
        error: GOI6_COPY.c3.tempInputError,
      };
    }

    const safeLearner = mapRemoteStudentToLearner(
      { ...(res.student || {}), isTemp: true },
      classInfo
    );

    await updateStationSession(
      store,
      (s) => ({
        ...s,
        classKey: classKey || s.classKey,
        tempLearners: [...(s.tempLearners || []), safeLearner],
        cachedLearners: [...(s.cachedLearners || []), safeLearner],
        activeLearner: safeLearner,
        turnInProgress: true,
        pinVerifiedForExit: false,
      }),
      classKey || "ctd-07-tap"
    );

    const pendingCount = await remote.getPendingCount({
      sessionId: session.sessionId || classInfo.sessionId || null,
      classId: classInfo.classKey,
    });
    await remote
      .heartbeat({
        currentStudentId: safeLearner?.id || null,
        pendingCount,
      })
      .catch(() => {});

    return {
      ok: true,
      learner: safeLearner,
    };
  }

  tempSeq += 1;

  const rawEntry = classInfo.under18
    ? {
        id: `temp-hs-${tempSeq}`,
        code: cleaned.toUpperCase(),
        tileState: "default",
        statusText: "Chưa tập",
        consent: false,
        isTemp: true,
      }
    : {
        id: `temp-${tempSeq}`,
        displayLabel: cleaned,
        tileState: "default",
        statusText: "Chưa tập",
        consent: false,
        isTemp: true,
      };

  const safeLearner = sanitizeLearnerForDisplay(rawEntry, { under18: classInfo.under18 });

  await updateStationSession(
    store,
    (s) => ({
      ...s,
      classKey: classKey || s.classKey,
      tempLearners: [...(s.tempLearners || []), safeLearner],
      activeLearner: safeLearner,
      pinVerifiedForExit: false,
    }),
    classKey || "ctd-07-tap"
  );

  return {
    ok: true,
    learner: safeLearner,
  };
}

/**
 * Ghi nhận kết quả một lượt tập hoặc lượt kiểm tra tại trạm.
 * - Có mạng (`online === true`): gửi về lớp (live) hoặc đánh dấu đã gửi (fixtures).
 * - Mất mạng (`online === false`): giữ trong hàng đợi bền vững (live) hoặc `store` (fixtures).
 * - Lớp thí điểm mà học viên chưa có phiếu đồng ý (`consent === false`): `includeInResearch = false`.
 */
export async function recordStationTurnResult(store, turnPayload = {}, options = {}) {
  const { session, classInfo } = await getStationSession(store, {
    fallbackClassKey: turnPayload.classKey || "ctd-07-tap",
  });

  const online =
    typeof options.online === "boolean" ? options.online : isStationOnline(store);

  const fallbackLearner = classInfo.under18
    ? { id: "hs-01", code: "HS-01", label: "HS-01", consent: true, under18: true }
    : { id: "hv-01", label: "Nguyễn An", consent: true, under18: false };

  const rawLearner = turnPayload.learner || session.activeLearner || fallbackLearner;
  const learner = sanitizeLearnerForDisplay(rawLearner, { under18: classInfo.under18 });

  turnSeq += 1;
  const isAssessment =
    typeof turnPayload.isAssessment === "boolean"
      ? turnPayload.isAssessment
      : classInfo.isAssessment;

  const includeInResearch = Boolean(classInfo.pilot && learner.consent !== false);
  const timestamp = String(turnPayload.result?.timestamp || turnPayload.timestamp || new Date().toISOString());
  const outcomeRaw = turnPayload.result?.outcome || turnPayload.outcome;
  const outcome =
    outcomeRaw === "pass" ? "pass" : outcomeRaw === "interrupted" ? "interrupted" : "fail";

  if (isLiveApiMode() && (session.live || getStationRemote().getToken?.())) {
    const remote = getStationRemote();
    const resultId = ensureResultUuid(
      turnPayload.result?.id || turnPayload.turnId || turnPayload.id
    );

    const sessionResultPayload = {
      id: resultId,
      module: turnPayload.result?.module || turnPayload.module || classInfo.module || "cpr",
      variant: turnPayload.result?.variant ?? turnPayload.variant ?? classInfo.variant ?? "duoi-nuoc",
      level: Number(
        turnPayload.result?.level || turnPayload.level || (isAssessment ? 3 : classInfo.level || 2)
      ),
      skillId: turnPayload.result?.skillId ?? classInfo.skillId ?? null,
      prop: turnPayload.result?.prop ?? classInfo.prop ?? null,
      timestamp,
      durationSec: Number(turnPayload.result?.durationSec ?? turnPayload.durationSec ?? 0),
      outcome,
      score: turnPayload.result?.score ?? turnPayload.score ?? null,
      steps: Array.isArray(turnPayload.result?.steps) ? clone(turnPayload.result.steps) : [],
      metrics: turnPayload.result?.metrics
        ? clone(turnPayload.result.metrics)
        : turnPayload.metrics
          ? clone(turnPayload.metrics)
          : {
              meanRateBpm: null,
              inTargetPct: null,
              longestPauseSec: null,
              handsOffCount: 0,
              depth: "chưa đo",
            },
      dangerErrors: Array.isArray(turnPayload.result?.dangerErrors || turnPayload.dangerErrors)
        ? clone(turnPayload.result?.dangerErrors || turnPayload.dangerErrors)
        : [],
      timeline: Array.isArray(turnPayload.result?.timeline) ? clone(turnPayload.result.timeline) : [],
      fps: turnPayload.result?.fps ? clone(turnPayload.result.fps) : { avg: null, min: null, throttled: false },
    };

    const effectiveSessionId =
      turnPayload.sessionId || session.sessionId || classInfo.sessionId || null;

    const record = {
      turnId: resultId,
      sessionId: effectiveSessionId,
      classKey: classInfo.classKey,
      classCode: classInfo.classCode,
      stationNumber: session.stationNumber || 2,
      sessionKind: classInfo.sessionKind,
      sessionTitle: classInfo.sessionTitle,
      isAssessment,
      includeInResearch: false,
      learnerId: learner.id,
      learnerLabel: learner.label,
      isTempLearner: Boolean(learner.isTemp),
      timestamp,
      outcome,
      primaryIssue: String(turnPayload.primaryIssue || ""),
      primaryCount:
        turnPayload.primaryCount !== undefined && turnPayload.primaryCount !== null
          ? String(turnPayload.primaryCount)
          : "",
      primaryUnit: String(turnPayload.primaryUnit || ""),
      adviceText: String(turnPayload.adviceText || ""),
      dangerErrors: clone(sessionResultPayload.dangerErrors),
      metrics: clone(sessionResultPayload.metrics),
      synced: false,
      persisted: false,
    };

    if (!online) {
      const qRes = await remote.enqueueResult({
        sessionId: effectiveSessionId,
        sourceStationId: effectiveSessionId === session.sessionId ? session.stationId : null,
        classId: classInfo.classKey,
        studentId: learner.id,
        isTest: isAssessment,
        result: sessionResultPayload,
        meta: { learnerLabel: learner.label },
      });
      record.synced = false;
      record.persisted = Boolean(qRes.queued && qRes.persisted !== false);
    } else {
      const sendRes = await remote.sendResult({
        sessionId: effectiveSessionId,
        classId: classInfo.classKey,
        studentId: learner.id,
        isTest: isAssessment,
        result: sessionResultPayload,
        captureMode: options.liveCapture === true ? "live" : null,
        meta: { learnerLabel: learner.label },
      });
      if (sendRes.ok) {
        record.synced = true;
        record.persisted = true;
        if (sendRes.data && typeof sendRes.data.includeInResearch === "boolean") {
          record.includeInResearch = sendRes.data.includeInResearch;
        }
        // Đồng bộ nốt hàng đợi cũ của cùng buổi nếu trước đó bị mất mạng
        if (sendRes.pendingCount > 0) {
          await remote
            .flushQueue({
              sessionId: effectiveSessionId,
              classId: classInfo.classKey,
            })
            .catch(() => {});
        }
      } else {
        record.synced = false;
        record.persisted = Boolean(sendRes.queued && sendRes.persisted !== false);
      }
    }

    if (store) {
      if (record.synced || record.persisted) {
        await updateStationSession(store, (s) => {
          const completed = new Set(s.completedLearnerIds || []);
          completed.add(learner.id);
          return {
            ...s,
            turnInProgress: false,
            completedLearnerIds: [...completed],
            lastTurnRecord: record,
          };
        });
      } else {
        await updateStationSession(store, (s) => ({
          ...s,
          turnInProgress: false,
        }));
      }
    }

    const pendingCount = await remote.getPendingCount({
      sessionId: effectiveSessionId,
      classId: classInfo.classKey,
    });
    if (online) {
      await remote.heartbeat({ currentStudentId: null, pendingCount }).catch(() => {});
    }

    return clone(record);
  }

  const record = {
    turnId: String(turnPayload.turnId || `station-turn-${Date.now()}-${turnSeq}`),
    classKey: classInfo.classKey,
    classCode: classInfo.classCode,
    stationNumber: session.stationNumber || 2,
    sessionKind: classInfo.sessionKind,
    sessionTitle: classInfo.sessionTitle,
    isAssessment,
    includeInResearch,
    learnerId: learner.id,
    learnerLabel: learner.label,
    isTempLearner: Boolean(learner.isTemp),
    timestamp,
    outcome: outcome === "pass" ? "pass" : "fail",
    primaryIssue: String(turnPayload.primaryIssue || ""),
    primaryCount:
      turnPayload.primaryCount !== undefined && turnPayload.primaryCount !== null
        ? String(turnPayload.primaryCount)
        : "",
    primaryUnit: String(turnPayload.primaryUnit || ""),
    adviceText: String(turnPayload.adviceText || ""),
    dangerErrors: Array.isArray(turnPayload.dangerErrors)
      ? clone(turnPayload.dangerErrors)
      : [],
    metrics: turnPayload.metrics ? clone(turnPayload.metrics) : null,
    synced: online,
  };

  if (store) {
    if (online) {
      const syncedMap = getSyncedMap(store);
      const prevList = syncedMap[classInfo.classKey] || [];
      syncedMap[classInfo.classKey] = [record, ...prevList];
      setSyncedMap(store, syncedMap);
    } else {
      const pendingMap = getPendingMap(store);
      const prevPending = pendingMap[classInfo.classKey] || [];
      pendingMap[classInfo.classKey] = [...prevPending, record];
      setPendingMap(store, pendingMap);
    }

    await updateStationSession(store, (s) => {
      const completed = new Set(s.completedLearnerIds || []);
      completed.add(learner.id);
      return {
        ...s,
        completedLearnerIds: [...completed],
        lastTurnRecord: record,
      };
    });
  }

  return clone(record);
}

/**
 * Đổi người thực hiện cho lượt vừa ghi khi học viên bấm `"Không phải tôi"` ở C5 / C5t.
 */
export async function reassignLastTurnLearner(store, newLearner) {
  const { session, classInfo } = await getStationSession(store);
  const safeNew = sanitizeLearnerForDisplay(newLearner, { under18: classInfo.under18 });
  const prevRecord = session.lastTurnRecord;

  if (!prevRecord) {
    await selectStationLearner(store, safeNew);
    return null;
  }

  const updatedRecord = {
    ...prevRecord,
    learnerId: safeNew.id,
    learnerLabel: safeNew.label,
    isTempLearner: Boolean(safeNew.isTemp),
    includeInResearch: Boolean(classInfo.pilot && safeNew.consent !== false),
  };

  // Kể cả khi thiếu ACK, UUID và học viên ban đầu vẫn là bằng chứng để đối soát.
  if (isLiveApiMode() && (session.live || getStationRemote().getToken?.())) return null;

  if (store) {
    const pendingMap = getPendingMap(store);
    if (Array.isArray(pendingMap[classInfo.classKey])) {
      pendingMap[classInfo.classKey] = pendingMap[classInfo.classKey].map((item) =>
        item.turnId === updatedRecord.turnId ? updatedRecord : item
      );
      setPendingMap(store, pendingMap);
    }

    const syncedMap = getSyncedMap(store);
    if (Array.isArray(syncedMap[classInfo.classKey])) {
      syncedMap[classInfo.classKey] = syncedMap[classInfo.classKey].map((item) =>
        item.turnId === updatedRecord.turnId ? updatedRecord : item
      );
      setSyncedMap(store, syncedMap);
    }

    await updateStationSession(store, (s) => {
      const completed = new Set(
        (s.completedLearnerIds || []).filter((id) => id !== prevRecord.learnerId)
      );
      completed.add(safeNew.id);
      return {
        ...s,
        activeLearner: safeNew,
        completedLearnerIds: [...completed],
        lastTurnRecord: updatedRecord,
      };
    });
  }

  return clone(updatedRecord);
}

/**
 * Lấy danh sách các lượt tập đang chờ gửi về lớp (storage bền vững ở live, store ở fixtures).
 */
export async function getPendingStationResults(store, classKey = null, options = {}) {
  if (isLiveApiMode()) {
    const remote = getStationRemote();
    const activeSession = store?.getRuntime?.(RUNTIME_STATION_SESSION, null);
    const effectiveKey = classKey || activeSession?.classKey || null;
    const effectiveSessionId =
      options.sessionId ??
      (activeSession?.sessionId && (!classKey || classKey === activeSession.classKey)
        ? activeSession.sessionId
        : null);
    const getPending = typeof remote.getPendingQueue === "function" ? remote.getPendingQueue.bind(remote) : remote.getQueue.bind(remote);
    const queued = await getPending({
      sessionId: effectiveSessionId,
      classId: effectiveSessionId ? null : effectiveKey,
    });
    if (queued === null) return null;
    return queued.map((item) => ({
      turnId: item.result?.id || item.id,
      sessionId: item.sessionId || effectiveSessionId,
      classKey: item.classId || effectiveKey,
      learnerId: item.studentId,
      learnerLabel: item.meta?.learnerLabel || item.studentId,
      outcome: item.result?.outcome || "fail",
      synced: false,
      result: item.result,
    }));
  }

  if (!store) {
    return [];
  }
  const effectiveKey =
    classKey || store.getRuntime?.(RUNTIME_STATION_SESSION, null)?.classKey || "ctd-07-tap";
  const pendingMap = getPendingMap(store);
  return clone(pendingMap[effectiveKey] || []);
}

/**
 * Bơm sẵn số lượng kết quả chờ gửi (phục vụ kiểm thử hoặc xem trước trạng thái offline).
 */
export async function seedPendingStationResults(store, count = 3, classKey = "ctd-07-tap") {
  if (!store) {
    return [];
  }
  const items = Array.from({ length: Math.max(0, Number(count) || 0) }, (_, idx) => ({
    turnId: `seed-pending-${idx + 1}`,
    classKey,
    stationNumber: 2,
    learnerId: `hv-0${idx + 1}`,
    learnerLabel: `HS-0${idx + 1}`,
    outcome: "pass",
    synced: false,
  }));
  const pendingMap = getPendingMap(store);
  pendingMap[classKey] = items;
  setPendingMap(store, pendingMap);
  return clone(items);
}

/**
 * Thử gửi lại các kết quả đang chờ (nút `"Thử gửi lại"` trên C6).
 */
export async function retrySyncPendingResults(store, options = {}) {
  if (isLiveApiMode()) {
    const { session } = await getStationSession(store);
    const classKey = options.classKey || (session.live ? session.classKey : null);
    const sessionId = options.sessionId ?? (session.live ? session.sessionId : null);
    const online =
      typeof options.online === "boolean" ? options.online : isStationOnline(store);
    const remote = getStationRemote();

    const currentQueue = await remote.getQueue({
      sessionId,
      classId: sessionId ? null : classKey,
    });
    if (currentQueue === null) {
      return { ok: false, error: "storage_read_failed", sentCount: 0, remainingCount: null };
    }
    if (currentQueue.length === 0) {
      return { ok: true, sentCount: 0, remainingCount: 0 };
    }
    if (!online) {
      return {
        ok: false,
        sentCount: 0,
        remainingCount: currentQueue.length,
      };
    }

    const res = await remote.flushQueue({
      sessionId,
      classId: sessionId ? null : classKey,
    });
    await remote
      .heartbeat({
        currentStudentId: session.turnInProgress ? session.activeLearner?.id || null : null,
        pendingCount: res.remainingCount,
      })
      .catch(() => {});

    return {
      ok: Boolean(res.ok),
      sentCount: Number(res.sentCount || 0),
      remainingCount: res.remainingCount === null ? null : Number(res.remainingCount || 0),
      ...(res.error ? { error: res.error } : {}),
    };
  }

  if (!store) {
    return { ok: true, sentCount: 0, remainingCount: 0 };
  }
  const { session } = await getStationSession(store);
  const classKey = options.classKey || session.classKey || "ctd-07-tap";
  const online =
    typeof options.online === "boolean" ? options.online : isStationOnline(store);

  const pendingMap = getPendingMap(store);
  const queue = pendingMap[classKey] || [];
  if (queue.length === 0) {
    return { ok: true, sentCount: 0, remainingCount: 0 };
  }

  if (!online) {
    return {
      ok: false,
      sentCount: 0,
      remainingCount: queue.length,
    };
  }

  const syncedItems = queue.map((item) => ({ ...item, synced: true }));
  const syncedMap = getSyncedMap(store);
  syncedMap[classKey] = [...syncedItems, ...(syncedMap[classKey] || [])];
  setSyncedMap(store, syncedMap);

  pendingMap[classKey] = [];
  setPendingMap(store, pendingMap);

  return {
    ok: true,
    sentCount: syncedItems.length,
    remainingCount: 0,
  };
}

/**
 * Kiểm tra mã PIN giảng viên khi muốn thoát chế độ trạm ở C6.
 */
export async function verifyStationPin(store, inputPin) {
  const { session } = await getStationSession(store);
  const expectedPin = String(session.pin || DEFAULT_INSTRUCTOR_PIN);
  const candidate = String(inputPin ?? "").trim();

  if (!candidate || candidate !== expectedPin) {
    return {
      ok: false,
      error: GOI6_COPY.c6.pinWrongError,
    };
  }

  if (store) {
    await updateStationSession(store, (s) => ({
      ...s,
      pinVerifiedForExit: true,
    }));
  }

  return { ok: true };
}

/**
 * Thực hiện thoát chế độ trạm tại C6:
 * - Bắt buộc đúng mã PIN (hoặc đã xác thực PIN ở bước ngay trước trong cùng phiên thoát).
 * - Nếu còn kết quả chưa gửi và chưa chọn `forceWithPending: true`, trả về `reason: "pending_results"`
 *   để hiển thị cảnh báo `C6 · còn kết quả chưa gửi` (Figma 92:955).
 * - Nếu bấm `"Vẫn thoát"` (`forceWithPending: true`), đóng phiên trạm nhưng GIỮ NGUYÊN
 *   hàng đợi kết quả chưa gửi để gửi khi mở lại trạm của lớp đó.
 */
export async function exitStationMode(store, { pin = null, forceWithPending = false } = {}) {
  const { session } = await getStationSession(store);

  if (pin !== null && pin !== undefined) {
    const check = await verifyStationPin(store, pin);
    if (!check.ok) {
      return {
        ok: false,
        reason: "wrong_pin",
        error: check.error,
      };
    }
  } else if (!session.pinVerifiedForExit) {
    return {
      ok: false,
      reason: "wrong_pin",
      error: GOI6_COPY.c6.pinWrongError,
    };
  }

  const pending = await getPendingStationResults(store, session.classKey);
  if (pending === null && !forceWithPending) return { ok: false, reason: "storage_read_failed", pendingCount: null };
  if (pending !== null && pending.length > 0 && !forceWithPending) {
    return {
      ok: false,
      reason: "pending_results",
      pendingCount: pending.length,
    };
  }

  if (isLiveApiMode()) {
    stopHeartbeatLoop();
    pendingLiveQr = null;
    await getStationRemote().close().catch(() => {});
  }

  if (store && typeof store.setRuntime === "function") {
    store.setRuntime(RUNTIME_STATION_SESSION, {
      ...session,
      active: false,
      pinVerifiedForExit: false,
      activeLearner: null,
    });
  }

  return {
    ok: true,
    preservedPendingCount: pending === null ? null : pending.length,
  };
}
