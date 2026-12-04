import test from "node:test";
import assert from "node:assert/strict";
import { handleHeartbeat, handleOpen, handleResults, handleRoster, sha256Hex } from "../../../supabase/functions/station/handlers.ts";

const STATION_TOKEN = "tok_station_unit_test_000000000000000001";
const CLASS_ID = "30000000-0000-4000-8000-000000000001";
const SESSION_ID = "50000000-0000-4000-8000-000000000001";
const OTHER_SESSION_ID = "50000000-0000-4000-8000-000000000099";
const STATION_ID = "60000000-0000-4000-8000-000000000001";
const STUDENT_A = "40000000-0000-4000-8000-000000000001";
const STUDENT_B = "40000000-0000-4000-8000-000000000002";
const RESULT_ID = "70000000-0000-4000-8000-000000000001";

test("mở trạm gửi hash vào một RPC và giữ mã trạm thô trong phản hồi", async () => {
  const dbData = {
    station_id: STATION_ID,
    class: { id: CLASS_ID, name: "Lớp mẫu", kind: "thuong", under18: false },
    session: { id: SESSION_ID, kind: "tap" },
    assignment: { module: "cpr", level: 1, prop: null },
  };
  const calls = [];
  const db = {
    request() { assert.fail("open must use only the atomic RPC"); },
    async rpc(name, args) {
      calls.push([name, args]);
      return { ok: true, data: dbData };
    },
  };
  const response = await handleOpen(new Request("http://localhost/station/open", {
    method: "POST",
    body: JSON.stringify({ qrToken: "sample-qr", stationNumber: 2 }),
  }), db);
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.stationId, STATION_ID);
  assert.deepEqual(payload.class, dbData.class);
  assert.deepEqual(payload.session, dbData.session);
  assert.deepEqual(payload.assignment, dbData.assignment);
  assert.deepEqual(calls, [["open_station_atomic", {
    p_qr_token_hash: await sha256Hex("sample-qr"),
    p_station_number: 2,
    p_token_hash: await sha256Hex(payload.stationToken),
  }]]);
});

test("roster xác thực token và tải danh sách qua đúng một RPC", async () => {
  const expected = {
    students: [{ id: STUDENT_A, code: "HS-01", displayName: null, done: true, consent: true, busyAtStation: 2 }],
  };
  const calls = [];
  const db = {
    request() { assert.fail("roster must use only the batch RPC"); },
    async rpc(name, args) {
      calls.push([name, args]);
      return { ok: true, data: expected };
    },
  };
  const makeRequest = (token) => new Request("http://localhost/station/roster", {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  assert.equal((await handleRoster(makeRequest(), db)).status, 401);
  const response = await handleRoster(makeRequest(STATION_TOKEN), db);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), expected);
  assert.deepEqual(calls, [["station_roster_view", { p_token_hash: await sha256Hex(STATION_TOKEN) }]]);
  assert.equal((await handleRoster(makeRequest(STATION_TOKEN), {
    ...db, rpc: async () => ({ ok: true, data: null }),
  })).status, 401);
  assert.equal((await handleRoster(makeRequest(STATION_TOKEN), {
    ...db, rpc: async () => ({ ok: false }),
  })).status, 500);
});

function buildValidSessionResult(overrides = {}) {
  return {
    id: RESULT_ID,
    module: "cpr",
    variant: "duoi-nuoc",
    level: 2,
    skillId: null,
    prop: "bup-be",
    timestamp: "2026-11-26T08:00:00.000Z",
    durationSec: 120,
    outcome: "pass",
    interruptionReason: null,
    score: null,
    steps: [
      { id: "kiem-tra-phan-ung", label: "Kiểm tra phản ứng", status: "unscored" },
      { id: "ep-tim-30-2", label: "Ép tim 30 : 2, 5 chu kỳ", status: "ok" },
    ],
    metrics: {
      meanRateBpm: 112,
      inTargetPct: 88,
      longestPauseSec: 3,
      handsOffCount: 0,
      depth: "chưa đo",
    },
    dangerErrors: [],
    timeline: [{ atSec: 0, label: "Bắt đầu", severity: "info" }],
    fps: { avg: 15, min: 14, throttled: false },
    comparisonText: null,
    unlockedLevel: null,
    recommendedSkill: null,
    ...overrides,
  };
}

