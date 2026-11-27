/**
 * Xử lý nghiệp vụ cho Edge Function `station` (Chế độ Trạm Đ1).
 * Hợp đồng: docs/plans/2026-11-26-backend-d1.md (mục Edge Function `station`).
 *
 * Bảo mật bắt buộc:
 * - Không bao giờ ghi log khoá `service_role`, mã QR hoặc mã trạm.
 * - Lớp dưới 18 tuổi (`under18 = true`): `displayName` luôn null, tên tạm bắt buộc dạng mã.
 * - Không lưu ảnh/video: từ chối `413 payload_too_large` nếu dữ liệu kết quả vượt 64 KB.
 */

import { validateStationResultRequest } from "./result-schema.ts";

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const MAX_RESULT_BYTES = 65536;
const ONLINE_WINDOW_MS = 30_000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UNDER18_CODE_RE = /^[A-Z]{1,4}-?\d{1,4}$/;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export interface RestResponse<T = unknown> {
  ok: boolean;
  status: number;
  data: T | null;
  errorCode: string | null;
  errorMessage: string | null;
}

export interface SupabaseRestClient {
  request<T = unknown>(
    method: string,
    path: string,
    options?: { body?: unknown; prefer?: string }
  ): Promise<RestResponse<T>>;
  rpc<T = unknown>(fnName: string, args: Record<string, unknown>): Promise<RestResponse<T>>;
}

interface ClassRow {
  id: string;
  name: string;
  kind: string;
  under18: boolean;
  assigned_module: string;
  assigned_level: number;
  assigned_prop: string | null;
}

interface SessionRow {
  id: string;
  class_id: string;
  kind: string;
  status: string;
  qr_expires_at?: string | null;
  classes?: ClassRow | ClassRow[] | null;
}

interface StationRow {
  id: string;
  class_session_id: string;
  number: number;
  current_student_id: string | null;
  pending_count: number;
  last_seen_at: string | null;
  closed_at: string | null;
  class_sessions?: SessionRow | SessionRow[] | null;
}

interface StudentRow {
  id: string;
  code: string;
  display_name: string | null;
  is_temp: boolean;
}

interface AuthenticatedStation {
  station: StationRow;
  session: SessionRow;
  cls: ClassRow;
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

export function emptyResponse(status = 204): Response {
  return new Response(null, {
    status,
    headers: { ...CORS_HEADERS },
  });
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = textEncoder.encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function generateStationToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function generateTempCode(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
  return `TMP-${hex}`;
}

function unwrapSingle<T>(val: T | T[] | null | undefined): T | null {
  if (Array.isArray(val)) {
    return val.length > 0 ? val[0] : null;
  }
  return val ?? null;
}

function extractBearerToken(req: Request): string {
  const header = req.headers.get("authorization") || req.headers.get("Authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : "";
}

export function createSupabaseRestClient(
  supabaseUrl: string,
  serviceRoleKey: string,
  fetchImpl: typeof fetch = fetch
): SupabaseRestClient {
  const base = supabaseUrl.replace(/\/+$/, "");

  async function request<T = unknown>(
    method: string,
    relPath: string,
    options: { body?: unknown; prefer?: string } = {}
  ): Promise<RestResponse<T>> {
    const headers: Record<string, string> = {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
    };
    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    if (options.prefer) {
      headers.Prefer = options.prefer;
    }

    const res = await fetchImpl(`${base}/rest/v1/${relPath}`, {
      method,
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });

    const text = await res.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }
    }

    if (!res.ok) {
      const errObj = (parsed && typeof parsed === "object" ? parsed : {}) as Record<string, unknown>;
      return {
        ok: false,
        status: res.status,
        data: null,
        errorCode: typeof errObj.code === "string" ? errObj.code : null,
        errorMessage: typeof errObj.message === "string" ? errObj.message : null,
      };
    }

    return {
      ok: true,
      status: res.status,
      data: parsed as T,
      errorCode: null,
      errorMessage: null,
    };
  }

  return {
    request,
    rpc<T = unknown>(fnName: string, args: Record<string, unknown>) {
      return request<T>("POST", `rpc/${fnName}`, { body: args });
    },
  };
}

async function readJsonBody(req: Request): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false }> {
  try {
    const raw = await req.text();
    if (!raw.trim()) {
      return { ok: true, data: {} };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false };
  }
}

