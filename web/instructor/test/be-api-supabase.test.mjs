import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  getApiMode,
  getSupabaseUrl,
} from "../../shared/api-config.js";
import {
  createInstructorApi,
  createActiveInstructorApi,
  instructorApi,
} from "../js/api.js";
import { createSupabaseInstructorApi } from "../js/api-supabase.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VENDOR_PATH = path.resolve(__dirname, "../vendor/supabase-js.mjs");

/**
 * Tạo client Supabase giả ghi lại mọi lệnh auth / from / rpc để kiểm thử theo Hợp đồng dữ liệu.
 */
function createFakeSupabaseClient(handlers = {}) {
  const calls = [];

  function resolveTableResult(entry) {
    if (typeof handlers.onQuery === "function") {
      return handlers.onQuery(entry);
    }
    const tableHandlers = handlers.tables?.[entry.table];
    if (typeof tableHandlers === "function") {
      return tableHandlers(entry);
    }
    if (tableHandlers && typeof tableHandlers[entry.action] === "function") {
      return tableHandlers[entry.action](entry);
    }
    if (tableHandlers && tableHandlers[entry.action] !== undefined) {
      return tableHandlers[entry.action];
    }
    if (entry.single) {
      return { data: null, error: null };
    }
    return { data: [], error: null };
  }

  function makeBuilder(table) {
    const entry = {
      kind: "from",
      table,
      action: "select",
      columns: "*",
      payload: undefined,
      options: undefined,
      filters: [],
      orders: [],
      single: false,
      maybeSingle: false,
    };

    const builder = {
      select(columns = "*") {
        if (entry.action === "select") {
          entry.columns = columns;
        } else {
          entry.returning = columns;
        }
        return builder;
      },
      insert(payload, options) {
        entry.action = "insert";
        entry.payload = payload;
        entry.options = options;
        return builder;
      },
      update(payload, options) {
        entry.action = "update";
        entry.payload = payload;
        entry.options = options;
        return builder;
      },
      upsert(payload, options) {
        entry.action = "upsert";
        entry.payload = payload;
        entry.options = options;
        return builder;
      },
      delete() {
        entry.action = "delete";
        return builder;
      },
      eq(column, value) {
        entry.filters.push({ op: "eq", column, value });
        return builder;
      },
      in(column, values) {
        entry.filters.push({ op: "in", column, values });
        return builder;
      },
      is(column, value) {
        entry.filters.push({ op: "is", column, value });
        return builder;
      },
      order(column, options) {
        entry.orders.push({ column, options });
        return builder;
      },
      limit(count) {
        entry.limit = count;
        return builder;
      },
      single() {
        entry.single = true;
        return builder;
      },
      maybeSingle() {
        entry.maybeSingle = true;
        return builder;
      },
      then(resolve, reject) {
        calls.push({ ...entry, filters: [...entry.filters], orders: [...entry.orders] });
        return Promise.resolve()
          .then(() => resolveTableResult(entry))
          .then(resolve, reject);
      },
    };

    return builder;
  }

  const client = {
    calls,
    auth: {
      async signInWithPassword(credentials) {
        calls.push({ kind: "auth", action: "signInWithPassword", args: credentials });
        if (typeof handlers.signInWithPassword === "function") {
          return handlers.signInWithPassword(credentials);
        }
        return {
          data: {
            user: { id: "inst-1", email: credentials.email },
            session: { access_token: "fake-jwt" },
          },
          error: null,
        };
      },
      async resetPasswordForEmail(email, options) {
        calls.push({ kind: "auth", action: "resetPasswordForEmail", args: { email, options } });
        if (typeof handlers.resetPasswordForEmail === "function") {
          return handlers.resetPasswordForEmail(email, options);
        }
        return { data: {}, error: null };
      },
      async getUser() {
        calls.push({ kind: "auth", action: "getUser" });
        if (typeof handlers.getUser === "function") {
          return handlers.getUser();
        }
        return {
          data: { user: { id: "inst-1", email: "gv1@aidright.test" } },
          error: null,
        };
      },
      async getSession() {
        calls.push({ kind: "auth", action: "getSession" });
        if (typeof handlers.getSession === "function") {
          return handlers.getSession();
        }
        return {
          data: { session: { user: { id: "inst-1", email: "gv1@aidright.test" } } },
          error: null,
        };
      },
    },
    from(table) {
      return makeBuilder(table);
    },
    async rpc(fnName, params = {}) {
      calls.push({ kind: "rpc", fnName, params });
      if (typeof handlers.rpc?.[fnName] === "function") {
        return handlers.rpc[fnName](params);
      }
      if (handlers.rpc?.[fnName] !== undefined) {
        return handlers.rpc[fnName];
      }
      return { data: null, error: null };
    },
  };

  return client;
}

