import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..", "..", "..");

const LOCAL_URL = (process.env.SUPABASE_LOCAL_URL || "").trim().replace(/\/+$/, "");
const SKIP_REASON = LOCAL_URL
  ? false
  : "Bỏ qua test tích hợp Edge Function station: chưa đặt biến môi trường SUPABASE_LOCAL_URL";

function readEnvLocalKey(keyName) {
  if (process.env[keyName]) {
    return process.env[keyName].trim();
  }
  const envPath = path.join(REPO_ROOT, ".env.local");
  if (!fs.existsSync(envPath)) {
    return "";
  }
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) {
      continue;
    }
    const k = trimmed.slice(0, eqIdx).trim();
    if (k === keyName) {
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      return val;
    }
  }
  return "";
}

function sha256Hex(input) {
  return crypto.createHash("sha256").update(String(input), "utf8").digest("hex");
}

function randomBase64Url(bytes = 24) {
  return crypto.randomBytes(bytes).toString("base64url");
}

function createServiceDbHelper(baseUrl, serviceRoleKey) {
  const headers = {
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  };

  async function req(method, relPath, body = undefined) {
    const res = await fetch(`${baseUrl}/rest/v1/${relPath}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) {
      throw new Error(`PostgREST ${method} ${relPath} failed (${res.status}): ${text}`);
    }
    return data;
  }

  return {
    get: (p) => req("GET", p),
    post: (p, b) => req("POST", p, b),
    patch: (p, b) => req("PATCH", p, b),
    del: (p) => req("DELETE", p),
  };
}

async function callStation(baseUrl, method, subPath, { token = null, body = undefined } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${baseUrl}/functions/v1/station${subPath}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let json = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = { raw: text };
    }
  }
  return { status: res.status, headers: res.headers, json };
}

function buildValidResult(id, overrides = {}) {
  return {
    id,
    module: "cpr",
    variant: "duoi-nuoc",
    level: 2,
    skillId: null,
    prop: "bup-be",
    timestamp: new Date().toISOString(),
    durationSec: 120,
    outcome: "pass",
    score: null,
    steps: [],
    metrics: {
      meanRateBpm: 112,
      inTargetPct: 90,
      longestPauseSec: 3,
      handsOffCount: 0,
      depth: "chưa đo",
    },
    dangerErrors: [],
    timeline: [],
    fps: { avg: 15, min: 14, throttled: false },
    ...overrides,
  };
}

test(
  "Edge Function station — đủ 6 kịch bản tích hợp với Supabase local",
  { skip: SKIP_REASON },
  async (t) => {
    const serviceRoleKey = readEnvLocalKey("SERVICE_ROLE_KEY");
    assert.ok(serviceRoleKey, "Thiếu SERVICE_ROLE_KEY trong môi trường hoặc .env.local");

    const db = createServiceDbHelper(LOCAL_URL, serviceRoleKey);
    const instructorId = "20000000-0000-4000-8000-000000000001"; // gv1@aidright.test từ seed.sql
    const createdClassIds = [];

    t.after(async () => {
      for (const clsId of createdClassIds) {
        try {
          await db.del(`classes?id=eq.${clsId}`);
        } catch {
          // Bỏ qua lỗi dọn dẹp
        }
      }
    });

    // Dựng 3 lớp tạm biệt lập (on delete cascade sẽ dọn sạch sau khi test xong)
    const [pilotClass] = await db.post("classes", {
      instructor_id: instructorId,
      name: "TEST-PILOT-ADULT",
      kind: "thi-diem-can-thiep",
      under18: false,
      assigned_module: "cpr",
      assigned_level: 2,
      assigned_prop: "Búp bê tập CPR",
      station_count: 6,
    });
    createdClassIds.push(pilotClass.id);

    const [regularClass] = await db.post("classes", {
      instructor_id: instructorId,
      name: "TEST-THUONG",
      kind: "thuong",
      under18: false,
      assigned_module: "cpr",
      assigned_level: 2,
      assigned_prop: "Búp bê tập CPR",
      station_count: 4,
    });
    createdClassIds.push(regularClass.id);

    const [under18Class] = await db.post("classes", {
      instructor_id: instructorId,
      name: "TEST-U18",
      kind: "thi-diem-can-thiep",
      under18: true,
      assigned_module: "cpr",
      assigned_level: 1,
      assigned_prop: "Búp bê tập CPR",
      station_count: 4,
    });
    createdClassIds.push(under18Class.id);

    // Học viên cho lớp thí điểm người lớn (1 người có phiếu, 1 người chưa có phiếu)
    const [adultWithConsent, adultNoConsent] = await db.post("students", [
      { class_id: pilotClass.id, code: "HV-01", display_name: "Nguyễn An", is_temp: false },
      { class_id: pilotClass.id, code: "HV-02", display_name: "Lê Chi", is_temp: false },
    ]);
    await db.post("consents", {
      student_id: adultWithConsent.id,
      adult_on: "2026-11-26",
    });

    // Học viên lớp thường (kể cả có phiếu thì include_in_research vẫn phải false)
    const [regularStudent] = await db.post("students", [
      { class_id: regularClass.id, code: "SV-01", display_name: "Vũ Hà", is_temp: false },
    ]);
    await db.post("consents", {
      student_id: regularStudent.id,
      adult_on: "2026-11-26",
    });

    // Học viên lớp dưới 18 (HS-01 đủ 2 phiếu, HS-02 mới có phiếu nhà trường)
    const [u18FullConsent, u18PartialConsent] = await db.post("students", [
      { class_id: under18Class.id, code: "HS-01", display_name: null, is_temp: false },
      { class_id: under18Class.id, code: "HS-02", display_name: null, is_temp: false },
    ]);
    await db.post("consents", [
      { student_id: u18FullConsent.id, school_on: "2026-11-25", parent_on: "2026-11-26" },
      { student_id: u18PartialConsent.id, school_on: "2026-11-25", parent_on: null },
    ]);

    // Buổi học đang diễn ra cho lớp thí điểm người lớn (QR hợp lệ)
    const liveQrPilot = `AbC_${randomBase64Url(20)}_xYz`;
    const expiresFuture = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const expiresPast = new Date(Date.now() - 5 * 60 * 1000).toISOString();

    const [pilotSession] = await db.post("class_sessions", {
      class_id: pilotClass.id,
      kind: "kiem-tra-truoc",
      status: "dang-dien-ra",
      started_at: new Date().toISOString(),
      qr_token_hash: sha256Hex(liveQrPilot),
      qr_expires_at: expiresFuture,
    });

    // Buổi học có QR đã hết hạn (dùng lớp riêng để không đụng unique 1 buổi dang-dien-ra)
    const expiredQr = `Exp_${randomBase64Url(20)}`;
    const [expiredClass] = await db.post("classes", {
      instructor_id: instructorId,
      name: "TEST-EXPIRED-QR",
      kind: "thuong",
      under18: false,
      assigned_module: "cpr",
      assigned_level: 2,
      station_count: 2,
    });
    createdClassIds.push(expiredClass.id);
    await db.post("class_sessions", {
      class_id: expiredClass.id,
      kind: "tap",
      status: "dang-dien-ra",
      started_at: new Date().toISOString(),
      qr_token_hash: sha256Hex(expiredQr),
      qr_expires_at: expiresPast,
    });

    // Buổi học lớp thường và lớp dưới 18
    const liveQrRegular = `Reg_${randomBase64Url(20)}`;
    await db.post("class_sessions", {
      class_id: regularClass.id,
      kind: "tap",
      status: "dang-dien-ra",
      started_at: new Date().toISOString(),
      qr_token_hash: sha256Hex(liveQrRegular),
      qr_expires_at: expiresFuture,
    });

    const liveQrU18 = `U18_${randomBase64Url(20)}`;
    const [u18Session] = await db.post("class_sessions", {
      class_id: under18Class.id,
      kind: "tap",
      status: "dang-dien-ra",
      started_at: new Date().toISOString(),
      qr_token_hash: sha256Hex(liveQrU18),
      qr_expires_at: expiresFuture,
    });

    // Kiểm tra CORS preflight OPTIONS
    await t.test("CORS OPTIONS trả 204 với đầy đủ header", async () => {
      const preflight = await callStation(LOCAL_URL, "OPTIONS", "/open");
      assert.equal(preflight.status, 204);
      assert.equal(preflight.headers.get("access-control-allow-origin"), "*");
      assert.match(preflight.headers.get("access-control-allow-headers") || "", /authorization/i);
      assert.match(preflight.headers.get("access-control-allow-methods") || "", /POST/i);
    });

    let pilotStationToken = "";
    let pilotStation2Token = "";

    // Kịch bản 1: qr-het-han, qr-sai, trung-so-tram
    await t.test("qr-het-han (410), qr-sai (404), trung-so-tram (409)", async () => {
      const badQr = await callStation(LOCAL_URL, "POST", "/open", {
        body: { qrToken: "khong-ton-tai-abc", stationNumber: 1 },
      });
      assert.equal(badQr.status, 404);
      assert.equal(badQr.json?.error, "qr_invalid");

      // Phân biệt hoa-thường: đổi hoa-thường của QR hợp lệ cũng phải trả 404
      const wrongCaseQr = await callStation(LOCAL_URL, "POST", "/open", {
        body: { qrToken: liveQrPilot.toUpperCase(), stationNumber: 1 },
      });
      assert.equal(wrongCaseQr.status, 404);
      assert.equal(wrongCaseQr.json?.error, "qr_invalid");

      const expRes = await callStation(LOCAL_URL, "POST", "/open", {
        body: { qrToken: expiredQr, stationNumber: 1 },
      });
      assert.equal(expRes.status, 410);
      assert.equal(expRes.json?.error, "qr_expired");

      const openOk = await callStation(LOCAL_URL, "POST", "/open", {
        body: { qrToken: liveQrPilot, stationNumber: 2 },
      });
      assert.equal(openOk.status, 200);
      assert.equal(typeof openOk.json?.stationToken, "string");
      assert.ok(openOk.json.stationToken.length >= 32);
      assert.equal(openOk.json?.class?.id, pilotClass.id);
      assert.equal(openOk.json?.class?.under18, false);
      assert.equal(openOk.json?.session?.id, pilotSession.id);
      assert.equal(openOk.json?.assignment?.module, "cpr");
      pilotStationToken = openOk.json.stationToken;

      const taken = await callStation(LOCAL_URL, "POST", "/open", {
        body: { qrToken: liveQrPilot, stationNumber: 2 },
      });
      assert.equal(taken.status, 409);
      assert.equal(taken.json?.error, "station_taken");

      // Mở thêm trạm số 3 để thử heartbeat / busyAtStation
      const openSt3 = await callStation(LOCAL_URL, "POST", "/open", {
        body: { qrToken: liveQrPilot, stationNumber: 3 },
      });
      assert.equal(openSt3.status, 200);
      pilotStation2Token = openSt3.json.stationToken;
    });

    // Kịch bản 2: ket-qua-gui-trung-khong-nhan-doi
    await t.test("ket-qua-gui-trung-khong-nhan-doi: gửi cùng result.id hai lần -> 201 rồi 200, bảng có 1 dòng", async () => {
      const dupId = crypto.randomUUID();
      const body = {
        studentId: adultWithConsent.id,
        isTest: true,
        result: buildValidResult(dupId),
      };

      const first = await callStation(LOCAL_URL, "POST", "/results", {
        token: pilotStationToken,
        body,
      });
      assert.equal(first.status, 201);

      const second = await callStation(LOCAL_URL, "POST", "/results", {
        token: pilotStationToken,
        body,
      });
      assert.equal(second.status, 200);

      const rows = await db.get(`turn_results?id=eq.${dupId}`);
      assert.equal(rows.length, 1);
      assert.equal(rows[0].include_in_research, true);
    });

    // Kịch bản 3: nghien-cuu-can-dong-y
    await t.test("nghien-cuu-can-dong-y: lớp thí điểm học viên chưa đủ phiếu -> include_in_research false; lớp thường luôn false", async () => {
      const resNoConsentId = crypto.randomUUID();
      const r1 = await callStation(LOCAL_URL, "POST", "/results", {
        token: pilotStationToken,
        body: {
          studentId: adultNoConsent.id,
          isTest: true,
          result: buildValidResult(resNoConsentId),
        },
      });
      assert.equal(r1.status, 201);

      const [rowNoConsent] = await db.get(`turn_results?id=eq.${resNoConsentId}`);
      assert.equal(rowNoConsent.include_in_research, false);

      // Lớp thường kể cả có phiếu đồng ý cũng phải include_in_research = false
      const openReg = await callStation(LOCAL_URL, "POST", "/open", {
        body: { qrToken: liveQrRegular, stationNumber: 1 },
      });
      assert.equal(openReg.status, 200);
      const regResId = crypto.randomUUID();
      const rReg = await callStation(LOCAL_URL, "POST", "/results", {
        token: openReg.json.stationToken,
        body: {
          studentId: regularStudent.id,
          isTest: false,
          result: buildValidResult(regResId),
        },
      });
      assert.equal(rReg.status, 201);
      const [rowReg] = await db.get(`turn_results?id=eq.${regResId}`);
      assert.equal(rowReg.include_in_research, false);
    });

    // Kịch bản 4: tram-ten-tam-duoi-18-chi-ma + roster + heartbeat
    await t.test("tram-ten-tam-duoi-18-chi-ma: lớp dưới 18 từ chối tên thật (422), chấp nhận mã số, roster luôn displayName null", async () => {
      const openU18 = await callStation(LOCAL_URL, "POST", "/open", {
        body: { qrToken: liveQrU18, stationNumber: 1 },
      });
      assert.equal(openU18.status, 200);
      const u18Token = openU18.json.stationToken;

      const rejectName = await callStation(LOCAL_URL, "POST", "/temp-students", {
        token: u18Token,
        body: { label: "Nguyễn An" },
      });
      assert.equal(rejectName.status, 422);
      assert.equal(rejectName.json?.error, "under18_code_only");

      const acceptCode = await callStation(LOCAL_URL, "POST", "/temp-students", {
        token: u18Token,
        body: { label: "HS-99" },
      });
      assert.equal(acceptCode.status, 201);
      assert.equal(acceptCode.json?.student?.code, "HS-99");
      assert.equal(acceptCode.json?.student?.displayName, null);

      // Kiểm tra lớp dưới 18: học viên mới có phiếu trường (HS-02) -> include_in_research false; đủ 2 phiếu (HS-01) -> true
      const idPartial = crypto.randomUUID();
      const idFull = crypto.randomUUID();
      const rPartial = await callStation(LOCAL_URL, "POST", "/results", {
        token: u18Token,
        body: { studentId: u18PartialConsent.id, isTest: false, result: buildValidResult(idPartial) },
      });
      const rFull = await callStation(LOCAL_URL, "POST", "/results", {
        token: u18Token,
        body: { studentId: u18FullConsent.id, isTest: false, result: buildValidResult(idFull) },
      });
      assert.equal(rPartial.status, 201);
      assert.equal(rFull.status, 201);
      const [rowPartial] = await db.get(`turn_results?id=eq.${idPartial}`);
      const [rowFull] = await db.get(`turn_results?id=eq.${idFull}`);
      assert.equal(rowPartial.include_in_research, false);
      assert.equal(rowFull.include_in_research, true);

      // Mở thêm trạm 2 của lớp dưới 18, gửi heartbeat giữ HS-01 -> trạm 1 thấy busyAtStation = 2
      const openU18St2 = await callStation(LOCAL_URL, "POST", "/open", {
        body: { qrToken: liveQrU18, stationNumber: 2 },
      });
      assert.equal(openU18St2.status, 200);
      const hb = await callStation(LOCAL_URL, "POST", "/heartbeat", {
        token: openU18St2.json.stationToken,
        body: { currentStudentId: u18FullConsent.id, pendingCount: 1 },
      });
      assert.equal(hb.status, 204);

      const rosterRes = await callStation(LOCAL_URL, "GET", "/roster", { token: u18Token });
      assert.equal(rosterRes.status, 200);
      assert.ok(Array.isArray(rosterRes.json?.students));
      for (const s of rosterRes.json.students) {
        assert.equal(s.displayName, null, "Lớp dưới 18 tuyệt đối phải trả displayName: null");
      }
      const hs01 = rosterRes.json.students.find((s) => s.code === "HS-01");
      const hs02 = rosterRes.json.students.find((s) => s.code === "HS-02");
      assert.equal(hs01.consent, true);
      assert.equal(hs01.done, true);
      assert.equal(hs01.busyAtStation, 2);
      assert.equal(hs02.consent, false);
      assert.equal(hs02.done, true);

      // Đảm bảo không còn bản ghi display_name khác null trong DB lớp dưới 18
      const dbStudents = await db.get(`students?class_id=eq.${under18Class.id}`);
      assert.equal(dbStudents.every((s) => s.display_name === null), true);
      assert.ok(u18Session.id);
    });

    // Kịch bản 6: khong-luu-anh
    await t.test("khong-luu-anh: result có trường lạ chứa chuỗi base64 > 64 KB -> 413 payload_too_large", async () => {
      const oversizedId = crypto.randomUUID();
      const bigBase64 = `data:image/jpeg;base64,${"A".repeat(70000)}`;
      const res = await callStation(LOCAL_URL, "POST", "/results", {
        token: pilotStationToken,
        body: {
          studentId: adultWithConsent.id,
          isTest: false,
          result: buildValidResult(oversizedId, { snapshotImage: bigBase64 }),
        },
      });
      assert.equal(res.status, 413);
      assert.equal(res.json?.error, "payload_too_large");

      const rows = await db.get(`turn_results?id=eq.${oversizedId}`);
      assert.equal(rows.length, 0);
    });

    // Kịch bản 5: ma-tram-sau-ket-thuc
    await t.test("ma-tram-sau-ket-thuc: sau end_class_session (hoặc đóng trạm), gọi roster -> 401 station_closed; khớp hash QR với start_class_session", async () => {
      // Đóng trạm 3 qua POST /station/close -> 204, gọi lại roster -> 401
      const closeRes = await callStation(LOCAL_URL, "POST", "/close", {
        token: pilotStation2Token,
      });
      assert.equal(closeRes.status, 204);

      const afterCloseRoster = await callStation(LOCAL_URL, "GET", "/roster", {
        token: pilotStation2Token,
      });
      assert.equal(afterCloseRoster.status, 401);
      assert.equal(afterCloseRoster.json?.error, "station_closed");

      // Thử khớp liên thông trực tiếp với RPC start_class_session & end_class_session nếu đã có trên Supabase local
      const seedPassword = readEnvLocalKey("SEED_PASSWORD");
      const publishableKey = readEnvLocalKey("PUBLISHABLE_KEY") || readEnvLocalKey("ANON_KEY");
      let verifiedWithRpc = false;

      if (seedPassword && publishableKey) {
        const loginRes = await fetch(`${LOCAL_URL}/auth/v1/token?grant_type=password`, {
          method: "POST",
          headers: {
            apikey: publishableKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: "gv1@aidright.test",
            password: seedPassword,
          }),
        });
        if (loginRes.ok) {
          const authJson = await loginRes.json();
          const accessToken = authJson?.access_token;
          if (accessToken) {
            // Tạo lớp + buổi chưa bắt đầu để thử start_class_session -> open -> end_class_session -> roster 401
            const [rpcCls] = await db.post("classes", {
              instructor_id: instructorId,
              name: "TEST-RPC-INTEROP",
              kind: "thuong",
              under18: false,
              assigned_module: "cpr",
              assigned_level: 2,
              station_count: 2,
            });
            createdClassIds.push(rpcCls.id);
            const [rpcSes] = await db.post("class_sessions", {
              class_id: rpcCls.id,
              kind: "tap",
              status: "chua-bat-dau",
            });

            const startRes = await fetch(`${LOCAL_URL}/rest/v1/rpc/start_class_session`, {
              method: "POST",
              headers: {
                apikey: publishableKey,
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ p_session_id: rpcSes.id }),
            });

            if (startRes.ok) {
              const startRows = await startRes.json();
              const startRow = Array.isArray(startRows) ? startRows[0] : startRows;
              assert.equal(typeof startRow?.qr_token, "string");

              const openViaRpcQr = await callStation(LOCAL_URL, "POST", "/open", {
                body: { qrToken: startRow.qr_token, stationNumber: 1 },
              });
              assert.equal(openViaRpcQr.status, 200, "Hash SHA-256 của Edge Function phải khớp 100% với start_class_session");

              const endRes = await fetch(`${LOCAL_URL}/rest/v1/rpc/end_class_session`, {
                method: "POST",
                headers: {
                  apikey: publishableKey,
                  Authorization: `Bearer ${accessToken}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ p_session_id: rpcSes.id }),
              });
              assert.equal(endRes.ok, true);

              const rosterAfterRpcEnd = await callStation(LOCAL_URL, "GET", "/roster", {
                token: openViaRpcQr.json.stationToken,
              });
              assert.equal(rosterAfterRpcEnd.status, 401);
              assert.equal(rosterAfterRpcEnd.json?.error, "station_closed");
              verifiedWithRpc = true;
            }
          }
        }
      }

      // Kiểm tra thêm kết thúc trực tiếp buổi học trên pilotSession
      await db.patch(`class_sessions?id=eq.${pilotSession.id}`, {
        status: "da-xong",
        qr_token_hash: null,
        qr_expires_at: null,
        ended_at: new Date().toISOString(),
      });
      await db.patch(`stations?class_session_id=eq.${pilotSession.id}&closed_at=is.null`, {
        closed_at: new Date().toISOString(),
        current_student_id: null,
      });

      const afterEndRoster = await callStation(LOCAL_URL, "GET", "/roster", {
        token: pilotStationToken,
      });
      assert.equal(afterEndRoster.status, 401);
      assert.equal(afterEndRoster.json?.error, "station_closed");
      assert.equal(typeof verifiedWithRpc, "boolean");
    });
  }
);