async function authenticateStation(
  req: Request,
  db: SupabaseRestClient
): Promise<{ ok: true; auth: AuthenticatedStation } | { ok: false; response: Response }> {
  const token = extractBearerToken(req);
  if (!token) {
    return { ok: false, response: jsonResponse({ error: "station_closed" }, 401) };
  }

  const tokenHash = await sha256Hex(token);
  const select = [
    "id",
    "class_session_id",
    "number",
    "current_student_id",
    "pending_count",
    "last_seen_at",
    "closed_at",
    "class_sessions(id,class_id,kind,status,classes(id,name,kind,under18,assigned_module,assigned_level,assigned_prop))",
  ].join(",");

  const lookup = await db.request<StationRow[]>(
    "GET",
    `stations?token_hash=eq.${encodeURIComponent(tokenHash)}&select=${encodeURIComponent(select)}&limit=1`
  );

  if (!lookup.ok || !Array.isArray(lookup.data) || lookup.data.length === 0) {
    return { ok: false, response: jsonResponse({ error: "station_closed" }, 401) };
  }

  const station = lookup.data[0];
  const session = unwrapSingle(station.class_sessions);
  const cls = unwrapSingle(session?.classes);

  if (
    station.closed_at !== null ||
    !session ||
    !cls ||
    session.status !== "dang-dien-ra"
  ) {
    return { ok: false, response: jsonResponse({ error: "station_closed" }, 401) };
  }

  return {
    ok: true,
    auth: { station, session, cls },
  };
}

/**
 * POST /station/open
 * Đổi mã QR lấy mã trạm 32 byte ngẫu nhiên (chỉ lưu SHA-256).
 */
export async function handleOpen(req: Request, db: SupabaseRestClient): Promise<Response> {
  const parsed = await readJsonBody(req);
  if (!parsed.ok) {
    return jsonResponse({ error: "invalid_json" }, 400);
  }

  const rawQr = typeof parsed.data.qrToken === "string" ? parsed.data.qrToken.trim() : "";
  if (!rawQr) {
    return jsonResponse({ error: "qr_invalid" }, 404);
  }

  const qrHash = await sha256Hex(rawQr);
  const select = [
    "id",
    "class_id",
    "kind",
    "status",
    "qr_expires_at",
    "classes(id,name,kind,under18,assigned_module,assigned_level,assigned_prop)",
  ].join(",");

  const sessionRes = await db.request<SessionRow[]>(
    "GET",
    `class_sessions?qr_token_hash=eq.${encodeURIComponent(qrHash)}&select=${encodeURIComponent(select)}&limit=1`
  );

  if (!sessionRes.ok) {
    return jsonResponse({ error: "db_error" }, 500);
  }

  const session = Array.isArray(sessionRes.data) && sessionRes.data.length > 0 ? sessionRes.data[0] : null;
  const cls = unwrapSingle(session?.classes);
  if (!session || !cls) {
    return jsonResponse({ error: "qr_invalid" }, 404);
  }

  const expiresMs = session.qr_expires_at ? Date.parse(session.qr_expires_at) : NaN;
  if (session.status !== "dang-dien-ra" || !Number.isFinite(expiresMs) || expiresMs <= Date.now()) {
    return jsonResponse({ error: "qr_expired" }, 410);
  }

  const stationNumber = Number(parsed.data.stationNumber);
  if (!Number.isInteger(stationNumber) || stationNumber < 1 || stationNumber > 6) {
    return jsonResponse({ error: "invalid_station_number" }, 400);
  }

  const stationToken = generateStationToken();
  const tokenHash = await sha256Hex(stationToken);
  const nowIso = new Date().toISOString();

  const insertRes = await db.request<StationRow[]>("POST", "stations", {
    body: {
      class_session_id: session.id,
      number: stationNumber,
      token_hash: tokenHash,
      last_seen_at: nowIso,
    },
    prefer: "return=representation",
  });

  if (!insertRes.ok) {
    if (insertRes.status === 409 || insertRes.errorCode === "23505") {
      return jsonResponse({ error: "station_taken" }, 409);
    }
    return jsonResponse({ error: "station_open_failed" }, 500);
  }

  const createdStation = Array.isArray(insertRes.data) ? insertRes.data[0] : null;
  if (!createdStation) {
    return jsonResponse({ error: "station_open_failed" }, 500);
  }

  return jsonResponse(
    {
      stationToken,
      stationId: createdStation.id,
      class: {
        id: cls.id,
        name: cls.name,
        kind: cls.kind,
        under18: Boolean(cls.under18),
      },
      session: {
        id: session.id,
        kind: session.kind,
      },
      assignment: {
        module: cls.assigned_module,
        level: cls.assigned_level,
        prop: cls.assigned_prop ?? null,
      },
    },
    200
  );
}