test("login-goi-auth", async () => {
  const client = createFakeSupabaseClient({
    signInWithPassword({ email, password }) {
      if (password === "sai-mat-khau") {
        return {
          data: { user: null, session: null },
          error: { message: "Invalid login credentials", status: 400 },
        };
      }
      return {
        data: {
          user: { id: "u-gv1", email },
          session: { access_token: "tok" },
        },
        error: null,
      };
    },
  });

  const api = createSupabaseInstructorApi(client);

  // Rỗng không gọi auth
  const emptyRes = await api.login({ email: "", password: "" });
  assert.equal(emptyRes.ok, false);
  assert.equal(emptyRes.errors.email, "Vui lòng nhập email.");
  assert.equal(emptyRes.errors.password, "Vui lòng nhập mật khẩu.");
  assert.equal(client.calls.length, 0);

  // Sai mật khẩu gọi signInWithPassword và trả đúng dạng lỗi như bản fixture
  const wrongRes = await api.login({
    email: "gv1@aidright.test",
    password: "sai-mat-khau",
  });
  assert.equal(wrongRes.ok, false);
  assert.equal(typeof wrongRes.errors, "object");
  assert.equal(wrongRes.errors.email, "");
  assert.equal(typeof wrongRes.errors.password, "string");
  assert.ok(wrongRes.errors.password.length > 0);

  // Đúng mật khẩu trả ok + instructor
  const okRes = await api.login({
    email: "gv1@aidright.test",
    password: "dung-mat-khau",
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.instructor.email, "gv1@aidright.test");
  assert.equal(okRes.instructor.loggedIn, true);

  const authCalls = client.calls.filter(
    (c) => c.kind === "auth" && c.action === "signInWithPassword"
  );
  assert.equal(authCalls.length, 2);
  assert.deepEqual(authCalls[1].args, {
    email: "gv1@aidright.test",
    password: "dung-mat-khau",
  });
});

test("CSV luyện tập và nghiên cứu lấy mỗi loại một snapshot", async () => {
  const cls = { id: "cls-large", name: "Lớp mẫu", kind: "thi-diem-can-thiep", under18: true };
  const practice = Array.from({ length: 1250 }, (_, i) => ({ code: `HS-${i + 1}`, display_name:null, session_kind:null, recorded_on:null, module:null, level:null, outcome:null, main_errors:null }));
  const research = Array.from({ length: 1000 }, (_, i) => ({
    participant_ref: `ref-${i + 1}`,
    session_kind: "kiem-tra-truoc",
    score: 70,
  })).concat({ participant_ref: "ref-1000", session_kind: "kiem-tra-sau", score: 95 });
  const calls = [];
  let failPractice = false;
  const client = createFakeSupabaseClient({
    tables: { classes: () => ({ data: cls, error: null }) },
  });
  client.rpc = (name, { p_class_id }) => {
    assert.equal(p_class_id, cls.id);
    calls.push(name);
    if (name === "export_research_snapshot") return Promise.resolve({ data: {
      scope: "class", exported_at: "2026-11-28T08:00:00Z",
      rows: research.map((row) => ({...row, class_name: cls.name, class_ref: "class-ref"})),
    }, error: null });
    assert.equal(name, "export_practice_snapshot");
    return Promise.resolve(failPractice ? {error:{message:"Snapshot failed"}} : {data:{class_id:cls.id,class_name:cls.name,under18:cls.under18,rows:practice},error:null});
  };
  const api = createSupabaseInstructorApi(client);
  const practiceCsv = await api.exportPracticeCsv(cls.id);
  assert.equal(practiceCsv.rows.length, 1250);
  assert.equal(practiceCsv.rows.at(-1)[1], "HS-1250");
  const researchCsv = await api.exportResearchCsv(cls.id);
  assert.equal(researchCsv.rows.length, 1000);
  assert.deepEqual(researchCsv.rows.at(-1).slice(3, 5), ["70 điểm", "95 điểm"]);
  assert.equal(researchCsv.exportedAt, "2026-11-28T08:00:00Z");
  assert.equal(researchCsv.scope, "class");
  assert.match(researchCsv.content, /2026-11-28T08:00:00Z/);
  assert.equal(calls.filter((name) => name === "export_practice_snapshot").length, 1);
  assert.equal(calls.filter((name) => name === "export_research_snapshot").length, 1);
  failPractice = true;
  await assert.rejects(api.exportPracticeCsv(cls.id), /Snapshot failed/);
  failPractice = false;
  practice.push(practice[0]);
  await assert.rejects(api.exportPracticeCsv(cls.id), /Không thể xuất bản ghi luyện tập đầy đủ/);
});

test("quen-mat-khau-goi-reset", async () => {
  const client = createFakeSupabaseClient();
  const api = createSupabaseInstructorApi(client);

  const emptyRes = await api.requestPasswordReset("   ");
  assert.equal(emptyRes.ok, false);
  assert.equal(emptyRes.errors.email, "Vui lòng nhập email.");
  assert.equal(client.calls.length, 0);

  const okRes = await api.requestPasswordReset("gv1@aidright.test");
  assert.equal(okRes.ok, true);
  assert.equal(okRes.email, "gv1@aidright.test");

  const resetCalls = client.calls.filter(
    (c) => c.kind === "auth" && c.action === "resetPasswordForEmail"
  );
  assert.equal(resetCalls.length, 1);
  assert.equal(resetCalls[0].args.email, "gv1@aidright.test");
});

test("bat-dau-buoi-goi-rpc", async () => {
  const clsRow = {
    id: "cls-uuid-1",
    instructor_id: "inst-1",
    name: "CTĐ-07",
    kind: "thi-diem-can-thiep",
    under18: false,
    status: "open",
    assigned_module: "cpr",
    assigned_level: 2,
    assigned_prop: "bup-be",
    station_count: 6,
    created_at: "2027-03-10T01:00:00Z",
  };
  const sessionRow = {
    id: "sess-uuid-2",
    class_id: "cls-uuid-1",
    kind: "tap",
    scheduled_on: "2027-03-10",
    status: "dang-dien-ra",
    started_at: "2027-03-10T02:00:00Z",
    qr_expires_at: "2027-03-10T03:00:00Z",
  };

  const client = createFakeSupabaseClient({
    tables: {
      classes: {
        select: () => ({ data: clsRow, error: null }),
      },
      instructors: {
        select: () => ({
          data: [{ id: "inst-1", org_id: "org-1", display_name: "GV 1" }],
          error: null,
        }),
      },
      orgs: {
        select: () => ({
          data: [{ id: "org-1", name: "Công ty May Sông Hồng" }],
          error: null,
        }),
      },
      students: {
        select: () => ({
          data: [
            {
              id: "stu-1",
              class_id: "cls-uuid-1",
              code: "HV-01",
              display_name: "Nguyễn An",
              is_temp: false,
              merged_into: null,
            },
          ],
          error: null,
        }),
      },
      class_sessions: {
        select: () => ({ data: [sessionRow], error: null }),
      },
      turn_results: {
        select: () => ({ data: [], error: null }),
      },
    },
    rpc: {
      start_class_session: () => ({
        data: [
          {
            qr_token: "tok-qr-phien-1-abc",
            qr_expires_at: "2027-03-10T03:00:00Z",
          },
        ],
        error: null,
      }),
      refresh_session_qr: () => ({
        data: [
          {
            qr_token: "tok-qr-phien-2-xyz",
            qr_expires_at: "2027-03-10T04:00:00Z",
          },
        ],
        error: null,
      }),
      end_class_session: () => ({ data: null, error: null }),
      live_session_view: () => ({
        data: {
          session: sessionRow,
          stations: [
            {
              number: 1,
              online: true,
              currentStudentCode: "HV-01",
              pendingCount: 0,
            },
            {
              number: 2,
              online: true,
              currentStudentCode: null,
              pendingCount: 3,
            },
            {
              number: 3,
              online: false,
              currentStudentCode: null,
              pendingCount: 0,
            },
          ],
          students: [
            {
              id: "stu-1",
              code: "HV-01",
              displayName: "Nguyễn An",
              isTemp: false,
              status: "dang-tap",
            },
            {
              id: "stu-2",
              code: "HV-02",
              displayName: "Trần Bình",
              isTemp: false,
              status: "dat",
            },
            {
              id: "stu-temp",
              code: "TMP-1",
              displayName: "Ngô Minh",
              isTemp: true,
              status: "chua-dat",
            },
          ],
        },
        error: null,
      }),
    },
  });

  const api = createSupabaseInstructorApi(client);

  const started = await api.startSession("cls-uuid-1", "sess-uuid-2");
  const startRpc = client.calls.find(
    (c) => c.kind === "rpc" && c.fnName === "start_class_session"
  );
  assert.ok(startRpc, "startSession phải gọi rpc start_class_session");
  assert.deepEqual(startRpc.params, { p_session_id: "sess-uuid-2" });
  assert.equal(started.qrSeed, "tok-qr-phien-1-abc");
  assert.equal(started.qrSeq, 1);
  assert.equal(started.qrExpiresAt, "2027-03-10T03:00:00Z");
  assert.equal(typeof started.qrHelpText, "string");
  assert.ok(started.qrHelpText.length > 0);

  // getLiveSession giữ qr_token vừa nhận trong bộ nhớ phiên để cấp cho D4
  const live = await api.getLiveSession("cls-uuid-1");
  const reloaded = await createSupabaseInstructorApi(client).getLiveSession("cls-uuid-1");
  assert.equal(reloaded.qrSeed, null, "A reload without the plaintext token cannot render a QR");
  assert.equal(live.classId, "cls-uuid-1");
  assert.equal(live.qrSeed, "tok-qr-phien-1-abc");
  assert.equal(live.qrSeq, 1);
  assert.equal(live.stations.length, 3);
  assert.equal(live.stations[0].state, "online");
  assert.equal(live.stations[1].state, "pending");
  assert.equal(live.stations[1].statusText, "3 kết quả chờ gửi");
  assert.equal(live.stations[2].state, "offline");
  assert.equal(live.students[0].state, "active");
  assert.equal(live.students[1].state, "pass");
  assert.equal(live.students[2].isTemp, true);
  assert.equal(live.students[2].name, "Ngô Minh (tên tạm)");

  // refreshSessionQr gọi rpc refresh_session_qr và cập nhật bộ nhớ QR
  const refreshed = await api.refreshSessionQr("cls-uuid-1");
  const refreshRpc = client.calls.find(
    (c) => c.kind === "rpc" && c.fnName === "refresh_session_qr"
  );
  assert.ok(refreshRpc);
  assert.deepEqual(refreshRpc.params, { p_session_id: "sess-uuid-2" });
  assert.equal(refreshed.qrSeed, "tok-qr-phien-2-xyz");
  assert.equal(refreshed.qrSeq, 2);

  // pollLiveSession giữ mã QR mới sau khi refresh
  sessionRow.qr_expires_at = "2027-03-10T04:00:00Z";
  const polled = await api.pollLiveSession("cls-uuid-1");
  assert.equal(polled.qrSeed, "tok-qr-phien-2-xyz");
  assert.equal(polled.qrSeq, 2);

  sessionRow.qr_expires_at = "2027-03-10T05:00:00Z";
  assert.equal((await api.pollLiveSession("cls-uuid-1")).qrSeed, null, "Another tab rotated the token");
  sessionRow.id = "different-session";
  assert.equal((await api.pollLiveSession("cls-uuid-1")).qrSeed, null, "An earlier session token cannot be reused");
  sessionRow.id = "sess-uuid-2";

  // endSession gọi rpc end_class_session
  await api.endSession("cls-uuid-1");
  const endRpc = client.calls.find(
    (c) => c.kind === "rpc" && c.fnName === "end_class_session"
  );
  assert.ok(endRpc);
  assert.deepEqual(endRpc.params, { p_session_id: "sess-uuid-2" });
});

test("createClass gửi một RPC nguyên tử và giữ danh sách dưới 18 chỉ có mã", async () => {
  const client = createFakeSupabaseClient({
    tables: { classes: { insert: ({ payload }) => ({ data: { id: "legacy", ...payload }, error: null }) } },
    rpc: { create_class_atomic: ({ p_class, p_students, p_sessions }) => ({
      data: {
        class: { id: "cls-u18-1", status: "open", created_at: "2027-03-12T01:00:00Z", ...p_class },
        students: p_students.map((row, i) => ({ id: `stu-${i}`, class_id: "cls-u18-1", ...row })),
        sessions: p_sessions.map((row, i) => ({ id: `sess-${i}`, class_id: "cls-u18-1", status: "chua-bat-dau", ...row })),
      }, error: null,
    }) },
  });
  const api = createSupabaseInstructorApi(client);
  const res = await api.createClass({
    name: "THPT-A2", org: "Trường Nguyễn Trãi", date: "12/3/2027", location: "Phòng thể chất",
    type: "Thường", stationCount: "4", module: "CPR", level: "Cấp 2", prop: "Búp bê tập CPR",
    under18: true, rosterText: "Nguyễn Văn A", under18Codes: [
      { code: "HS-01", displayName: "Nguyễn Văn A" }, { code: "hs-02", displayName: "Trần Thị B" }, { code: "HS-01" },
    ],
  });
  assert.equal(res.ok, true);
  assert.equal(res.classItem.under18, true);
  assert.equal(res.classItem.studentCount, 2);
  assert.equal(res.classItem.org, "Trường Nguyễn Trãi");
  assert.equal(res.classItem.location, "Phòng thể chất");
  assert.ok(res.classItem.students.every((s) => !("displayName" in s)));
  const calls = client.calls.filter((c) => c.kind === "rpc");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].fnName, "create_class_atomic");
  assert.deepEqual(calls[0].params.p_students, [
    { code: "HS-01", is_temp: false }, { code: "HS-02", is_temp: false },
  ]);
  assert.deepEqual(calls[0].params.p_sessions, [{ kind: "tap", scheduled_on: "2027-03-12" }]);
  assert.equal("instructor_id" in calls[0].params.p_class, false);
  assert.equal("status" in calls[0].params.p_class, false);
  assert.equal(client.calls.some((c) => c.kind === "from" && c.action === "insert"), false);
});