async function createMockStationDb({
  sessionKind = "tap",
  classKind = "thi-diem-can-thiep",
  consent = true,
  onRecordRpc = null,
} = {}) {
  const expectedHash = await sha256Hex(STATION_TOKEN);
  const calls = [];

  const db = {
    calls,
    async request(method, path, options = {}) {
      calls.push({ kind: "rest", method, path, body: options.body });

      if (method === "GET" && path.startsWith("stations?token_hash=eq.")) {
        if (!path.includes(encodeURIComponent(expectedHash))) {
          return { ok: true, status: 200, data: [], errorCode: null, errorMessage: null };
        }
        return {
          ok: true,
          status: 200,
          data: [
            {
              id: STATION_ID,
              class_session_id: SESSION_ID,
              number: 2,
              current_student_id: STUDENT_A,
              pending_count: 0,
              last_seen_at: "2026-11-26T08:00:00.000Z",
              closed_at: null,
              class_sessions: {
                id: SESSION_ID,
                class_id: CLASS_ID,
                kind: sessionKind,
                status: "dang-dien-ra",
                classes: {
                  id: CLASS_ID,
                  name: "CTĐ-07",
                  kind: classKind,
                  under18: false,
                  assigned_module: "cpr",
                  assigned_level: 2,
                  assigned_prop: "bup-be",
                },
              },
            },
          ],
          errorCode: null,
          errorMessage: null,
        };
      }

      // Ở Đ2A, handleResults không được gọi rời GET students / GET turn_results / POST turn_results / PATCH stations
      return {
        ok: false,
        status: 500,
        data: null,
        errorCode: "forbidden_direct_rest_in_d2a",
        errorMessage: `Unexpected REST call in handleResults: ${method} ${path}`,
      };
    },

    async rpc(fnName, args) {
      calls.push({ kind: "rpc", fnName, args });
      if (fnName === "has_research_consent") {
        // Ở Đ2B, handleResults không được gọi rời has_research_consent ngoài giao dịch ghi
        return {
          ok: false,
          status: 500,
          data: null,
          errorCode: "forbidden_separate_consent_rpc_in_d2b",
          errorMessage: "has_research_consent must be evaluated inside record_station_result",
        };
      }
      if (fnName === "record_station_result") {
        if (typeof onRecordRpc === "function") {
          return onRecordRpc(args);
        }
        return {
          ok: true,
          status: 200,
          data: {
            id: args.p_result_id,
            duplicate: false,
            include_in_research: args.p_live_capture && classKind !== "thuong" && Boolean(consent),
          },
          errorCode: null,
          errorMessage: null,
        };
      }
      return { ok: false, status: 404, data: null, errorCode: "not_found", errorMessage: fnName };
    },
  };

  return db;
}

function makeJsonRequest(bodyObj) {
  return new Request("http://127.0.0.1:54321/functions/v1/station/results", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${STATION_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(bodyObj),
  });
}

test("heartbeat gửi tham chiếu học viên và cập nhật trạm trong cùng RPC", async () => {
  const db = await createMockStationDb();
  const rpcCalls = [];
  db.rpc = async (name, args) => {
    rpcCalls.push([name, args]);
    return { ok: true, data: null };
  };
  const saved = await handleHeartbeat(makeJsonRequest({ currentStudentId: STUDENT_A, pendingCount: 2 }), db);
  assert.equal(saved.status, 204);
  assert.deepEqual(rpcCalls, [["station_heartbeat_atomic", {
    p_session_id: SESSION_ID, p_station_id: STATION_ID,
    p_student_id: STUDENT_A, p_pending_count: 2,
  }]]);
  assert.equal(db.calls.length, 1);

  for (const [errorMessage, status] of [["invalid_student_id", 400], ["station_closed", 401]]) {
    db.rpc = async () => ({ ok: false, errorMessage });
    assert.equal((await handleHeartbeat(makeJsonRequest({ currentStudentId: STUDENT_A }), db)).status, status);
  }
});

test("stream > 64 KiB không có Content-Length bị cắt ngay tại trần 64 KiB và trả 413 payload_too_large", async () => {
  const db = await createMockStationDb();
  let pulledChunks = 0;
  const chunk = new Uint8Array(32_768).fill(65);

  const stream = new ReadableStream({
    pull(controller) {
      pulledChunks += 1;
      if (pulledChunks <= 10) {
        controller.enqueue(chunk);
      } else {
        controller.close();
      }
    },
  });

  const req = new Request("http://127.0.0.1:54321/functions/v1/station/results", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${STATION_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: stream,
    duplex: "half",
  });

  const res = await handleResults(req, db);
  assert.equal(res.status, 413);
  assert.deepEqual(await res.json(), { error: "payload_too_large" });
  assert.ok(pulledChunks <= 4);
});

