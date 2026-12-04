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

const SHA256_RE = /^[0-9a-f]{64}$/;
const SERVER_MATCHES = new Set([
  "server_record_match", "server_match_without_source_station",
  "server_match_without_receiving_station", "server_match_other_receiving_station",
]);

function reviewReceiptMatches(receipt, id, fingerprint) {
  if (receipt?.result_id !== id || receipt.fingerprint !== fingerprint || !SHA256_RE.test(fingerprint) ||
      typeof receipt.reviewed_at !== "string" || !Number.isFinite(Date.parse(receipt.reviewed_at))) return false;
  if (receipt.status === "confirmed_existing") return SERVER_MATCHES.has(receipt.verification);
  return ["accepted_late", "rejected"].includes(receipt.status) && receipt.verification === "teacher_attested";
}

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

function canonicalEnvelope(raw) {
  const item = {classId: raw?.classId, sessionId: raw?.sessionId ?? null, studentId: raw?.studentId ?? null,
    ...(typeof raw?.stationId === "string" && UUID_RE.test(raw.stationId) ? {stationId: raw.stationId} : {}), result: raw?.result};
  return JSON.stringify(item, function (key, value) {
    return value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map(k => [k, value[k]])) : value;
  });
}

async function envelopeDigest(item) {
  if (!globalThis.crypto?.subtle) throw new Error("digest_unavailable");
  const hash = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonicalEnvelope(item)));
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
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
  const reviewKey = `${queueKey}:reviews_v1`;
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

  async function getPendingQueue({ sessionId = null, classId = null } = {}) {
    return runWithQueueLock(async () => {
      try {
        const list = await readQueueFromStorage(storage, queueKey);
        const markers = await readReviewMarkers();
        const resolved = await resolvedIds(list, markers);
        return list.filter(item => matchQueueFilter(item, {sessionId, classId}) && !resolved.has(item));
      } catch { return null; }
    });
  }

  async function getPendingCount(filter = {}) {
    const list = await getPendingQueue(filter);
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
    sourceStationId = null,
  } = {}) {
    const id = ensureResultUuid(result?.id);
    const cleanResult = cloneSafe({ ...result, id });
    const effectiveSessionId = sessionId || sessionContext?.session?.id || null;
    const effectiveClassId = classId || sessionContext?.class?.id || null;

    return runWithQueueLock(async () => {
      let prevQueue, markers;
      try { prevQueue = await readQueueFromStorage(storage, queueKey); markers = await readReviewMarkers(); }
      catch { return { ok: false, queued: false, persisted: false, error: "storage_read_failed", id }; }
      const queue = cloneSafe(prevQueue);
      const existingIdx = queue.findIndex((item) => item?.result?.id === id);
      const entry = {
        id,
        sessionId: effectiveSessionId,
        classId: effectiveClassId,
        studentId: String(studentId || ""),
        isTest: Boolean(isTest),
        ...(sourceStationId ? { stationId: sourceStationId } : {}),
        result: cleanResult,
        ...(meta ? { meta: cloneSafe(meta) } : {}),
        ...(reconciliation ? { reconciliation: cloneSafe(reconciliation) } : {}),
        queuedAt: new Date().toISOString(),
      };

      if (markers.some(marker => marker.id === id)) {
        const originals = prevQueue.filter(item => String(item?.result?.id || "").toLowerCase() === id);
        if (!originals.length) return {ok:false, queued:false, persisted:false, error:"source_missing", id};
        const matches = originals.every(item => canonicalEnvelope(item) === canonicalEnvelope(entry));
        return {ok:false, queued:matches, persisted:matches, error:matches ? "review_held" : "result_id_conflict", id};
      }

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

  async function readReviewMarkers() {
    const markers = await readQueueFromStorage(storage, reviewKey);
    const ids = new Set();
    for (const marker of markers) {
      if (!marker || typeof marker.id !== "string" || !UUID_RE.test(marker.id) ||
          marker.id !== marker.id.toLowerCase() || typeof marker.fingerprint !== "string" || !marker.fingerprint ||
          !["accept", "reject"].includes(marker.decision) || ids.has(marker.id)) throw new Error("invalid_review_markers");
      ids.add(marker.id);
    }
    return markers;
  }

  async function resolvedIds(items, markers) {
    const resolved = new Set();
    for (const item of items) {
      const id = String(item?.result?.id || "").toLowerCase();
      const marker = markers.find(m => m.id === id);
      const receipt = marker?.receipt;
      if (!marker || !reviewReceiptMatches(receipt, id, marker.fingerprint) ||
          !SHA256_RE.test(marker.envelopeDigest || "")) continue;
      try { if (await envelopeDigest(item) === marker.envelopeDigest) resolved.add(item); } catch { /* remain pending */ }
    }
    return resolved;
  }

  // Review markers contain identifiers and disposition only, never the source payload or reason.
  async function reviewRecovery({ item, fingerprint, decision, call }) {
    const id = String(item?.result?.id || "").toLowerCase();
    if (!UUID_RE.test(id) || typeof fingerprint !== "string" || !SHA256_RE.test(fingerprint) ||
        !["accept", "reject"].includes(decision) || typeof call !== "function") return {ok:false, error:"invalid_review"};
    const prepared = await runWithQueueLock(async () => {
      try {
        const copies = await storage.getDurableCopiesForExport(queueKey);
        if (!copies?.ok || !Array.isArray(copies.copies) || copies.issues?.length) return {ok:false, error:"storage_read_failed"};
        let found = false;
        for (const copy of copies.copies) {
          if (!Array.isArray(copy.value)) return {ok:false, error:"storage_read_failed"};
          for (const raw of copy.value) if (String(raw?.result?.id || "").toLowerCase() === id) {
            found = true;
            if (canonicalEnvelope(raw) !== canonicalEnvelope(item)) return {ok:false, error:"result_id_conflict"};
          }
        }
        if (!found) return {ok:false, error:"source_missing"};
        const digest = await envelopeDigest(item);
        const markers = await readReviewMarkers();
        const previous = markers.find(m => m.id === id);
        if (previous && (previous.fingerprint !== fingerprint || previous.decision !== decision || previous.envelopeDigest !== digest)) return {ok:false, error:"review_conflict"};
        if (previous?.receipt) {
          const resolved = await resolvedIds([item], [previous]);
          return resolved.has(item) ? {ok:true, receipt:previous.receipt} : {ok:false, error:"invalid_receipt"};
        }
        if (!previous) {
          markers.push({id, fingerprint, decision, envelopeDigest:digest});
          if (!await writeQueueToStorage(storage, reviewKey, markers)) return {ok:false, error:"storage_write_failed"};
        }
        return {ready:true, digest};
      } catch { return {ok:false, error:"storage_read_failed"}; }
    });
    if (!prepared.ready) return prepared;
    let receipt;
    try { receipt = await call(); } catch (error) {
      const denials = ["review_window_expired", "review_not_eligible", "fingerprint_mismatch", "result_id_conflict", "assessment_required", "not_owner", "reason_required", "evidence_required"];
      return {ok:false, error:denials.includes(error?.reviewDenial) ? error.reviewDenial : "ack_unknown"};
    }
    if (!reviewReceiptMatches(receipt, id, fingerprint)) return {ok:false, error:"invalid_ack"};
    const clean = {result_id:id, fingerprint, status:receipt.status, verification:receipt.verification, reviewed_at:receipt.reviewed_at};
    return runWithQueueLock(async () => {
      try {
        const markers = await readReviewMarkers();
        const current = markers.find(m => m.id === id);
        if (!current || current.fingerprint !== fingerprint || current.decision !== decision || current.envelopeDigest !== prepared.digest) {
          return {ok:false, error:"review_conflict", serverAcknowledged:true};
        }
        if (current.receipt) {
          const resolved = await resolvedIds([item], [current]);
          return resolved.has(item) ? {ok:true, receipt:current.receipt} : {ok:false, error:"invalid_receipt", serverAcknowledged:true};
        }
        const next = markers.map(m => m.id === id ? {...m, receipt:clean} : m);
        if (!await writeQueueToStorage(storage, reviewKey, next)) return {ok:false, error:"receipt_write_failed", serverAcknowledged:true};
        return {ok:true, receipt:clean};
      } catch { return {ok:false, error:"storage_read_failed", serverAcknowledged:true}; }
    });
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

    const sourceStationId = effectiveSessionId === sessionContext?.session?.id
      ? sessionContext.stationId : null;

    if (!stationToken) {
      const queuedRes = await enqueueResult({
        sessionId: effectiveSessionId,
        studentId,
        isTest,
        result: cleanResult,
        classId: effectiveClassId,
        meta,
        sourceStationId,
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

    const attempt = await runWithQueueLock(async () => {
      let markers;
      try { markers = await readReviewMarkers(); }
      catch { return {blocked: "storage_read_failed"}; }
      if (markers.some(m => m.id === id.toLowerCase())) return {blocked: "review_held"};
      const res = await requestEndpoint("POST", "/results", {
        body: { ...(effectiveSessionId ? { sessionId: effectiveSessionId } : {}),
          studentId: String(studentId || ""), result: cleanResult,
          ...(captureMode === "live" ? { captureMode } : {}) }, requireAuth: true,
      });
      if (!confirmsResult(res, id)) return {res};
      try {
        const all = await readQueueFromStorage(storage, queueKey);
        const filtered = all.filter(item => !( (item?.result?.id === id || item?.id === id) &&
          item.sessionId === effectiveSessionId && item.studentId === String(studentId || "") &&
          JSON.stringify(item.result) === JSON.stringify(cleanResult)));
        const saved = filtered.length === all.length || await writeQueueToStorage(storage, queueKey, filtered);
        const active = saved ? filtered : all;
        const resolved = await resolvedIds(active, markers);
        return {res, pendingCount:active.filter(item => matchQueueFilter(item, {sessionId:effectiveSessionId,
          classId:effectiveSessionId ? null : effectiveClassId}) && !resolved.has(item)).length, queueError:saved ? null : "storage_write_failed"};
      } catch { return {res, queueError:"storage_read_failed"}; }
    });
    if (attempt.blocked) return {ok:false, queued:false, persisted:false, id, error:attempt.blocked};
    const res = attempt.res;
    const invalidAck = (res.status === 200 || res.status === 201) && !confirmsResult(res, id);
    if (confirmsResult(res, id)) return {ok:true, queued:false, persisted:true, duplicate:res.status === 200,
      status:res.status, id, data:res.data, pendingCount:attempt.pendingCount ?? null,
      ...(attempt.queueError ? {queueError:attempt.queueError} : {})};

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
        sourceStationId,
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
      let markers;
      try { markers = await readReviewMarkers(); }
      catch { return { ok: false, error: "storage_read_failed", sentCount: 0, remainingCount: null, pendingCount: null }; }
      if (all.length === 0) {
        return { ok: true, sentCount: 0, remainingCount: 0, pendingCount: 0 };
      }
      if (!stationToken) {
        const resolved = await resolvedIds(all, markers);
        const remainingForFilter = all.filter((item) => matchQueueFilter(item, filter) && !resolved.has(item)).length;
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
        if (!matchQueueFilter(item, filter) || aborted || item.reconciliation?.kind === "permanent" || markers.some(m => m.id === String(item?.result?.id || "").toLowerCase())) {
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

      const persisted = JSON.stringify(all) === JSON.stringify(remainingAll) || await writeQueueToStorage(storage, queueKey, remainingAll);
      const active = persisted ? remainingAll : all;
      const resolved = await resolvedIds(active, markers);
      const remainingForFilter = active.filter((item) => matchQueueFilter(item, filter) && !resolved.has(item)).length;
      const heldCount = active.filter(item => matchQueueFilter(item, filter) && !resolved.has(item) && markers.some(m => m.id === String(item?.result?.id || "").toLowerCase())).length;
      const quarantinedCount = active.filter((item) => matchQueueFilter(item, filter) && !resolved.has(item) && item.reconciliation?.kind === "permanent").length;
      return {
        ok: persisted && !aborted && quarantinedCount === 0 && heldCount === 0,
        ...(!persisted ? { error: "storage_write_failed" } : lastError ? { error: lastError } : heldCount ? {error:"review_held"} : {}),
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
      const issues = Array.isArray(read.issues) ? [...read.issues] : [];
      for (const copy of read.copies) {
        if (!["indexeddb", "localStorage"].includes(copy.source)) return { ok: false, error: "invalid_queue" };
        if (!Array.isArray(copy.value)) { issues.push({source: copy.source, error: "invalid_queue"}); continue; }
        const items = [];
        let excludedCount = 0;
        for (const item of copy.value) {
          if (!item || typeof item.classId !== "string" || !UUID_RE.test(item.classId)) { excludedCount++; continue; }
          if (item.classId.toLowerCase() !== classId.toLowerCase()) continue;
          if (!safeResult(item.result) || [item.sessionId, item.studentId].some(value => value != null && (typeof value !== "string" || !UUID_RE.test(value)))) { excludedCount++; continue; }
          items.push({
            classId: item.classId, sessionId: item.sessionId ?? null, studentId: item.studentId ?? null,
            ...(typeof item.stationId === "string" && UUID_RE.test(item.stationId) ? { stationId: item.stationId } : {}),
            result: cloneSafe(item.result),
          });
        }
        // Leave headroom for PostgreSQL JSONB's additional whitespace.
        if (items.length > 100 || encoder.encode(JSON.stringify(items)).length > 524288) {
          issues.push({ source: copy.source, error: "export_too_large" });
          continue;
        }
        copies.push({ source: copy.source, items, excludedCount });
      }
      if (!copies.length && issues.length === 1 && issues[0].error === "export_too_large") {
        return { ok: false, error: "export_too_large", issues };
      }
      return { ok: true, copies, issues };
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
    getPendingQueue,
    exportReconciliation,
    reviewRecovery,
    getReviewMarkers: () => runWithQueueLock(readReviewMarkers),
    getPendingCount,
    getToken: () => stationToken,
    setToken: (nextToken) => {
      stationToken = String(nextToken || "");
    },
    getSessionContext: () => (sessionContext ? cloneSafe(sessionContext) : null),
  };
}

export default createStationRemote;