/**
 * GET /station/roster
 * Danh sách học viên của lớp (merged_into is null), lớp under18 luôn trả displayName: null.
 */
export async function handleRoster(req: Request, db: SupabaseRestClient): Promise<Response> {
  const check = await authenticateStation(req, db);
  if (!check.ok) {
    return check.response;
  }
  const { station, session, cls } = check.auth;
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  // Cập nhật last_seen_at cho trạm gọi cùng lúc truy vấn danh sách
  const [studentsRes, resultsRes, otherStationsRes] = await Promise.all([
    db.request<StudentRow[]>(
      "GET",
      `students?class_id=eq.${encodeURIComponent(cls.id)}&merged_into=is.null&select=id,code,display_name,is_temp&order=is_temp.asc,code.asc`
    ),
    db.request<Array<{ student_id: string }>>(
      "GET",
      `turn_results?class_session_id=eq.${encodeURIComponent(session.id)}&select=student_id`
    ),
    db.request<Array<{ id: string; number: number; current_student_id: string | null; last_seen_at: string | null }>>(
      "GET",
      `stations?class_session_id=eq.${encodeURIComponent(session.id)}&closed_at=is.null&id=neq.${encodeURIComponent(station.id)}&select=id,number,current_student_id,last_seen_at`
    ),
    db.request("PATCH", `stations?id=eq.${encodeURIComponent(station.id)}`, {
      body: { last_seen_at: nowIso },
      prefer: "return=minimal",
    }),
  ]);

  if (!studentsRes.ok || !resultsRes.ok || !otherStationsRes.ok) {
    return jsonResponse({ error: "roster_query_failed" }, 500);
  }

  const studentRows = Array.isArray(studentsRes.data) ? studentsRes.data : [];
  const doneSet = new Set(
    (Array.isArray(resultsRes.data) ? resultsRes.data : []).map((r) => r.student_id)
  );

  const busyMap = new Map<string, number>();
  for (const other of Array.isArray(otherStationsRes.data) ? otherStationsRes.data : []) {
    if (!other.current_student_id || !other.last_seen_at) {
      continue;
    }
    const seenMs = Date.parse(other.last_seen_at);
    if (Number.isFinite(seenMs) && nowMs - seenMs <= ONLINE_WINDOW_MS) {
      busyMap.set(other.current_student_id, other.number);
    }
  }

  const consentChecks = await Promise.all(
    studentRows.map((s) => db.rpc<boolean>("has_research_consent", { student_id: s.id }))
  );

  const students = studentRows.map((s, idx) => ({
    id: s.id,
    code: s.code,
    displayName: cls.under18 ? null : s.display_name ?? null,
    done: doneSet.has(s.id),
    consent: Boolean(consentChecks[idx]?.ok && consentChecks[idx]?.data),
    busyAtStation: busyMap.get(s.id) ?? null,
  }));

  return jsonResponse({ students }, 200);
}

/**
 * POST /station/heartbeat
 * Cập nhật học viên đang tập, số kết quả chờ gửi và last_seen_at.
 */
export async function handleHeartbeat(req: Request, db: SupabaseRestClient): Promise<Response> {
  const check = await authenticateStation(req, db);
  if (!check.ok) {
    return check.response;
  }
  const { station, cls } = check.auth;

  const parsed = await readJsonBody(req);
  if (!parsed.ok) {
    return jsonResponse({ error: "invalid_json" }, 400);
  }

  let currentStudentId: string | null = null;
  if (parsed.data.currentStudentId !== null && parsed.data.currentStudentId !== undefined && parsed.data.currentStudentId !== "") {
    if (typeof parsed.data.currentStudentId !== "string" || !UUID_RE.test(parsed.data.currentStudentId.trim())) {
      return jsonResponse({ error: "invalid_student_id" }, 400);
    }
    const candidateId = parsed.data.currentStudentId.trim();
    const stuCheck = await db.request<Array<{ id: string }>>(
      "GET",
      `students?id=eq.${encodeURIComponent(candidateId)}&class_id=eq.${encodeURIComponent(cls.id)}&select=id&limit=1`
    );
    if (!stuCheck.ok || !Array.isArray(stuCheck.data) || stuCheck.data.length === 0) {
      return jsonResponse({ error: "invalid_student_id" }, 400);
    }
    currentStudentId = candidateId;
  }

  const rawPending = Number(parsed.data.pendingCount ?? 0);
  const pendingCount = Number.isFinite(rawPending) ? Math.max(0, Math.floor(rawPending)) : 0;

  const patchRes = await db.request("PATCH", `stations?id=eq.${encodeURIComponent(station.id)}`, {
    body: {
      current_student_id: currentStudentId,
      pending_count: pendingCount,
      last_seen_at: new Date().toISOString(),
    },
    prefer: "return=minimal",
  });

  if (!patchRes.ok) {
    return jsonResponse({ error: "heartbeat_failed" }, 500);
  }

  return emptyResponse(204);
}