test("từ chối khóa lạ ở mọi cấp (envelope & nested metrics) và chuỗi nhãn > 256 ký tự với 400", async () => {
  const db = await createMockStationDb();

  const nestedExtraRes = await handleResults(
    makeJsonRequest({
      sessionId: SESSION_ID,
      studentId: STUDENT_A,
      result: buildValidSessionResult({
        metrics: {
          meanRateBpm: 110,
          inTargetPct: 85,
          longestPauseSec: 2,
          handsOffCount: 0,
          depth: "chưa đo",
          snapshot: "data:image/png;base64,iVBORw0KGgo=",
        },
      }),
    }),
    db
  );
  assert.equal(nestedExtraRes.status, 400);
  assert.equal((await nestedExtraRes.json()).error, "invalid_result");

  const envelopeExtraRes = await handleResults(
    makeJsonRequest({
      sessionId: SESSION_ID,
      studentId: STUDENT_A,
      extraTopKey: "unexpected",
      result: buildValidSessionResult(),
    }),
    db
  );
  assert.equal(envelopeExtraRes.status, 400);

  const longLabelRes = await handleResults(
    makeJsonRequest({
      sessionId: SESSION_ID,
      studentId: STUDENT_A,
      result: buildValidSessionResult({
        steps: [{ id: "ep-tim-30-2", label: "A".repeat(257), status: "ok" }],
      }),
    }),
    db
  );
  assert.equal(longLabelRes.status, 400);
  assert.equal((await longLabelRes.json()).error, "invalid_result");
});

test("chấp nhận các chỉ số nullable và ghi nguyên tử qua RPC record_station_result (không gọi rời POST turn_results / PATCH stations)", async () => {
  const db = await createMockStationDb({ sessionKind: "tap" });
  const res = await handleResults(
    makeJsonRequest({
      sessionId: SESSION_ID,
      studentId: STUDENT_A,
      captureMode: "live",
      isTest: true, // gửi sai cờ để xác nhận Edge không truyền isTest của client
      result: buildValidSessionResult({
        outcome: "interrupted",
        interruptionReason: "Có cuộc gọi đến",
        metrics: {
          meanRateBpm: null,
          inTargetPct: null,
          longestPauseSec: null,
          handsOffCount: 0,
          depth: "chưa đo",
        },
        fps: { avg: null, min: null, throttled: false },
      }),
    }),
    db
  );
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), {
    id: RESULT_ID,
    includeInResearch: false,
  });

  const restCallsAfterAuth = db.calls.filter(
    (c) => c.kind === "rest" && !c.path.startsWith("stations?token_hash=eq.")
  );
  assert.equal(restCallsAfterAuth.length, 0, "Không được gọi rời REST bảng sau bước xác thực trạm");

  const consentRpcCalls = db.calls.filter(
    (c) => c.kind === "rpc" && c.fnName === "has_research_consent"
  );
  assert.equal(
    consentRpcCalls.length,
    0,
    "Đ2B không được gọi rời has_research_consent ở Edge Function ngoài giao dịch ghi"
  );

  const recordRpc = db.calls.find((c) => c.kind === "rpc" && c.fnName === "record_station_result");
  assert.ok(recordRpc, "Phải gọi RPC record_station_result");
  assert.deepEqual(
    Object.keys(recordRpc.args).sort(),
    [
      "p_level",
      "p_live_capture",
      "p_module",
      "p_outcome",
      "p_payload",
      "p_recorded_at",
      "p_result_id",
      "p_session_id",
      "p_station_id",
      "p_student_id",
    ],
    "RPC nhận nguồn ghi trực tiếp, còn quyền nghiên cứu do database quyết định"
  );
  assert.equal(recordRpc.args.p_live_capture, false);
  assert.equal(recordRpc.args.p_result_id, RESULT_ID);
  assert.equal(recordRpc.args.p_session_id, SESSION_ID);
  assert.equal(recordRpc.args.p_station_id, STATION_ID);
  assert.equal(recordRpc.args.p_student_id, STUDENT_A);
  assert.equal(recordRpc.args.p_module, "cpr");
  assert.equal(recordRpc.args.p_level, 2);
  assert.equal(recordRpc.args.p_outcome, "interrupted");
  assert.equal("p_include_in_research" in recordRpc.args, false);
  assert.equal("is_test" in recordRpc.args, false, "RPC tự suy is_test từ class_sessions.kind trong DB");
  assert.equal("id" in recordRpc.args.p_payload, false);
  assert.equal(recordRpc.args.p_payload.metrics.depth, "chưa đo");
});