test("createClass giữ lịch đối chứng và danh sách người lớn rỗng", async () => {
  const client = createFakeSupabaseClient({ tables: { classes: { insert: ({ payload }) => ({ data: { id: "legacy", ...payload }, error: null }) } }, rpc: { create_class_atomic: ({ p_class, p_sessions }) => ({
    data: { class: { id: "cls", status: "open", ...p_class }, students: [],
      sessions: p_sessions.map((s, i) => ({ id: `s${i}`, status: "chua-bat-dau", ...s })) }, error: null,
  }) } });
  const result = await createSupabaseInstructorApi(client).createClass({
    name: "Lớp", org: "Đơn vị", type: "Đối chứng", date: "12/3/2027",
    testPre: "10/3/2027", testPost: "13/3/2027", testDelayed: "27/3/2027", rosterText: "",
  });
  assert.equal(result.classItem.studentCount, 0);
  const { p_students, p_sessions } = client.calls.find((c) => c.fnName === "create_class_atomic").params;
  assert.deepEqual(p_students, []);
  assert.deepEqual(p_sessions, [
    { kind: "kiem-tra-truoc", scheduled_on: "2027-03-10" },
    { kind: "kiem-tra-sau", scheduled_on: "2027-03-13" },
    { kind: "kiem-tra-sau-2-tuan", scheduled_on: "2027-03-27" },
  ]);
});

