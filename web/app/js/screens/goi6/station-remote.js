/**
 * Client gọi Supabase Edge Function `station` và hàng đợi kết quả lưu bền trên thiết bị.
 * Hợp đồng: docs/plans/2026-11-26-backend-d1.md (Việc 4 — `createStationRemote`).
 *
 * Bảo mật:
 * - Không bao giờ ghi log mã QR hoặc mã trạm.
 * - Chỉ lưu hàng đợi kết quả (SessionResult dạng số, không ảnh/video) trong `core/storage.js`.
 */

import { createStorage } from "../../core/storage.js";
import { getSupabasePublishableKey, getSupabaseUrl } from "../../../../shared/api-config.js";

const DEFAULT_QUEUE_KEY = "station_pending_queue_v1";
const QUEUE_LOCK_NAME = "aidright:station-queue";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let inProcessQueueLockChain = Promise.resolve();

function runWithQueueLock(taskFn) {
  const execute = async () => {
    const locks = globalThis.navigator?.locks;
    if (locks && typeof locks.request === "function") {
      let started = false;
      try {
        return await locks.request(QUEUE_LOCK_NAME, () => { started = true; return taskFn(); });
      } catch (error) {
        if (started) throw error;
        return taskFn();
      }
    }
    return taskFn();
  };

  const next = inProcessQueueLockChain.then(execute, execute);
  inProcessQueueLockChain = next.catch(() => {});
  return next;
}

