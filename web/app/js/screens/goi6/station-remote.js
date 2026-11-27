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
      try {
        return await locks.request(QUEUE_LOCK_NAME, () => taskFn());
      } catch {
        // Fallback nếu môi trường trình duyệt từ chối Web Locks (ví dụ opaque origin)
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
    if (!storage) {
      return [];
    }
    if (typeof storage.get === "function") {
      const val = await storage.get(key, []);
      return Array.isArray(val) ? cloneSafe(val) : [];
    }
    if (typeof storage.getItem === "function") {
      const raw = storage.getItem(key);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    return [];
  }
  return [];
}

async function writeQueueToStorage(storage, key, list) {
  const clean = Array.isArray(list) ? cloneSafe(list) : [];
  try {
    if (!storage) {
      return false;
    }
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
    const all = await readQueueFromStorage(storage, queueKey);
    if (!sessionId && !classId) {
      return all;
    }
    return all.filter((item) => matchQueueFilter(item, { sessionId, classId }));
  }

  async function getPendingCount({ sessionId = null, classId = null } = {}) {
    const list = await getQueue({ sessionId, classId });
    return list.length;
  }

  async function enqueueResult({
    sessionId = null,
    studentId,
    isTest = false,
    result = {},
    classId = null,
    meta = null,
  } = {}) {
    const id = ensureResultUuid(result?.id);
    const cleanResult = cloneSafe({ ...result, id });
    const effectiveSessionId = sessionId || sessionContext?.session?.id || null;
    const effectiveClassId = classId || sessionContext?.class?.id || null;

    return runWithQueueLock(async () => {
      const prevQueue = await readQueueFromStorage(storage, queueKey);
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
        queuedAt: new Date().toISOString(),
      };

      if (existingIdx >= 0) {
        queue[existingIdx] = entry;
      } else {
        queue.push(entry);
      }

      const persisted = await writeQueueToStorage(storage, queueKey, queue);
      if (!persisted) {
        // Không giữ mục chưa lưu bền trong memoryFallback để tránh báo pending giả
        await writeQueueToStorage(storage, queueKey, prevQueue);
      }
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
        error: queuedRes.persisted ? "station_closed" : "storage_write_failed",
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
      },
      requireAuth: true,
    });

    if (res.status === 200 || res.status === 201) {
      const pendingCount = await runWithQueueLock(async () => {
        const all = await readQueueFromStorage(storage, queueKey);
        const filtered = all.filter((item) => item?.result?.id !== id && item?.id !== id);
        if (filtered.length !== all.length) {
          await writeQueueToStorage(storage, queueKey, filtered);
        }
        return filtered.filter((item) =>
          matchQueueFilter(item, {
            sessionId: effectiveSessionId,
            classId: effectiveSessionId ? null : effectiveClassId,
          })
        ).length;
      });
      return {
        ok: true,
        queued: false,
        persisted: true,
        duplicate: res.status === 200,
        status: res.status,
        id,
        data: res.data,
        pendingCount,
      };
    }

    const shouldQueue =
      res.isNetworkError ||
      res.status === 0 ||
      res.status >= 500 ||
      res.status === 401 ||
      res.status === 429;

    if (shouldQueue) {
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
        status: res.status,
        error: queuedRes.persisted ? res.error : "storage_write_failed",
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
      const all = await readQueueFromStorage(storage, queueKey);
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

      for (let i = 0; i < all.length; i += 1) {
        const item = all[i];
        if (!matchQueueFilter(item, filter)) {
          remainingAll.push(item);
          continue;
        }

        if (aborted) {
          remainingAll.push(item);
          continue;
        }

        const itemSessionId = item.sessionId || effectiveSessionId;
        const res = await requestEndpoint("POST", "/results", {
          body: {
            ...(itemSessionId ? { sessionId: itemSessionId } : {}),
            studentId: item.studentId,
            result: item.result,
          },
          requireAuth: true,
        });

        if (res.status === 200 || res.status === 201) {
          sentCount += 1;
          continue;
        }

        // Giữ nguyên thứ tự FIFO khi gặp lỗi mạng / lỗi máy chủ / phiên đóng
        aborted = true;
        lastError = res.error;
        remainingAll.push(item);
      }

      await writeQueueToStorage(storage, queueKey, remainingAll);

      const remainingForFilter = remainingAll.filter((item) => matchQueueFilter(item, filter)).length;

      return {
        ok: !aborted,
        ...(lastError ? { error: lastError } : {}),
        sentCount,
        remainingCount: remainingForFilter,
        pendingCount: remainingForFilter,
      };
    });
  }

  async function updateQueuedStudent(resultId, newStudentId, metaPatch = null) {
    return runWithQueueLock(async () => {
      const all = await readQueueFromStorage(storage, queueKey);
      let updated = false;
      const next = all.map((item) => {
        if (item?.result?.id === resultId || item?.id === resultId) {
          updated = true;
          return {
            ...item,
            studentId: String(newStudentId || item.studentId),
            ...(metaPatch ? { meta: { ...(item.meta || {}), ...cloneSafe(metaPatch) } } : {}),
          };
        }
        return item;
      });
      if (updated) {
        await writeQueueToStorage(storage, queueKey, next);
      }
      return updated;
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
    getPendingCount,
    updateQueuedStudent,
    getToken: () => stationToken,
    setToken: (nextToken) => {
      stationToken = String(nextToken || "");
    },
    getSessionContext: () => (sessionContext ? cloneSafe(sessionContext) : null),
  };
}

export default createStationRemote;