test("createClass báo lỗi RPC và không thử ghi riêng từng bảng", async () => {
  const client = createFakeSupabaseClient({ tables: { classes: { insert: ({ payload }) => ({ data: { id: "legacy", ...payload }, error: null }) } }, rpc: { create_class_atomic: { data: null, error: { message: "atomic failure" } } } });
  await assert.rejects(createSupabaseInstructorApi(client).createClass({ name: "Lớp", org: "Đơn vị" }), /atomic failure/);
  assert.equal(client.calls.some((c) => c.kind === "from" && c.action === "insert"), false);
});

test("xuat-csv-tu-rpc", async () => {
  const adultClass = {
    id: "cls-ctd07",
    name: "CTĐ-07",
    kind: "thi-diem-can-thiep",
    under18: false,
    status: "open",
    assigned_module: "cpr",
    assigned_level: 2,
    assigned_prop: "bup-be",
    station_count: 6,
  };
  const u18Class = {
    id: "cls-thpta2",
    name: "THPT-A2",
    kind: "thuong",
    under18: true,
    status: "open",
    assigned_module: "cpr",
    assigned_level: 2,
    assigned_prop: "bup-be",
    station_count: 4,
  };

  const client = createFakeSupabaseClient({
    tables: {
      classes: {
        select: ({ filters, single, maybeSingle }) => {
          const eqId = filters.find((f) => f.op === "eq" && f.column === "id");
          if (eqId?.value === "cls-thpta2") {
            return { data: single || maybeSingle ? u18Class : [u18Class], error: null };
          }
          if (eqId?.value === "cls-ctd07") {
            return { data: single || maybeSingle ? adultClass : [adultClass], error: null };
          }
          return { data: [adultClass, u18Class], error: null };
        },
      },
    },
    rpc: {
      export_practice_snapshot: ({ p_class_id }) => {
        if (p_class_id === "cls-thpta2") {
          return {
            data: {class_id:p_class_id,class_name:u18Class.name,under18:true,rows:[
              {
                code: "HS-01",
                display_name: null,
                session_kind: "tap",
                recorded_on: "2027-03-12",
                module: "cpr",
                level: 2,
                outcome: "pass",
                main_errors: "–",
              },
            ]},
            error: null,
          };
        }
        return {
          data: {class_id:p_class_id,class_name:adultClass.name,under18:false,rows:[
            {
              code: "HV-01",
              display_name: "Nguyễn An",
              session_kind: "tap",
              recorded_on: "2027-03-10",
              module: "cpr",
              level: 2,
              outcome: "pass",
              main_errors: "Tay rời ngực giữa các lần ép",
            },
          ]},
          error: null,
        };
      },
      export_research_snapshot: ({ p_class_id }) => {
        assert.equal(p_class_id, null);
        return { data: {
          exported_at: "2026-11-28T08:00:00Z",
          scope: "all_owned_pilot_classes",
          rows: [
              {
                participant_ref: "a1b2c3d4e5",
                study_group: "can-thiep",
                session_kind: "kiem-tra-truoc",
                recorded_on: "2027-03-10",
                outcome: "fail",
                score: 65,
                metrics: { dangerErrorCount: 2 },
              },
              {
                participant_ref: "a1b2c3d4e5",
                study_group: "can-thiep",
                session_kind: "kiem-tra-sau",
                recorded_on: "2027-03-17",
                outcome: "pass",
                score: 92,
                metrics: { dangerErrorCount: 0 },
              },
            ].map((row) => ({...row, class_name: "CTĐ-07", class_ref: "class-a"})),
        }, error: null };
      },
    },
  });

  const api = createSupabaseInstructorApi(client);
  const fixtureApi = createInstructorApi();

  // Đối chiếu đúng cột CSV luyện tập (người lớn) so với bản fixture
  const fixturePractice = await fixtureApi.exportPracticeCsv("ctd-07");
  const livePractice = await api.exportPracticeCsv("cls-ctd07");

  assert.deepEqual(livePractice.headers, fixturePractice.headers);
  assert.equal(livePractice.content.startsWith("\uFEFF"), true);
  assert.equal(livePractice.content.includes("CTĐ-07"), true);
  assert.equal(livePractice.content.includes("Nguyễn An"), true);
  assert.equal(livePractice.content.includes("10/3/2027"), true);
  assert.equal(livePractice.content.includes("Tay rời ngực giữa các lần ép"), true);

  // Lớp dưới 18: cột "Mã số", chỉ có HS-01
  const fixtureU18 = await fixtureApi.exportPracticeCsv("thpt-a2");
  const liveU18 = await api.exportPracticeCsv("cls-thpta2");
  assert.deepEqual(liveU18.headers, fixtureU18.headers);
  assert.equal(liveU18.content.includes("HS-01"), true);

  // Xuất dữ liệu nghiên cứu ẩn danh từ RPC export_research_snapshot
  const fixtureResearch = await fixtureApi.exportResearchCsv();
  const liveResearch = await api.exportResearchCsv();
  assert.deepEqual(liveResearch.headers.slice(0, -2), fixtureResearch.headers);
  assert.equal(liveResearch.content.startsWith("\uFEFF"), true);
  assert.equal(liveResearch.content.includes("a1b2c3d4e5"), true);
  assert.equal(liveResearch.content.includes("Thí điểm – can thiệp"), true);
  assert.equal(liveResearch.content.includes("Nguyễn An"), false);

  const practiceRpcCalls = client.calls.filter(
    (c) => c.kind === "rpc" && c.fnName === "export_practice_snapshot"
  );
  assert.equal(practiceRpcCalls.length, 2);
  assert.deepEqual(practiceRpcCalls[0].params, { p_class_id: "cls-ctd07" });

  const researchRpcCalls = client.calls.filter(
    (c) => c.kind === "rpc" && c.fnName === "export_research_snapshot"
  );
  assert.equal(researchRpcCalls.length, 1);
  assert.deepEqual(researchRpcCalls[0].params, { p_class_id: null });
});