test("lượt đồng bộ cũ thiếu nguồn ghi chỉ dùng cho luyện tập", async () => {
  const db = await createMockStationDb();
  const body = { sessionId: SESSION_ID, studentId: STUDENT_A, result: buildValidSessionResult() };
  const accepted = await handleResults(makeJsonRequest(body), db);
  assert.equal(accepted.status, 201);
  assert.equal((await accepted.json()).includeInResearch, false);
  assert.equal(db.calls.find((c) => c.fnName === "record_station_result").args.p_live_capture, false);
  assert.equal((await handleResults(makeJsonRequest({ ...body, captureMode: true }), db)).status, 400);
});

test("kiểm tra sessionId: thiếu trả 400 invalid_session_id, khác buổi của trạm trả 409 session_mismatch", async () => {
  const db = await createMockStationDb();

  const missingSessionRes = await handleResults(
    makeJsonRequest({
      studentId: STUDENT_A,
      result: buildValidSessionResult(),
    }),
    db
  );
  assert.equal(missingSessionRes.status, 400);
  assert.equal((await missingSessionRes.json()).error, "invalid_session_id");

  const mismatchRes = await handleResults(
    makeJsonRequest({
      sessionId: OTHER_SESSION_ID,
      studentId: STUDENT_A,
      result: buildValidSessionResult(),
    }),
    db
  );
  assert.equal(mismatchRes.status, 409);
  assert.equal((await mismatchRes.json()).error, "session_mismatch");
});

test("ánh xạ đầy đủ kết quả và mã lỗi từ RPC record_station_result: duplicate->200, station_closed->401, student_not_found->404, 23505->409, 23514->413", async () => {
  // 1. duplicate: true -> 200 kèm includeInResearch thật từ DB (kể cả khác giá trị vừa tính ở Edge)
  const dbDup = await createMockStationDb({
    consent: true,
    onRecordRpc: (args) => ({
      ok: true,
      status: 200,
      data: { id: args.p_result_id, duplicate: true, include_in_research: false },
      errorCode: null,
      errorMessage: null,
    }),
  });
  const dupRes = await handleResults(
    makeJsonRequest({ sessionId: SESSION_ID, studentId: STUDENT_A, result: buildValidSessionResult() }),
    dbDup
  );
  assert.equal(dupRes.status, 200);
  assert.deepEqual(await dupRes.json(), {
    id: RESULT_ID,
    duplicate: true,
    includeInResearch: false,
  });

  // 2. end_class_session đóng buổi xen giữa xác thực và ghi -> RPC ném station_closed -> 401 station_closed
  const dbClosed = await createMockStationDb({
    onRecordRpc: () => ({
      ok: false,
      status: 400,
      data: null,
      errorCode: "P0001",
      errorMessage: "station_closed",
    }),
  });
  const closedRes = await handleResults(
    makeJsonRequest({ sessionId: SESSION_ID, studentId: STUDENT_A, result: buildValidSessionResult() }),
    dbClosed
  );
  assert.equal(closedRes.status, 401);
  assert.deepEqual(await closedRes.json(), { error: "station_closed" });

  // 3. student_not_found -> 404
  const dbMissingStu = await createMockStationDb({
    onRecordRpc: () => ({
      ok: false,
      status: 400,
      data: null,
      errorCode: "P0001",
      errorMessage: "student_not_found",
    }),
  });
  const stuRes = await handleResults(
    makeJsonRequest({ sessionId: SESSION_ID, studentId: STUDENT_B, result: buildValidSessionResult() }),
    dbMissingStu
  );
  assert.equal(stuRes.status, 404);
  assert.deepEqual(await stuRes.json(), { error: "student_not_found" });

  // 4. result_id_conflict / 23505 -> 409
  const dbConflict = await createMockStationDb({
    onRecordRpc: () => ({
      ok: false,
      status: 409,
      data: null,
      errorCode: "23505",
      errorMessage: "result_id_conflict",
    }),
  });
  const conflictRes = await handleResults(
    makeJsonRequest({ sessionId: SESSION_ID, studentId: STUDENT_B, result: buildValidSessionResult() }),
    dbConflict
  );
  assert.equal(conflictRes.status, 409);
  assert.deepEqual(await conflictRes.json(), { error: "result_id_conflict" });

  // 5. 23514 check_violation payload > 64 KiB ở DB -> 413 payload_too_large
  const dbTooLarge = await createMockStationDb({
    onRecordRpc: () => ({
      ok: false,
      status: 400,
      data: null,
      errorCode: "23514",
      errorMessage: 'new row for relation "turn_results" violates check constraint',
    }),
  });
  const largeRes = await handleResults(
    makeJsonRequest({ sessionId: SESSION_ID, studentId: STUDENT_A, result: buildValidSessionResult() }),
    dbTooLarge
  );
  assert.equal(largeRes.status, 413);
  assert.deepEqual(await largeRes.json(), { error: "payload_too_large" });
});
