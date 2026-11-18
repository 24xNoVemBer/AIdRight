/**
 * Lớp giao tiếp dữ liệu Chế độ Trạm (Gói 6 — chưa có máy chủ, không gọi mạng).
 * Toàn bộ dữ liệu lớp, học viên, QR, tiếng bíp và PIN đọc từ `fixtures/goi6.js`
 * qua các hàm `async` để sau này thay trực tiếp bằng API máy chủ.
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

let turnSeq = 0;
let tempSeq = 0;

function clone(val) {
  return JSON.parse(JSON.stringify(val));
}

/**
 * Chuẩn hoá một bản ghi học viên từ fixture.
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

function extractQrToken(rawInput) {
  const trimmed = String(rawInput || "").trim();
  if (!trimmed) {
    return "";
  }
  try {
    if (trimmed.startsWith("{")) {
      const parsed = JSON.parse(trimmed);
      return String(parsed.code || parsed.qr || "").trim().toUpperCase();
    }
    if (trimmed.includes("://") || trimmed.includes("?qr=") || trimmed.includes("?code=")) {
      const qIdx = trimmed.indexOf("?");
      if (qIdx >= 0) {
        const usp = new URLSearchParams(trimmed.slice(qIdx + 1));
        const fromParam = usp.get("qr") || usp.get("code");
        if (fromParam) {
          return fromParam.trim().toUpperCase();
        }
      }
    }
  } catch {
    // Coi là mã thuần
  }
  return trimmed.toUpperCase();
}

/**
 * Kiểm tra mã QR hoặc mã lớp do giảng viên quét / nhập tại C1.
 * @param {string} rawInput
 */
export async function verifyStationQr(rawInput) {
  const token = extractQrToken(rawInput);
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
export async function openStationSession(store, { classKey = "ctd-07-tap", stationNumber = 2, pin = "" } = {}) {
  const cleanPin = String(pin || "").trim();
  if (!/^\d{4}$/.test(cleanPin)) {
    return {
      ok: false,
      error: GOI6_COPY.c1.pinInvalidError,
    };
  }

  const classDef = STATION_CLASSES[classKey] || STATION_CLASSES["ctd-07-tap"];
  const beep = getStationBeepConfig(stationNumber);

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
    const classDef = STATION_CLASSES[existing.classKey] || STATION_CLASSES[fallbackClassKey] || STATION_CLASSES["ctd-07-tap"];
    return {
      session: clone(existing),
      classInfo: buildPublicClassInfo(classDef),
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
  const { classInfo } = await getStationSession(store, {
    fallbackClassKey: classKey || "ctd-07-tap",
  });
  const safeLearner = sanitizeLearnerForDisplay(learner, { under18: classInfo.under18 });
  const next = await updateStationSession(
    store,
    (s) => ({
      ...s,
      classKey: classKey || s.classKey,
      activeLearner: safeLearner,
      pinVerifiedForExit: false,
    }),
    classKey || "ctd-07-tap"
  );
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

  tempSeq += 1;
  const { classInfo } = await getStationSession(store, {
    fallbackClassKey: classKey || "ctd-07-tap",
  });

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
 * - Có mạng (`online === true`): đánh dấu đã gửi về lớp.
 * - Mất mạng (`online === false`): giữ trong hàng đợi `stationPendingByClass` của `store` để gửi sau.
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
    timestamp: String(turnPayload.timestamp || new Date().toISOString()),
    outcome: turnPayload.outcome === "pass" ? "pass" : "fail",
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
 * Lấy danh sách các lượt tập đang chờ gửi về lớp trong `store`.
 */
export async function getPendingStationResults(store, classKey = null) {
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
 * Thử gửi lại các kết quả đang chờ trong `store` (nút `"Thử gửi lại"` trên C6).
 */
export async function retrySyncPendingResults(store, options = {}) {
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
 *   hàng đợi kết quả chưa gửi trong `store` để gửi khi mở lại trạm của lớp đó.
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
  if (pending.length > 0 && !forceWithPending) {
    return {
      ok: false,
      reason: "pending_results",
      pendingCount: pending.length,
    };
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
    preservedPendingCount: pending.length,
  };
}