test("che-do-mac-dinh-fixtures", async () => {
  assert.equal(SUPABASE_URL, "http://127.0.0.1:54321");
  assert.equal(
    SUPABASE_PUBLISHABLE_KEY,
    "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH"
  );

  // Override URL qua biến toàn cục khi test
  globalThis.__AIDRIGHT_SUPABASE_URL__ = "http://127.0.0.1:59999";
  try {
    assert.equal(getSupabaseUrl(), "http://127.0.0.1:59999");
  } finally {
    delete globalThis.__AIDRIGHT_SUPABASE_URL__;
  }

  // Mặc định (không có api=live) phải là fixtures
  assert.equal(getApiMode(undefined, undefined), "fixtures");
  assert.equal(getApiMode({ search: "", hash: "#/d2-danh-sach-lop" }, undefined), "fixtures");

  // Các cách bật chế độ live
  assert.equal(getApiMode({ search: "?api=live", hash: "" }, undefined), "live");
  assert.equal(
    getApiMode({ search: "", hash: "#/d2-danh-sach-lop?api=live" }, undefined),
    "live"
  );
  assert.equal(
    getApiMode({ search: "", hash: "#/d2-danh-sach-lop?state=mac-dinh&api=live" }, undefined),
    "live"
  );
  assert.equal(
    getApiMode(
      { search: "", hash: "" },
      { getItem: (k) => (k === "aidright.api" ? "live" : null) }
    ),
    "live"
  );

  // instructorApi mặc định là bản fixture (không gọi mạng, trả đúng lớp mẫu CTĐ-07)
  const list = await instructorApi.listClasses({ status: "open" });
  assert.equal(list.openCount, 4);
  assert.equal(list.items.some((c) => c.id === "ctd-07"), true);

  // Đủ 19 hàm khớp tên giữa bản fixture và bản Supabase
  const expectedMethods = [
    "login",
    "requestPasswordReset",
    "listClasses",
    "getClassDetail",
    "getCreateClassDefaults",
    "createClass",
    "startSession",
    "endSession",
    "getLiveSession",
    "refreshSessionQr",
    "pollLiveSession",
    "resolveTempStudent",
    "getStudentDetail",
    "getConsentList",
    "markConsentSubmitted",
    "withdrawConsent",
    "exportPracticeCsv",
    "exportResearchCsv",
    "exportConsentTemplate",
  ];
  const fakeClient = createFakeSupabaseClient();
  const fixtureApi = createInstructorApi();
  const supaApi = createActiveInstructorApi({ mode: "live", client: fakeClient });

  for (const name of expectedMethods) {
    assert.equal(typeof fixtureApi[name], "function", `Fixture thiếu hàm ${name}`);
    assert.equal(typeof supaApi[name], "function", `Supabase API thiếu hàm ${name}`);
  }
});