function cloneSafe(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeBaseUrl(rawBaseUrl) {
  const clean = String(rawBaseUrl || getSupabaseUrl()).trim().replace(/\/+$/, "");
  if (/\/functions\/v1\/station$/i.test(clean) || /\/station$/i.test(clean)) {
    return clean;
  }
  return `${clean}/functions/v1/station`;
}

/**
 * Đảm bảo `SessionResult.id` luôn là UUID hợp lệ trước khi gửi hoặc đưa vào hàng đợi.
 */
export function ensureResultUuid(rawId) {
  if (typeof rawId === "string" && UUID_RE.test(rawId.trim())) {
    return rawId.trim().toLowerCase();
  }
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

async function readQueueFromStorage(storage, key) {
  try {
    if (!storage) throw new Error("storage_read_failed");
    if (typeof storage.getDurable === "function") {
      const result = await storage.getDurable(key);
      if (!result.ok || (result.value !== undefined && !Array.isArray(result.value))) throw new Error("storage_read_failed");
      return result.value === undefined ? [] : cloneSafe(result.value);
    }
    if (typeof storage.get === "function") {
      const val = await storage.get(key, []);
      if (!Array.isArray(val)) throw new Error("storage_read_failed");
      return cloneSafe(val);
    }
    if (typeof storage.getItem === "function") {
      const raw = storage.getItem(key);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("storage_read_failed");
      return parsed;
    }
  } catch {
    throw new Error("storage_read_failed");
  }
  throw new Error("storage_read_failed");
}

async function writeQueueToStorage(storage, key, list) {
  const clean = Array.isArray(list) ? cloneSafe(list) : [];
  try {
    if (!storage) {
      return false;
    }
    if (typeof storage.setDurable === "function") return Boolean(await storage.setDurable(key, clean));
    if (typeof storage.set === "function") {
      return Boolean(await storage.set(key, clean));
    }
    if (typeof storage.setItem === "function") {
      storage.setItem(key, JSON.stringify(clean));
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function confirmsResult(res, id) {
  return (res.status === 200 || res.status === 201) &&
    typeof res.data?.id === "string" && res.data.id.toLowerCase() === String(id || "").toLowerCase();
}

function isPermanentResultError(res) {
  return (res.status === 400 && ["invalid_json", "invalid_result", "invalid_session_id", "invalid_student_id", "invalid_result_id", "invalid_outcome"].includes(res.error)) ||
    (res.status === 404 && res.error === "student_not_found") ||
    (res.status === 409 && res.error === "result_id_conflict") ||
    (res.status === 413 && res.error === "payload_too_large");
}

async function parseResponseBody(res) {
  try {
    if (typeof res.text === "function") {
      const text = await res.text();
      if (!text) {
        return null;
      }
      return JSON.parse(text);
    }
    if (typeof res.json === "function") {
      return await res.json();
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Tạo client giao tiếp với Edge Function `station` kèm hàng đợi lưu bền khi mất mạng.
 * @param {{
 *   baseUrl?: string,
 *   fetchImpl?: typeof fetch,
 *   storage?: ReturnType<typeof createStorage>,
 *   publishableKey?: string,
 *   queueKey?: string,
 * }} [options]
 */
export function createStationRemote(options = {}) {
  const baseUrl = normalizeBaseUrl(options.baseUrl);
  const fetchImpl =
    typeof options.fetchImpl === "function"
      ? options.fetchImpl
      : (...args) => globalThis.fetch(...args);
  const storage = options.storage || createStorage();
  const publishableKey =
    options.publishableKey !== undefined ? options.publishableKey : getSupabasePublishableKey();
  const queueKey = options.queueKey || DEFAULT_QUEUE_KEY;
  const now = typeof options.now === "function" ? options.now : () => Date.now();

  let stationToken = "";
  let sessionContext = null;

  async function requestEndpoint(method, subPath, { body = undefined, requireAuth = true } = {}) {
    if (requireAuth && !stationToken) {
      return {
        ok: false,
        status: 401,
        error: "station_closed",
        data: null,
        isNetworkError: false,
      };
    }

    const headers = {};
    if (publishableKey) {
      headers.apikey = publishableKey;
    }
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    if (requireAuth && stationToken) {
      headers.Authorization = `Bearer ${stationToken}`;
    }

    try {
      const res = await fetchImpl(`${baseUrl}${subPath}`, {
        method,
        headers,
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });

      const status = Number(res?.status || 0);
      if (status === 204) {
        return {
          ok: true,
          status: 204,
          error: null,
          data: null,
          isNetworkError: false,
        };
      }

      const data = await parseResponseBody(res);
      if (status >= 200 && status < 300) {
        return {
          ok: true,
          status,
          error: null,
          data,
          isNetworkError: false,
        };
      }

      return {
        ok: false,
        status,
        error: (data && typeof data.error === "string" && data.error) || `http_${status}`,
        data,
        isNetworkError: false,
      };
    } catch {
      return {
        ok: false,
        status: 0,
        error: "network_error",
        data: null,
        isNetworkError: true,
      };
    }
  }

  function matchQueueFilter(item, { sessionId = null, classId = null } = {}) {
    if (sessionId) {
      return Boolean(item?.sessionId) && item.sessionId === sessionId;
    }
    if (classId) {
      return Boolean(item?.classId) && item.classId === classId;
    }
    return true;
  }

  async function getQueue({ sessionId = null, classId = null } = {}) {
    let all;
    try { all = await readQueueFromStorage(storage, queueKey); }
    catch { return null; }
    if (!sessionId && !classId) {
      return all;
    }
    return all.filter((item) => matchQueueFilter(item, { sessionId, classId }));
  }

  async function getPendingCount({ sessionId = null, classId = null } = {}) {
    const list = await getQueue({ sessionId, classId });
    return list === null ? null : list.length;
  }

  async function enqueueResult({
    sessionId = null,
    studentId,
    isTest = false,
    result = {},
    classId = null,
    meta = null,
    reconciliation = null,
  } = {}) {
    const id = ensureResultUuid(result?.id);
    const cleanResult = cloneSafe({ ...result, id });
    const effectiveSessionId = sessionId || sessionContext?.session?.id || null;
    const effectiveClassId = classId || sessionContext?.class?.id || null;

    return runWithQueueLock(async () => {
      let prevQueue;
      try { prevQueue = await readQueueFromStorage(storage, queueKey); }
      catch { return { ok: false, queued: false, persisted: false, error: "storage_read_failed", id }; }
      const queue = cloneSafe(prevQueue);
      const existingIdx = queue.findIndex((item) => item?.result?.id === id);
      const entry = {
        id,
        sessionId: effectiveSessionId,
        classId: effectiveClassId,
        studentId: String(studentId || ""),
        isTest: Boolean(isTest),
        result: cleanResult,
        ...(meta ? { meta: cloneSafe(meta) } : {}),
        ...(reconciliation ? { reconciliation: cloneSafe(reconciliation) } : {}),
        queuedAt: new Date().toISOString(),
      };

      if (existingIdx >= 0) {
        const existing = queue[existingIdx];
        const same = existing.sessionId === entry.sessionId && existing.studentId === entry.studentId &&
          JSON.stringify(existing.result) === JSON.stringify(entry.result);
        if (!same) return { ok: false, queued: false, persisted: false, error: "result_id_conflict", id };
        if (reconciliation && existing.reconciliation?.kind !== "permanent") {
          queue[existingIdx] = { ...existing, reconciliation: cloneSafe(reconciliation) };
          if (!await writeQueueToStorage(storage, queueKey, queue)) {
            return { ok: false, queued: true, persisted: true, error: "storage_write_failed", id, entry: existing,
              pendingCount: prevQueue.filter((item) => matchQueueFilter(item, { sessionId: effectiveSessionId, classId: effectiveSessionId ? null : effectiveClassId })).length };
          }
        }
        return { ok: false, queued: true, persisted: true, id, entry: queue[existingIdx],
          pendingCount: queue.filter((item) => matchQueueFilter(item, { sessionId: effectiveSessionId, classId: effectiveSessionId ? null : effectiveClassId })).length };
      }
      queue.push(entry);

      const persisted = await writeQueueToStorage(storage, queueKey, queue);
      const activeQueue = persisted ? queue : prevQueue;
      const pendingCount = activeQueue.filter((item) =>
        matchQueueFilter(item, {
          sessionId: effectiveSessionId,
          classId: effectiveSessionId ? null : effectiveClassId,
        })
      ).length;

      return {
        ok: false,
        queued: persisted,
        persisted,
        ...(persisted ? {} : { error: "storage_write_failed" }),
        id,
        entry,
        pendingCount,
      };
    });
  }

  async function open({ qrToken, stationNumber } = {}) {
    const cleanQr = String(qrToken || "").trim();
    const res = await requestEndpoint("POST", "/open", {
      body: {
        qrToken: cleanQr,
        stationNumber: Number(stationNumber),
      },
      requireAuth: false,
    });

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: res.error,
        isNetworkError: res.isNetworkError,
      };
    }

    const data = res.data || {};
    stationToken = typeof data.stationToken === "string" ? data.stationToken : "";
    sessionContext = {
      stationId: data.stationId || null,
      stationNumber: Number(stationNumber),
      class: data.class ? cloneSafe(data.class) : null,
      session: data.session ? cloneSafe(data.session) : null,
      assignment: data.assignment ? cloneSafe(data.assignment) : null,
    };

    return {
      ok: true,
      status: res.status,
      stationToken,
      stationId: data.stationId || null,
      class: sessionContext.class,
      session: sessionContext.session,
      assignment: sessionContext.assignment,
    };
  }

  async function roster() {
    const res = await requestEndpoint("GET", "/roster", { requireAuth: true });
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: res.error,
        isNetworkError: res.isNetworkError,
        students: [],
      };
    }
    return {
      ok: true,
      status: res.status,
      students: Array.isArray(res.data?.students) ? res.data.students : [],
    };
  }

  async function heartbeat({ currentStudentId = null, pendingCount = 0 } = {}) {
    if (pendingCount === null) return { ok: false, error: "storage_read_failed" };
    const res = await requestEndpoint("POST", "/heartbeat", {
      body: {
        currentStudentId: currentStudentId || null,
        pendingCount: Math.max(0, Math.floor(Number(pendingCount) || 0)),
      },
      requireAuth: true,
    });
    return {
      ok: res.ok,
      status: res.status,
      error: res.error,
      isNetworkError: res.isNetworkError,
    };
  }

  async function addTempStudent({ label } = {}) {
    const res = await requestEndpoint("POST", "/temp-students", {
      body: { label: String(label || "").trim() },
      requireAuth: true,
    });
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: res.error,
        isNetworkError: res.isNetworkError,
        student: null,
      };
    }
    return {
      ok: true,
      status: res.status,
      student: res.data?.student || null,
    };
  }

  async function sendResult({
    sessionId = null,
    studentId,
    isTest = false,
    result = {},
    classId = null,
    meta = null,
    captureMode = null,
  } = {}) {
    const id = ensureResultUuid(result?.id);
    const cleanResult = cloneSafe({ ...result, id });
    const effectiveSessionId = sessionId || sessionContext?.session?.id || null;
    const effectiveClassId = classId || sessionContext?.class?.id || null;

    if (!stationToken) {
      const queuedRes = await enqueueResult({
        sessionId: effectiveSessionId,
        studentId,
        isTest,
        result: cleanResult,
        classId: effectiveClassId,
        meta,
      });
      return {
        ok: false,
        queued: queuedRes.queued,
        persisted: queuedRes.persisted,
        status: 401,
        error: queuedRes.persisted ? "station_closed" : queuedRes.error || "storage_write_failed",
        isNetworkError: false,
        id,
        pendingCount: queuedRes.pendingCount,
      };
    }

    const res = await requestEndpoint("POST", "/results", {
      body: {
        ...(effectiveSessionId ? { sessionId: effectiveSessionId } : {}),
        studentId: String(studentId || ""),
        result: cleanResult,
        ...(captureMode === "live" ? { captureMode } : {}),
      },
      requireAuth: true,
    });

    const invalidAck = (res.status === 200 || res.status === 201) && !confirmsResult(res, id);
    if (confirmsResult(res, id)) {
      let pendingCount = null;
      let queueError = null;
      try {
        const cleanup = await runWithQueueLock(async () => {
          const all = await readQueueFromStorage(storage, queueKey);
          const filtered = all.filter((item) => !(
            (item?.result?.id === id || item?.id === id) && item.sessionId === effectiveSessionId &&
            item.studentId === String(studentId || "") && JSON.stringify(item.result) === JSON.stringify(cleanResult)
          ));
          const saved = filtered.length === all.length || await writeQueueToStorage(storage, queueKey, filtered);
          const active = saved ? filtered : all;
          return {
            pendingCount: active.filter((item) => matchQueueFilter(item, {
              sessionId: effectiveSessionId, classId: effectiveSessionId ? null : effectiveClassId,
            })).length,
            error: saved ? null : "storage_write_failed",
          };
        });
        pendingCount = cleanup.pendingCount;
        queueError = cleanup.error;
      } catch {
        queueError = "storage_read_failed";
      }
      return {
        ok: true,
        queued: false,
        persisted: true,
        duplicate: res.status === 200,
        status: res.status,
        id,
        data: res.data,
        pendingCount,
        ...(queueError ? { queueError } : {}),
      };
    }

    const shouldQueue =
      invalidAck ||
      res.isNetworkError ||
      res.status === 0 ||
      res.status >= 500 ||
      res.status === 401 ||
      res.status === 429 ||
      isPermanentResultError(res);

    if (shouldQueue) {
      const queuedRes = await enqueueResult({
        sessionId: effectiveSessionId,
        studentId,
        isTest,
        result: cleanResult,
        classId: effectiveClassId,
        meta,
        reconciliation: isPermanentResultError(res)
          ? { kind: "permanent", status: res.status, error: res.error }
          : null,
      });
      return {
        ok: false,
        queued: queuedRes.queued,
        persisted: queuedRes.persisted,
        status: res.status,
        error: queuedRes.error || (queuedRes.persisted ? (invalidAck ? "invalid_ack" : res.error) : "storage_write_failed"),
        isNetworkError: res.isNetworkError,
        id,
        pendingCount: queuedRes.pendingCount,
      };
    }

    const pendingCount = await getPendingCount({
      sessionId: effectiveSessionId,
      classId: effectiveSessionId ? null : effectiveClassId,
    });
    return {
      ok: false,
      queued: false,
      persisted: false,
      status: res.status,
      error: res.error,
      isNetworkError: false,
      id,
      pendingCount,
    };
  }

  async function flushQueue({ sessionId = null, classId = null } = {}) {
    const effectiveSessionId = sessionId ?? sessionContext?.session?.id ?? null;
    const filter = {
      sessionId: effectiveSessionId,
      classId: effectiveSessionId ? null : classId,
    };

    return runWithQueueLock(async () => {
      let all;
      try { all = await readQueueFromStorage(storage, queueKey); }
      catch { return { ok: false, error: "storage_read_failed", sentCount: 0, remainingCount: null, pendingCount: null }; }
      if (all.length === 0) {
        return { ok: true, sentCount: 0, remainingCount: 0, pendingCount: 0 };
      }

      if (!stationToken) {
        const remainingForFilter = all.filter((item) => matchQueueFilter(item, filter)).length;
        return {
          ok: false,
          error: "station_closed",
          sentCount: 0,
          remainingCount: remainingForFilter,
          pendingCount: remainingForFilter,
        };
      }

      let sentCount = 0;
      const remainingAll = [];
      let aborted = false;
      let lastError = null;

      for (const item of all) {
        if (!matchQueueFilter(item, filter) || aborted || item.reconciliation?.kind === "permanent") {
          remainingAll.push(item);
          continue;
        }
        if (item.retry?.nextAttemptAt > now()) {
          aborted = true;
          lastError = "retry_later";
          remainingAll.push(item);
          continue;
        }
        // Không suy đoán session cho mục cũ thiếu sessionId.
        if (!item.sessionId) {
          remainingAll.push({ ...item, reconciliation: { kind: "permanent", error: "missing_session_id" } });
          continue;
        }
        const res = await requestEndpoint("POST", "/results", {
          body: { sessionId: item.sessionId, studentId: item.studentId, result: item.result },
          requireAuth: true,
        });
        const invalidAck = (res.status === 200 || res.status === 201) && !confirmsResult(res, item.result?.id);
        if (confirmsResult(res, item.result?.id)) {
          sentCount += 1;
          continue;
        }
        if (isPermanentResultError(res)) {
          remainingAll.push({ ...item, reconciliation: { kind: "permanent", status: res.status, error: res.error } });
          continue;
        }
        aborted = true;
        lastError = invalidAck ? "invalid_ack" : res.error;
        if (invalidAck || res.isNetworkError || res.status === 0 || res.status === 429 || res.status >= 500) {
          const attempts = Math.min(16, Math.max(0, Number(item.retry?.attempts) || 0) + 1);
          const delay = Math.min(60_000, 1000 * 2 ** (attempts - 1));
          remainingAll.push({ ...item, retry: { attempts, nextAttemptAt: now() + delay } });
        } else {
          remainingAll.push(item);
        }
      }

      const persisted = await writeQueueToStorage(storage, queueKey, remainingAll);
      const active = persisted ? remainingAll : all;
      const remainingForFilter = active.filter((item) => matchQueueFilter(item, filter)).length;
      const quarantinedCount = active.filter((item) => matchQueueFilter(item, filter) && item.reconciliation?.kind === "permanent").length;
      return {
        ok: persisted && !aborted && quarantinedCount === 0,
        ...(!persisted ? { error: "storage_write_failed" } : lastError ? { error: lastError } : {}),
        sentCount,
        remainingCount: remainingForFilter,
        pendingCount: remainingForFilter,
        quarantinedCount,
      };
    });
  }

  async function exportReconciliation({ classId = null } = {}) {
    if (typeof classId !== "string" || !UUID_RE.test(classId)) return { ok: false, error: "unsupported_scope" };
    return runWithQueueLock(async () => {
      if (typeof storage?.getDurableCopiesForExport !== "function") return { ok: false, error: "storage_read_failed" };
      let read;
      try { read = await storage.getDurableCopiesForExport(queueKey); }
      catch { return { ok: false, error: "storage_read_failed" }; }
      if (!read?.ok || !Array.isArray(read.copies)) return { ok: false, error: "storage_read_failed" };
      const topKeys = new Set(["id","module","variant","level","skillId","prop","timestamp","durationSec","outcome","interruptionReason","score","steps","metrics","dangerErrors","timeline","fps","comparisonText","unlockedLevel","recommendedSkill"]);
      const shapes = {
        steps: ["id","label","status","detail"],
        metrics: ["meanRateBpm","inTargetPct","longestPauseSec","handsOffCount","depth","holdDurationSec","liftCount","offTargetSec"],
        dangerErrors: ["code","label","shortLabel","atSec","resolvedAfterSec"],
        timeline: ["atSec","label","severity","chipLabel"],
        fps: ["avg","min","throttled"],
        recommendedSkill: ["module","level","skillId","label"],
      };
      const encoder = new TextEncoder();
      function safeObject(obj, allowed) {
        if (!obj || typeof obj !== "object") return false;
        const proto = Object.getPrototypeOf(obj);
        return (proto === Object.prototype || proto === null) && Object.keys(obj).every(k => allowed.has(k));
      }
      function safeScalar(value) {
        return value === null || typeof value === "boolean" ||
          (typeof value === "number" && Number.isFinite(value) && !String(value).includes("e")) ||
          (typeof value === "string" && !/[\u0000\uD800-\uDFFF]/u.test(value) && encoder.encode(value).length <= 256);
      }
      function safeResult(result) {
        if (!safeObject(result, topKeys)) return false;
        for (const [key, keys] of Object.entries(shapes)) {
          const value = result[key];
          if (!Object.hasOwn(result, key) || value === null) continue;
          const arrayShape = ["steps", "dangerErrors", "timeline"].includes(key);
          if (Array.isArray(value) !== arrayShape) return false;
          if (arrayShape) {
            const indices = Object.keys(value);
            if (indices.length !== value.length || indices.some((key, index) => key !== String(index))) return false;
          }
          const entries = arrayShape ? value : [value];
          if (!entries.every(entry => safeObject(entry, new Set(keys)) && Object.values(entry).every(safeScalar))) return false;
        }
        return Object.entries(result).every(([key, value]) => key in shapes || safeScalar(value)) &&
          encoder.encode(JSON.stringify(result)).length <= 65536;
      }
      const copies = [];
      for (const copy of read.copies) {
        if (!["indexeddb", "localStorage"].includes(copy.source) || !Array.isArray(copy.value)) return { ok: false, error: "invalid_queue" };
        const items = [];
        let excludedCount = 0;
        for (const item of copy.value) {
          if (!item || typeof item.classId !== "string" || !UUID_RE.test(item.classId)) { excludedCount++; continue; }
          if (item.classId.toLowerCase() !== classId.toLowerCase()) continue;
          if (!safeResult(item.result) || [item.sessionId, item.studentId].some(value => value != null && (typeof value !== "string" || !UUID_RE.test(value)))) { excludedCount++; continue; }
          items.push({ classId: item.classId ?? null, sessionId: item.sessionId ?? null, studentId: item.studentId ?? null, result: cloneSafe(item.result) });
        }
        if (items.length > 100) return { ok: false, error: "export_too_large" };
        // Leave headroom for PostgreSQL JSONB's additional whitespace.
        if (encoder.encode(JSON.stringify(items)).length > 524288) return { ok: false, error: "export_too_large" };
        copies.push({ source: copy.source, items, excludedCount });
      }
      return { ok: true, copies };
    });
  }

  async function close() {
    if (!stationToken) {
      sessionContext = null;
      return { ok: true, status: 204 };
    }
    const res = await requestEndpoint("POST", "/close", { requireAuth: true });
    stationToken = "";
    sessionContext = null;
    return {
      ok: res.ok,
      status: res.status,
      error: res.error,
      isNetworkError: res.isNetworkError,
    };
  }

  return {
    open,
    roster,
    heartbeat,
    addTempStudent,
    sendResult,
    enqueueResult,
    flushQueue,
    close,
    getQueue,
    exportReconciliation,
    getPendingCount,
    getToken: () => stationToken,
    setToken: (nextToken) => {
      stationToken = String(nextToken || "");
    },
    getSessionContext: () => (sessionContext ? cloneSafe(sessionContext) : null),
  };
}

export default createStationRemote;