/**
 * POST /station/temp-students
 * Tạo học viên tạm. Lớp dưới 18 bắt buộc dạng mã ^[A-Z]{1,4}-?\d{1,4}$ và display_name = null.
 */
export async function handleTempStudents(req: Request, db: SupabaseRestClient): Promise<Response> {
  const check = await authenticateStation(req, db);
  if (!check.ok) {
    return check.response;
  }
  const { station, cls } = check.auth;

  const parsed = await readJsonBody(req);
  if (!parsed.ok) {
    return jsonResponse({ error: "invalid_json" }, 400);
  }

  const label = typeof parsed.data.label === "string" ? parsed.data.label.trim() : "";

  if (cls.under18) {
    if (!UNDER18_CODE_RE.test(label)) {
      return jsonResponse({ error: "under18_code_only" }, 422);
    }

    const insertRes = await db.request<StudentRow[]>("POST", "students", {
      body: {
        class_id: cls.id,
        code: label,
        display_name: null,
        is_temp: true,
      },
      prefer: "return=representation",
    });

    if (!insertRes.ok) {
      if (insertRes.status === 409 || insertRes.errorCode === "23505") {
        return jsonResponse({ error: "student_code_taken" }, 409);
      }
      if (insertRes.errorMessage?.includes("under18_name_forbidden")) {
        return jsonResponse({ error: "under18_code_only" }, 422);
      }
      return jsonResponse({ error: "temp_student_failed" }, 500);
    }

    const created = Array.isArray(insertRes.data) ? insertRes.data[0] : null;
    if (!created) {
      return jsonResponse({ error: "temp_student_failed" }, 500);
    }

    await db.request("PATCH", `stations?id=eq.${encodeURIComponent(station.id)}`, {
      body: { last_seen_at: new Date().toISOString() },
      prefer: "return=minimal",
    });

    return jsonResponse(
      {
        student: {
          id: created.id,
          code: created.code,
          displayName: null,
          isTemp: true,
          done: false,
          consent: false,
          busyAtStation: null,
        },
      },
      201
    );
  }

  if (!label) {
    return jsonResponse({ error: "invalid_label" }, 400);
  }

  let created: StudentRow | null = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateTempCode();
    const insertRes = await db.request<StudentRow[]>("POST", "students", {
      body: {
        class_id: cls.id,
        code,
        display_name: label,
        is_temp: true,
      },
      prefer: "return=representation",
    });

    if (insertRes.ok && Array.isArray(insertRes.data) && insertRes.data[0]) {
      created = insertRes.data[0];
      break;
    }
    if (insertRes.status !== 409 && insertRes.errorCode !== "23505") {
      return jsonResponse({ error: "temp_student_failed" }, 500);
    }
  }

  if (!created) {
    return jsonResponse({ error: "temp_student_failed" }, 500);
  }

  await db.request("PATCH", `stations?id=eq.${encodeURIComponent(station.id)}`, {
    body: { last_seen_at: new Date().toISOString() },
    prefer: "return=minimal",
  });

  return jsonResponse(
    {
      student: {
        id: created.id,
        code: created.code,
        displayName: created.display_name ?? null,
        isTemp: true,
        done: false,
        consent: false,
        busyAtStation: null,
      },
    },
    201
  );
}

async function readBodyBytesWithLimit(
  req: Request,
  maxBytes: number
): Promise<{ ok: true; bytes: Uint8Array } | { ok: false; tooLarge: boolean }> {
  if (!req.body) {
    return { ok: true, bytes: new Uint8Array(0) };
  }
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      if (!(value instanceof Uint8Array) || value.byteLength === 0) {
        continue;
      }
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, tooLarge: true };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, tooLarge: false };
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // Bỏ qua lỗi nhả lock sau khi cancel
    }
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.byteLength;
  }
  return { ok: true, bytes: merged };
}

interface RecordStationResultRpcRow {
  id: string;
  duplicate: boolean;
  include_in_research: boolean;
}

/**
 * POST /station/results
 * Nhận SessionResult (tối đa 64 KiB), kiểm tra sessionId + schema sâu mọi cấp,
 * ghi nguyên tử qua RPC record_station_result (khóa buổi FOR SHARE chống race đóng buổi),
 * đối chiếu buổi + học viên khi trùng UUID (idempotent 200 vs 201 vs 409).
 */