test("ghep-ten-tam-va-dong-y-va-vendor-esm", async () => {
  const client = createFakeSupabaseClient({
    tables: {
      classes: {
        select: () => ({
          data: {
            id: "cls-1",
            name: "CTĐ-07",
            kind: "thi-diem-can-thiep",
            under18: false,
            status: "open",
            assigned_module: "cpr",
            assigned_level: 2,
            assigned_prop: "bup-be",
            station_count: 6,
          },
          error: null,
        }),
      },
      students: {
        select: () => ({
          data: [
            {
              id: "stu-1",
              class_id: "cls-1",
              code: "HV-01",
              display_name: "Nguyễn An",
              is_temp: false,
              merged_into: null,
            },
          ],
          error: null,
        }),
        update: () => ({ data: [{ id: "stu-temp", is_temp: false }], error: null }),
      },
      consents: {
        select: () => ({
          data: [
            {
              student_id: "stu-1",
              adult_on: "2027-03-08",
              school_on: null,
              parent_on: null,
              withdrawn_at: null,
            },
          ],
          error: null,
        }),
        upsert: () => ({ data: null, error: null }),
      },
    },
    rpc: {
      resolve_temp_student: () => ({ data: null, error: null }),
      promote_temp_student: () => ({ data: null, error: null }),
      submit_consent: () => ({ data: { student_id: "stu-1" }, error: null }),
      withdraw_consent: () => ({ data: null, error: null }),
      live_session_view: () => ({
        data: {
          session: { id: "sess-1", kind: "tap", scheduled_on: "2027-03-10" },
          stations: [],
          students: [
            {
              id: "stu-1",
              code: "HV-01",
              displayName: "Nguyễn An",
              isTemp: false,
              status: "dat",
            },
          ],
        },
        error: null,
      }),
    },
  });

  const api = createSupabaseInstructorApi(client);

  const missingReason = await api.resolveTempStudent("cls-1", {
    tempId: "stu-temp",
    targetStudentId: "stu-1",
    reason: "  ",
  });
  assert.equal(missingReason.ok, false);
  assert.equal(client.calls.some((c) => c.fnName === "resolve_temp_student"), false);

  // Ghép tên tạm gọi RPC resolve_temp_student
  const mergeRes = await api.resolveTempStudent("cls-1", {
    tempId: "stu-temp",
    mode: "merge",
    targetStudentId: "stu-1",
    reason: "  Đã xác minh với học viên  ",
  });
  assert.equal(mergeRes.ok, true);
  assert.ok(mergeRes.live);
  const mergeRpc = client.calls.find(
    (c) => c.kind === "rpc" && c.fnName === "resolve_temp_student"
  );
  assert.deepEqual(mergeRpc.params, {
    p_temp_id: "stu-temp",
    p_target_id: "stu-1",
    p_reason: "Đã xác minh với học viên",
  });

  // Xác nhận học viên tạm qua RPC chuyên biệt
  const addNewRes = await api.resolveTempStudent("cls-1", {
    tempId: "stu-temp",
    mode: "add_new",
  });
  assert.equal(addNewRes.ok, true);
  const promotion = client.calls.find(
    (c) => c.kind === "rpc" && c.fnName === "promote_temp_student"
  );
  assert.deepEqual(promotion.params, { p_student_id: "stu-temp" });

  // Đánh dấu đã nộp phiếu đồng ý gọi RPC submit_consent (không upsert trực tiếp bảng consents)
  const consentAfterMark = await api.markConsentSubmitted("cls-1", "stu-1", "10/3/2027");
  assert.equal(consentAfterMark.classId, "cls-1");
  assert.equal(consentAfterMark.submittedCount, 1);
  const directConsentUpsert = client.calls.find(
    (c) => c.kind === "from" && c.table === "consents" && c.action === "upsert"
  );
  assert.equal(
    directConsentUpsert,
    undefined,
    "D8 không được gọi trực tiếp client.from('consents').upsert(...)"
  );
  const submitConsentRpc = client.calls.find(
    (c) => c.kind === "rpc" && c.fnName === "submit_consent"
  );
  assert.ok(submitConsentRpc, "markConsentSubmitted phải gọi RPC submit_consent");
  assert.deepEqual(submitConsentRpc.params, {
    p_class_id: "cls-1",
    p_student_id: "stu-1",
    p_submitted_on: "2027-03-10",
  });

  // Rút đồng ý gọi RPC withdraw_consent
  await api.withdrawConsent("cls-1", "stu-1");
  const withdrawRpc = client.calls.find(
    (c) => c.kind === "rpc" && c.fnName === "withdraw_consent"
  );
  assert.deepEqual(withdrawRpc.params, { p_student_id: "stu-1" });

  // Kiểm tra vendor/supabase-js.mjs đóng gói sẵn ESM, dòng đầu ghi phiên bản, nạp được trong Node 24
  assert.equal(fs.existsSync(VENDOR_PATH), true);
  const firstLine = fs.readFileSync(VENDOR_PATH, "utf8").split(/\r?\n/, 1)[0];
  assert.match(firstLine, /^\/\/ @supabase\/supabase-js@2\./);
  const vendorMod = await import("../vendor/supabase-js.mjs");
  assert.equal(typeof vendorMod.createClient, "function");
});

test("danh-sach-lop-chi-tiet-hoc-vien-va-phieu-duoi-18", async () => {
  const openClass = {
    id: "cls-u18",
    instructor_id: "inst-1",
    name: "THPT-A2",
    kind: "thuong",
    under18: true,
    status: "open",
    assigned_module: "cpr",
    assigned_level: 2,
    assigned_prop: "bup-be",
    station_count: 4,
    created_at: "2027-03-12T01:00:00Z",
  };
  const doneClass = {
    id: "cls-done",
    instructor_id: "inst-1",
    name: "CTĐ-06",
    kind: "thuong",
    under18: false,
    status: "done",
    assigned_module: "cpr",
    assigned_level: 2,
    assigned_prop: "bup-be",
    station_count: 4,
    created_at: "2027-02-18T01:00:00Z",
  };

  const client = createFakeSupabaseClient({
    tables: {
      classes: {
        select: ({ filters, single, maybeSingle }) => {
          const eqId = filters.find((f) => f.op === "eq" && f.column === "id");
          if (eqId?.value === "cls-u18") {
            return { data: single || maybeSingle ? openClass : [openClass], error: null };
          }
          return { data: [openClass, doneClass], error: null };
        },
      },
      instructors: {
        select: () => ({
          data: [{ id: "inst-1", org_id: "org-1", display_name: "GV 1" }],
          error: null,
        }),
      },
      orgs: {
        select: () => ({
          data: [{ id: "org-1", name: "Trường THPT Nguyễn Trãi" }],
          error: null,
        }),
      },
      students: {
        select: () => ({
          data: [
            {
              id: "stu-hs01",
              class_id: "cls-u18",
              code: "HS-01",
              display_name: null,
              is_temp: false,
              merged_into: null,
            },
          ],
          error: null,
        }),
      },
      class_sessions: {
        select: () => ({
          data: [
            {
              id: "sess-1",
              class_id: "cls-u18",
              kind: "tap",
              scheduled_on: "2027-03-12",
              status: "da-xong",
            },
          ],
          error: null,
        }),
      },
      turn_results: {
        select: () => ({
          data: [
            {
              id: "tr-1",
              class_session_id: "sess-1",
              student_id: "stu-hs01",
              is_test: false,
              module: "cpr",
              level: 2,
              outcome: "pass",
              recorded_at: "2027-03-12T08:30:00Z",
              payload: { variant: "duoi-nuoc", dangerErrors: [], metrics: { handsOffCount: 0 } },
            },
          ],
          error: null,
        }),
      },
      consents: {
        select: () => ({
          data: [
            {
              student_id: "stu-hs01",
              adult_on: null,
              school_on: "2027-03-12",
              parent_on: "2027-03-12",
              withdrawn_at: null,
            },
          ],
          error: null,
        }),
      },
    },
    rpc: {
      submit_consent: () => ({ data: { student_id: "stu-hs01", under18: true }, error: null }),
    },
  });

  const api = createSupabaseInstructorApi(client);

  const listOpen = await api.listClasses({ status: "open" });
  assert.equal(listOpen.openCount, 1);
  assert.equal(listOpen.doneCount, 1);
  assert.equal(listOpen.items[0].name, "THPT-A2");
  assert.equal(listOpen.items[0].org, "Trường THPT Nguyễn Trãi");
  assert.equal(listOpen.items[0].passedDisplay, "1/1");

  const detail = await api.getStudentDetail("cls-u18", "stu-hs01");
  assert.equal(detail.under18, true);
  assert.equal(detail.student.code, "HS-01");
  assert.equal("displayName" in detail.student, false);
  assert.equal(detail.student.attemptSummary, "1 lượt, 1 lượt đạt");
  assert.equal(detail.student.attempts.length, 1);
  assert.equal(detail.student.attempts[0].chipLabel, "Đạt");

  const defaults = await api.getCreateClassDefaults();
  assert.equal(defaults.org, "Trường THPT Nguyễn Trãi");
  assert.equal(defaults.under18Codes.length, 4);

  // Lớp dưới 18 đánh dấu đã nộp phải đi qua RPC submit_consent (không upsert trực tiếp)
  const u18Consent = await api.markConsentSubmitted("cls-u18", "stu-hs01", "12/3/2027");
  assert.equal(u18Consent.under18, true);
  assert.equal(u18Consent.submittedCount, 1);
  assert.equal("displayName" in u18Consent.rows[0], false);
  const u18UpsertCall = client.calls.find(
    (c) => c.kind === "from" && c.table === "consents" && c.action === "upsert"
  );
  assert.equal(u18UpsertCall, undefined);
  const u18SubmitRpc = client.calls.find(
    (c) => c.kind === "rpc" && c.fnName === "submit_consent"
  );
  assert.ok(u18SubmitRpc);
  assert.deepEqual(u18SubmitRpc.params, {
    p_class_id: "cls-u18",
    p_student_id: "stu-hs01",
    p_submitted_on: "2027-03-12",
  });

  const tpl = await api.exportConsentTemplate(true);
  assert.equal(tpl.filename, "mau-phieu-dong-y-duoi-18.txt");
  assert.equal(tpl.content.startsWith("\uFEFF"), true);
});

test("createClass giữ UUID cho retry mơ hồ qua reload và tách payload, tài khoản, lượt tạo mới", async () => {
  const savedStorage = globalThis.sessionStorage;
  const entries = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, String(value)),
    removeItem: (key) => entries.delete(key),
  };
  let userId = "instructor-a";
  let shouldFail = true;
  let release;
  let waitForRelease = false;
  const client = createFakeSupabaseClient({
    getUser: () => ({ data: { user: { id: userId } }, error: null }),
    rpc: { create_class_atomic: async ({ p_class, p_students, p_sessions }) => {
      if (waitForRelease) await new Promise((resolve) => { release = resolve; });
      if (shouldFail) return { data: null, error: { message: "network failure" } };
      return { data: { class: { id: "cls", status: "open", ...p_class },
        students: p_students.map((s, i) => ({ id: `student-${i}`, ...s })),
        sessions: p_sessions.map((s, i) => ({ id: `session-${i}`, status: "chua-bat-dau", ...s })) }, error: null };
    } },
  });
  const payload = { name: "Lớp", org: "Đơn vị", date: "12/3/2027", rosterText: "Tên bí mật" };
  const requests = () => client.calls.filter((c) => c.fnName === "create_class_atomic");
  try {
    let api = createSupabaseInstructorApi(client);
    await assert.rejects(api.createClass(payload), /network failure/);
    const first = requests().at(-1).params;
    assert.match(first.p_request_id, /^[0-9a-f-]{36}$/i);
    assert.equal(JSON.stringify([...entries]).includes("Tên bí mật"), false);
    const reloadedModule = await import(`../js/api-supabase.js?reload=${Date.now()}`);
    api = reloadedModule.createSupabaseInstructorApi(client);
    await assert.rejects(api.createClass(payload), /network failure/);
    assert.deepEqual(requests().at(-1).params, first);
    await assert.rejects(api.createClass({ ...payload, name: "Lớp khác" }), /network failure/);
    assert.notEqual(requests().at(-1).params.p_request_id, first.p_request_id);
    userId = "instructor-b";
    await assert.rejects(api.createClass(payload), /network failure/);
    assert.notEqual(requests().at(-1).params.p_request_id, first.p_request_id);
    userId = "instructor-a";
    shouldFail = false;
    waitForRelease = true;
    const before = requests().length;
    const one = api.createClass(payload);
    const two = api.createClass(payload);
    while (!release) await new Promise((resolve) => setTimeout(resolve, 0));
    release();
    await Promise.all([one, two]);
    assert.equal(requests().length, before + 1);
    assert.equal(requests().at(-1).params.p_request_id, first.p_request_id);
    waitForRelease = false;
    await api.createClass(payload);
    assert.notEqual(requests().at(-1).params.p_request_id, first.p_request_id);
  } finally {
    if (savedStorage === undefined) delete globalThis.sessionStorage;
    else globalThis.sessionStorage = savedStorage;
  }
});

test("D3 giữ cùng mã yêu cầu sau mất ACK và reload, chỉ đổi khi bắt đầu yêu cầu mới", async () => {
  const previousStorage = globalThis.sessionStorage;
  const values = new Map();
  globalThis.sessionStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const requests = new Map();
  let loseAck = true;
  let waitForAuth = null;
  const client = createFakeSupabaseClient({
    getUser: async () => {
      if (waitForAuth) await waitForAuth;
      return { data: { user: { id: "instructor-d3-draft" } }, error: null };
    },
    rpc: { create_class_atomic({p_class, p_request_id}) {
      const existing = requests.get(p_request_id);
      if (existing && existing.name !== p_class.name) return { error: { message: "class_creation_request_conflict" } };
      const cls = existing || { ...p_class, id: `class-${requests.size + 1}`, status: "open" };
      requests.set(p_request_id, cls);
      if (loseAck) { loseAck = false; return { error: { message: "network failure" } }; }
      return { data: { class: cls, students: [], sessions: [] }, error: null };
    } },
  });
  const payload = { name: "Lớp", org: "Đơn vị", date: "12/3/2027", useSavedDraft: true };
  try {
    let api = createSupabaseInstructorApi(client);
    await assert.rejects(api.createClass(payload), /network failure/);
    const reloaded = await import(`../js/api-supabase.js?draft-reload=${Date.now()}`);
    api = reloaded.createSupabaseInstructorApi(client);
    await assert.rejects(api.createClass({ ...payload, name: "Nội dung khác" }), /class_creation_request_conflict/);
    assert.equal(requests.size, 1);
    assert.ok(await api.getCreateClassDraft());
    assert.equal((await api.createClass(payload)).classItem.id, "class-1");
    assert.equal(await api.getCreateClassDraft(), null);
    assert.equal((await api.createClass(payload)).classItem.id, "class-2");
    assert.equal(requests.size, 2);

    let releaseAuth;
    waitForAuth = new Promise((resolve) => { releaseAuth = resolve; });
    const discard = api.discardCreateClassDraft();
    const competingSave = api.createClass(payload);
    releaseAuth();
    await Promise.all([discard, assert.rejects(competingSave, /class_request_busy/)]);
    assert.equal(requests.size, 2);
  } finally {
    if (previousStorage === undefined) delete globalThis.sessionStorage;
    else globalThis.sessionStorage = previousStorage;
  }
});