export async function handleResults(req: Request, db: SupabaseRestClient): Promise<Response> {
  const check = await authenticateStation(req, db);
  if (!check.ok) {
    return check.response;
  }
  const { station, session } = check.auth;

  const contentLengthHeader = req.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredSize = Number(contentLengthHeader);
    if (Number.isFinite(declaredSize) && declaredSize > MAX_RESULT_BYTES) {
      await req.body?.cancel().catch(() => {});
      return jsonResponse({ error: "payload_too_large" }, 413);
    }
  }

  const bodyRead = await readBodyBytesWithLimit(req, MAX_RESULT_BYTES);
  if (!bodyRead.ok) {
    if (bodyRead.tooLarge) {
      return jsonResponse({ error: "payload_too_large" }, 413);
    }
    return jsonResponse({ error: "invalid_json" }, 400);
  }

  let parsedRaw: unknown;
  try {
    const rawText = textDecoder.decode(bodyRead.bytes);
    parsedRaw = JSON.parse(rawText);
  } catch {
    return jsonResponse({ error: "invalid_json" }, 400);
  }

  const validated = validateStationResultRequest(parsedRaw);
  if (!validated.ok) {
    return jsonResponse({ error: validated.error }, validated.status);
  }

  const {
    sessionId,
    studentId,
    resultId,
    module: moduleVal,
    level: levelVal,
    outcome: outcomeVal,
    recordedAt,
    resultObj,
    payload,
  } = validated.value;

  const resultBytes = textEncoder.encode(JSON.stringify(resultObj)).byteLength;
  if (resultBytes > MAX_RESULT_BYTES || textEncoder.encode(JSON.stringify(payload)).byteLength > MAX_RESULT_BYTES) {
    return jsonResponse({ error: "payload_too_large" }, 413);
  }

  if (sessionId !== session.id.toLowerCase()) {
    return jsonResponse({ error: "session_mismatch" }, 409);
  }

  // Toàn bộ bước khóa buổi + khóa học viên + đọc consent ở READ COMMITTED + khóa trạm + chèn nằm trong 1 giao dịch RPC
  const recordRes = await db.rpc<RecordStationResultRpcRow | RecordStationResultRpcRow[]>(
    "record_station_result",
    {
      p_result_id: resultId,
      p_session_id: session.id,
      p_station_id: station.id,
      p_student_id: studentId,
      p_module: moduleVal,
      p_level: levelVal,
      p_outcome: outcomeVal,
      p_recorded_at: recordedAt,
      p_payload: payload,
    }
  );

  if (!recordRes.ok) {
    const errMsg = recordRes.errorMessage || "";
    if (errMsg.includes("station_closed")) {
      return jsonResponse({ error: "station_closed" }, 401);
    }
    if (errMsg.includes("student_not_found")) {
      return jsonResponse({ error: "student_not_found" }, 404);
    }
    if (recordRes.errorCode === "23505" || errMsg.includes("result_id_conflict")) {
      return jsonResponse({ error: "result_id_conflict" }, 409);
    }
    if (recordRes.errorCode === "23514") {
      return jsonResponse({ error: "payload_too_large" }, 413);
    }
    return jsonResponse({ error: "result_insert_failed" }, 500);
  }

  const rpcRow = unwrapSingle(recordRes.data);
  if (!rpcRow || typeof rpcRow !== "object") {
    return jsonResponse({ error: "result_insert_failed" }, 500);
  }

  const savedId = typeof rpcRow.id === "string" ? rpcRow.id : resultId;
  const savedInclude = Boolean(rpcRow.include_in_research);

  if (rpcRow.duplicate === true) {
    return jsonResponse(
      {
        id: savedId,
        duplicate: true,
        includeInResearch: savedInclude,
      },
      200
    );
  }

  return jsonResponse({ id: savedId, includeInResearch: savedInclude }, 201);
}

/**
 * POST /station/close
 * Đóng trạm: đặt closed_at = now(), current_student_id = null, trả 204.
 */
export async function handleClose(req: Request, db: SupabaseRestClient): Promise<Response> {
  const check = await authenticateStation(req, db);
  if (!check.ok) {
    return check.response;
  }
  const { station } = check.auth;

  const patchRes = await db.request("PATCH", `stations?id=eq.${encodeURIComponent(station.id)}`, {
    body: {
      closed_at: new Date().toISOString(),
      current_student_id: null,
    },
    prefer: "return=minimal",
  });

  if (!patchRes.ok) {
    return jsonResponse({ error: "close_failed" }, 500);
  }

  return emptyResponse(204);
}