test("createClass gộp lần gửi đang chờ xác thực dù yêu cầu đầu đã hoàn tất", async () => {
  let resolveSecondAuth;
  let resolveFirstRpc;
  let notifyFirstRpc;
  let notifySecondAuth;
  let authCalls = 0;
  const firstRpcStarted = new Promise((resolve) => { notifyFirstRpc = resolve; });
  const secondAuthStarted = new Promise((resolve) => { notifySecondAuth = resolve; });
  const profile = { data: { user: { id: "review-instructor" } }, error: null };
  const client = createFakeSupabaseClient({
    getUser: () => {
      if (++authCalls !== 2) return profile;
      notifySecondAuth();
      return new Promise((resolve) => { resolveSecondAuth = resolve; });
    },
    rpc: {
      create_class_atomic: () => {
        if (authCalls > 1) {
          return { data: { class: { id: "duplicate" }, students: [], sessions: [] }, error: null };
        }
        notifyFirstRpc();
        return new Promise((resolve) => { resolveFirstRpc = resolve; });
      },
    },
  });
  const api = createSupabaseInstructorApi(client);
  const payload = { name: "Lớp chờ xác thực", org: "Đơn vị mẫu", date: "26/11/2026" };
  const first = api.createClass(payload);
  await firstRpcStarted;
  const second = api.createClass(payload);
  await secondAuthStarted;
  resolveFirstRpc({ data: { class: { id: "one-class" }, students: [], sessions: [] }, error: null });
  assert.equal((await first).classItem.id, "one-class");
  resolveSecondAuth(profile);
  assert.equal((await second).classItem.id, "one-class");
  assert.equal(client.calls.filter((call) => call.fnName === "create_class_atomic").length, 1);
});


test("createClass giữ khóa khi server trả kết quả thiếu class id và storage từ chối", async () => {
  const original = globalThis.sessionStorage;
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: {
    getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); },
  } });
  let valid = false;
  const client = createFakeSupabaseClient({ rpc: { create_class_atomic: ({ p_class, p_students, p_sessions }) => ({
    data: { class: { ...(valid ? { id: "cls" } : {}), ...p_class }, students: p_students, sessions: p_sessions }, error: null,
  }) } });
  const api = createSupabaseInstructorApi(client);
  const input = { name: "Lớp không storage", org: "Đơn vị", date: "12/3/2027" };
  try {
    await assert.rejects(api.createClass(input), /xác nhận/);
    const first = client.calls.find((c) => c.fnName === "create_class_atomic").params.p_request_id;
    valid = true;
    await api.createClass(input);
    assert.equal(client.calls.filter((c) => c.fnName === "create_class_atomic").at(-1).params.p_request_id, first);
  } finally {
    if (original === undefined) delete globalThis.sessionStorage;
    else Object.defineProperty(globalThis, "sessionStorage", { configurable: true, writable: true, value: original });
  }
});

test("createClass vẫn giữ khóa trong memory khi SHA-256 không khả dụng", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  const randomUUID = globalThis.crypto.randomUUID.bind(globalThis.crypto);
  Object.defineProperty(globalThis, "crypto", { configurable: true, value: {
    randomUUID, subtle: { digest: async () => { throw new Error("unavailable"); } },
  } });
  let failing = true;
  const client = createFakeSupabaseClient({ rpc: { create_class_atomic: ({ p_class, p_students, p_sessions }) =>
    failing ? { data: null, error: { message: "network failure" } } :
      { data: { class: { id: "cls", ...p_class }, students: p_students, sessions: p_sessions }, error: null },
  } });
  const api = createSupabaseInstructorApi(client);
  const payload = { name: "Lớp thiếu digest", org: "Đơn vị", date: "12/3/2027" };
  try {
    await assert.rejects(api.createClass(payload), /network failure/);
    const first = client.calls.find((c) => c.fnName === "create_class_atomic").params.p_request_id;
    failing = false;
    await api.createClass(payload);
    assert.equal(client.calls.filter((c) => c.fnName === "create_class_atomic").at(-1).params.p_request_id, first);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "crypto", descriptor);
    else delete globalThis.crypto;
  }
});

test('practice CSV uses one validated class snapshot and fails closed on malformed or denied responses', async () => {
  const rows=Array.from({length:1250},(_,i)=>({code:`S-${i}`,display_name:null,session_kind:null,recorded_on:null,module:null,level:null,outcome:null,main_errors:null}));
  let data={class_id:'class-1',class_name:'Lớp',under18:true,rows}; let error=null; const calls=[];
  const api=createSupabaseInstructorApi({rpc:async(name,args)=>{calls.push([name,args]);return {data,error};}});
  const csv=await api.exportPracticeCsv('class-1');
  assert.equal(csv.rows.length,1250); assert.equal(csv.rows.at(-1)[1],'S-1249');
  assert.deepEqual(calls,[['export_practice_snapshot',{p_class_id:'class-1'}]]);
  for (const invalid of [null,{}, {...data,class_id:'other'}, {...data,under18:'false'}, {...data,rows:[null]}, {...data,rows:[{code:'x'}]}]) {
    data=invalid; await assert.rejects(api.exportPracticeCsv('class-1'));
  }
  error={message:'not_owner'}; await assert.rejects(api.exportPracticeCsv('class-1'),/not_owner/);
});
