import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createStorage } from "../js/core/storage.js";
import { createStore } from "../js/core/store.js";
import { createRouter } from "../js/core/router.js";
import { createStationRemote } from "../js/screens/goi6/station-remote.js";
import {
  exitStationMode,
  getClassRoster,
  getPendingStationResults,
  getStationSession,
  openStationSession,
  recordStationTurnResult,
  registerTempStudent,
  retrySyncPendingResults,
  setStationOnlineOverride,
  setStationRemote,
  verifyStationQr,
} from "../js/screens/goi6/station-api.js";

function createFakeLocalStorage() {
  const map = new Map();
  return {
    get length() {
      return map.size;
    },
    key(index) {
      return [...map.keys()][index] ?? null;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    clear() {
      map.clear();
    },
  };
}

function makeJsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() {
      return body === null || body === undefined ? "" : JSON.stringify(body);
    },
    async json() {
      return body;
    },
  };
}

function withLiveLocation(fn) {
  const prevLocationDesc = Object.getOwnPropertyDescriptor(globalThis, "location");
  Object.defineProperty(globalThis, "location", {
    configurable: true,
    writable: true,
    value: { search: "?api=live", hash: "" },
  });
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      setStationRemote(null);
      if (prevLocationDesc) {
        Object.defineProperty(globalThis, "location", prevLocationDesc);
      } else {
        delete globalThis.location;
      }
    });
}

function sampleSessionResult(overrides = {}) {
  return {
    id: overrides.id || "11111111-1111-4111-8111-111111111111",
    module: "cpr",
    variant: "duoi-nuoc",
    level: 2,
    skillId: null,
    prop: "bup-be",
    timestamp: "2026-11-26T04:00:00.000Z",
    durationSec: 120,
    outcome: "pass",
    score: null,
    steps: [],
    metrics: {
      meanRateBpm: 110,
      inTargetPct: 88,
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

test("mat-mang-vao-hang-doi: sendResult lỗi mạng đẩy vào hàng đợi lưu bền trên storage, pendingCount tăng và còn nguyên khi mở lại app", async () => {
  const backingLocal = createFakeLocalStorage();
  const storage1 = createStorage({ indexedDB: null, localStorage: backingLocal });
  let failNetwork = false;

  const fetchImpl = async (url, init) => {
    const pathname = new URL(url).pathname;
    if (pathname.endsWith("/open")) {
      return makeJsonResponse(200, {
        stationToken: "tok_test_station_001",
        stationId: "st-001",
        class: { id: "cls-001", name: "CTĐ-07", kind: "thi-diem-can-thiep", under18: false },
        session: { id: "ses-001", kind: "tap" },
        assignment: { module: "cpr", level: 2, prop: "bup-be" },
      });
    }
    if (pathname.endsWith("/results") && failNetwork) {
      throw new TypeError("Failed to fetch");
    }
    return makeJsonResponse(201, { id: JSON.parse(init.body).result.id });
  };

  const remote1 = createStationRemote({
    baseUrl: "http://127.0.0.1:54321",
    fetchImpl,
    storage: storage1,
  });

  const opened = await remote1.open({ qrToken: "AbCdEfGh_123-XyZ", stationNumber: 2 });
  assert.equal(opened.ok, true);
  assert.equal(await remote1.getPendingCount(), 0);

  failNetwork = true;
  const r1 = await remote1.sendResult({
    studentId: "stu-01",
    isTest: false,
    result: sampleSessionResult({ id: "non-uuid-legacy-id" }),
  });
  assert.equal(r1.ok, false);
  assert.equal(r1.queued, true);
  assert.equal(r1.pendingCount, 1);
  assert.match(
    r1.id,
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "result.id trong hàng đợi phải là UUID hợp lệ"
  );

  const r2 = await remote1.sendResult({
    studentId: "stu-02",
    isTest: true,
    result: sampleSessionResult({ id: "22222222-2222-4222-8222-222222222222" }),
  });
  assert.equal(r2.ok, false);
  assert.equal(r2.queued, true);
  assert.equal(r2.pendingCount, 2);

  // Giả lập tắt app mở lại: tạo storage và remote mới đọc từ cùng localStorage bền vững
  const storage2 = createStorage({ indexedDB: null, localStorage: backingLocal });
  const remote2 = createStationRemote({
    baseUrl: "http://127.0.0.1:54321",
    fetchImpl,
    storage: storage2,
  });
  const persistedQueue = await remote2.getQueue();
  assert.equal(persistedQueue.length, 2);
  assert.equal(persistedQueue[0].result.id, r1.id);
  assert.equal(persistedQueue[1].result.id, "22222222-2222-4222-8222-222222222222");
  assert.equal(await remote2.getPendingCount(), 2);
});

test("co-mang-gui-lai: flushQueue gửi đúng thứ tự FIFO, nhận 200 hay 201 đều xoá khỏi hàng đợi và giữ nguyên UUID", async () => {
  const backingLocal = createFakeLocalStorage();
  const storage = createStorage({ indexedDB: null, localStorage: backingLocal });
  let mode = "offline";
  const sentCalls = [];

  const fetchImpl = async (url, init) => {
    const pathname = new URL(url).pathname;
    if (pathname.endsWith("/open")) {
      return makeJsonResponse(200, {
        stationToken: "tok_flush_order_001",
        stationId: "st-flush",
        class: { id: "cls-flush", name: "CTĐ-07", kind: "thuong", under18: false },
        session: { id: "ses-flush", kind: "tap" },
        assignment: { module: "cpr", level: 2, prop: "bup-be" },
      });
    }
    if (pathname.endsWith("/results")) {
      if (mode === "offline") {
        throw new TypeError("Network offline");
      }
      const parsed = JSON.parse(init.body);
      sentCalls.push({
        auth: init.headers?.Authorization || init.headers?.authorization || "",
        studentId: parsed.studentId,
        resultId: parsed.result.id,
      });
      // Lượt đầu giả lập máy chủ đã có sẵn (200), lượt hai chèn mới (201)
      if (sentCalls.length === 1) {
        return makeJsonResponse(200, { id: parsed.result.id, duplicate: true });
      }
      return makeJsonResponse(201, { id: parsed.result.id });
    }
    return makeJsonResponse(404, { error: "not_found" });
  };

  const remote = createStationRemote({
    baseUrl: "http://127.0.0.1:54321",
    fetchImpl,
    storage,
  });

  await remote.open({ qrToken: "QrToken_Flush_Case", stationNumber: 3 });

  const id1 = "aaaa1111-1111-4111-8111-111111111111";
  const id2 = "bbbb2222-2222-4222-8222-222222222222";
  await remote.sendResult({ studentId: "stu-1", isTest: false, result: sampleSessionResult({ id: id1 }) });
  await remote.sendResult({ studentId: "stu-2", isTest: false, result: sampleSessionResult({ id: id2 }) });
  assert.equal(await remote.getPendingCount(), 2);

  mode = "online";
  const flushed = await remote.flushQueue();
  assert.equal(flushed.ok, true);
  assert.equal(flushed.sentCount, 2);
  assert.equal(flushed.remainingCount, 0);
  assert.equal(await remote.getPendingCount(), 0);

  assert.deepEqual(
    sentCalls.map((c) => c.resultId),
    [id1, id2],
    "Phải gửi đúng thứ tự FIFO và giữ nguyên result.id"
  );
  assert.equal(sentCalls[0].auth, "Bearer tok_flush_order_001");
  assert.equal(sentCalls[1].auth, "Bearer tok_flush_order_001");
});

test("qr-het-han-bao-loi-dung-chu: 410 từ /open khiến station-api và màn C1 hiện đúng 'Xin mã mới từ giảng viên', giữ nguyên hoa-thường mã QR live", async () => {
  await withLiveLocation(async () => {
    const receivedQrTokens = [];
    const fetchImpl = async (url, init) => {
      const pathname = new URL(url).pathname;
      if (pathname.endsWith("/open")) {
        const body = JSON.parse(init.body);
        receivedQrTokens.push(body.qrToken);
        return makeJsonResponse(410, { error: "qr_expired" });
      }
      return makeJsonResponse(404, { error: "not_found" });
    };

    const storage = createStorage({ indexedDB: null, localStorage: createFakeLocalStorage() });
    setStationRemote(
      createStationRemote({
        baseUrl: "http://127.0.0.1:54321",
        fetchImpl,
        storage,
      })
    );

    const mixedCaseQr = "aBcDeFgHiJkLmNoPqRsTuVwX-9_0z";
    const verifyRes = await verifyStationQr(mixedCaseQr);

    assert.equal(receivedQrTokens[0], mixedCaseQr, "Ở chế độ live tuyệt đối không .toUpperCase() qrToken");
    assert.equal(verifyRes.ok, false);
    assert.equal(verifyRes.reason, "expired");
    assert.equal(verifyRes.chipLabel, "Mã QR đã hết hạn");
    assert.equal(verifyRes.message.includes("Xin mã mới từ giảng viên"), true);

    // Kiểm tra dựng trực tiếp trên màn C1 (không có BarcodeDetector -> nhập mã thủ công)
    const prevBarcodeDetector = globalThis.BarcodeDetector;
    delete globalThis.BarcodeDetector;
    try {
      const doc = installDomShim();
      const root = doc.createElement("div");
      root.id = "app-root";
      doc.body.replaceChildren(root);

      const store = createStore({
        storage: createStorage({ indexedDB: null, localStorage: null }),
      });
      const fakeWin = {
        location: { search: "?api=live", hash: "" },
        addEventListener() {},
        removeEventListener() {},
      };
      const router = createRouter({ root, store, doc, win: fakeWin });
      await router.go("c1-mo-tram");

      const form = root.querySelector('[data-manual-qr-form="true"]');
      assert.notEqual(form, null);
      const input = form.querySelector("input");
      input.value = mixedCaseQr;
      await form.dispatchEvent({ type: "submit", preventDefault() {} });
      await new Promise((r) => setTimeout(r, 20));

      assert.equal(root.textContent.includes("Mã QR đã hết hạn"), true);
      assert.equal(root.textContent.includes("Xin mã mới từ giảng viên"), true);
      router.stop();
    } finally {
      if (prevBarcodeDetector !== undefined) {
        globalThis.BarcodeDetector = prevBarcodeDetector;
      }
    }
  });
});

test("station-api chế độ live: thăm dò mở trạm khi 409, đóng trạm thăm dò khi chọn số trạm khác, gửi kết quả/tên tạm và thoát trạm", async () => {
  await withLiveLocation(async () => {
    const calls = [];
    let offline = false;
    const backingLocal = createFakeLocalStorage();
    const storage = createStorage({ indexedDB: null, localStorage: backingLocal });

    const fetchImpl = async (url, init) => {
      const pathname = new URL(url).pathname;
      const body = init?.body ? JSON.parse(init.body) : null;
      calls.push({ method: init?.method || "GET", pathname, body, auth: init?.headers?.Authorization });

      if (pathname.endsWith("/open")) {
        // Giả lập trạm 2 đã bị chiếm (409), trạm 1 và trạm 4 đều trống
        if (body.stationNumber === 2) {
          return makeJsonResponse(409, { error: "station_taken" });
        }
        return makeJsonResponse(200, {
          stationToken: `tok_st_${body.stationNumber}`,
          stationId: `id-st-${body.stationNumber}`,
          class: { id: "30000000-0000-4000-8000-000000000003", name: "THPT-A2", kind: "thi-diem-can-thiep", under18: true },
          session: { id: "50000000-0000-4000-8000-000000000022", kind: "tap" },
          assignment: { module: "cpr", level: 2, prop: "Búp bê tập CPR" },
        });
      }
      if (pathname.endsWith("/close")) {
        return makeJsonResponse(204, null);
      }
      if (pathname.endsWith("/roster")) {
        return makeJsonResponse(200, {
          students: [
            { id: "40000000-0000-4000-8000-000000000021", code: "HS-01", displayName: null, done: false, consent: true, busyAtStation: null },
            { id: "40000000-0000-4000-8000-000000000022", code: "HS-02", displayName: null, done: false, consent: false, busyAtStation: 3 },
          ],
        });
      }
      if (pathname.endsWith("/temp-students")) {
        if (!/^[A-Z]{1,4}-?\d{1,4}$/.test(body.label)) {
          return makeJsonResponse(422, { error: "under18_code_only" });
        }
        return makeJsonResponse(201, {
          student: {
            id: "40000000-0000-4000-8000-000000000099",
            code: body.label,
            displayName: null,
            isTemp: true,
            done: false,
            consent: false,
            busyAtStation: null,
          },
        });
      }
      if (pathname.endsWith("/heartbeat")) {
        return makeJsonResponse(204, null);
      }
      if (pathname.endsWith("/results")) {
        if (offline) {
          throw new TypeError("Offline");
        }
        return makeJsonResponse(201, { id: body.result.id, includeInResearch: true });
      }
      return makeJsonResponse(404, { error: "not_found" });
    };

    setStationRemote(
      createStationRemote({
        baseUrl: "http://127.0.0.1:54321",
        fetchImpl,
        storage,
      })
    );

    const store = createStore({
      storage: createStorage({ indexedDB: null, localStorage: null }),
    });

    const liveQr = "Base64Url_MixedCase-Token_24B";
    const qrRes = await verifyStationQr(liveQr);
    assert.equal(qrRes.ok, true);
    assert.equal(qrRes.classInfo.under18, true);
    assert.equal(qrRes.classInfo.defaultStationNumber, 1, "Khi trạm 2 trả 409 phải tự thăm dò sang trạm trống (trạm 1)");

    // Giảng viên chọn trạm 4 -> đóng trạm thăm dò 1 rồi mở trạm 4 với đúng qrToken nguyên bản
    const opened = await openStationSession(store, {
      classKey: qrRes.classKey,
      stationNumber: 4,
      pin: "2468",
    });
    assert.equal(opened.ok, true);
    assert.equal(opened.session.stationNumber, 4);

    const closeIdx = calls.findIndex((c) => c.pathname.endsWith("/close") && c.auth === "Bearer tok_st_1");
    const open4Idx = calls.findIndex((c) => c.pathname.endsWith("/open") && c.body?.stationNumber === 4);
    assert.ok(closeIdx >= 0, "Phải gọi POST /station/close cho trạm thăm dò cũ");
    assert.ok(open4Idx > closeIdx, "Phải mở trạm 4 sau khi đóng trạm thăm dò cũ");
    assert.equal(calls[open4Idx].body.qrToken, liveQr);

    // Lấy danh sách học viên lớp dưới 18
    const roster = await getClassRoster(store);
    assert.equal(roster.learners.length, 2);
    assert.equal(roster.learners[0].label, "HS-01");
    assert.equal(roster.learners[1].tileState, "busy");
    assert.equal(roster.learners[1].statusText, "Đang tập ở trạm 3");

    // Gửi tên thật vào lớp dưới 18 -> 422
    const badTemp = await registerTempStudent(store, "Nguyễn An");
    assert.equal(badTemp.ok, false);
    assert.equal(badTemp.reason, "under18_code_only");

    // Gửi mã tạm hợp lệ -> 201
    const okTemp = await registerTempStudent(store, "HS-10");
    assert.equal(okTemp.ok, true);
    assert.equal(okTemp.learner.label, "HS-10");

    // Mất mạng -> ghi kết quả vào hàng đợi bền vững
    offline = true;
    setStationOnlineOverride(store, false);
    const queuedTurn = await recordStationTurnResult(store, {
      classKey: qrRes.classKey,
      learner: roster.learners[0],
      outcome: "pass",
    });
    assert.equal(queuedTurn.synced, false);
    assert.equal((await getPendingStationResults(store)).length, 1);

    // Thử thoát trạm khi còn hàng đợi -> bị chặn báo pending_results
    const blockedExit = await exitStationMode(store, { pin: "2468", forceWithPending: false });
    assert.equal(blockedExit.ok, false);
    assert.equal(blockedExit.reason, "pending_results");
    assert.equal(blockedExit.pendingCount, 1);

    // Có mạng lại -> Thử gửi lại thành công
    offline = false;
    setStationOnlineOverride(store, true);
    const synced = await retrySyncPendingResults(store);
    assert.equal(synced.ok, true);
    assert.equal(synced.sentCount, 1);
    assert.equal(synced.remainingCount, 0);

    // Thoát trạm -> gọi POST /station/close với token trạm 4
    const exited = await exitStationMode(store, { pin: "2468" });
    assert.equal(exited.ok, true);
    assert.equal((await getStationSession(store)).session.active, false);
    assert.ok(
      calls.some((c) => c.pathname.endsWith("/close") && c.auth === "Bearer tok_st_4"),
      "Thoát trạm phải gọi POST /station/close"
    );
  });
});

test("hang-doi-theo-sessionId: flushQueue chỉ gửi đúng buổi đang mở, giữ nguyên mục buổi khác và mục cũ thiếu sessionId", async () => {
  const backingLocal = createFakeLocalStorage();
  const storage = createStorage({ indexedDB: null, localStorage: backingLocal });
  let activeSessionId = "50000000-0000-4000-8000-0000000000a1";
  let offline = true;
  const postedBodies = [];

  // Bơm trước 1 mục legacy thiếu sessionId trong storage
  await storage.set("station_pending_queue_v1", [
    {
      id: "99999999-9999-4999-8999-999999999999",
      classId: "cls-same",
      studentId: "stu-legacy",
      isTest: false,
      result: sampleSessionResult({ id: "99999999-9999-4999-8999-999999999999" }),
      queuedAt: "2026-11-26T01:00:00.000Z",
    },
  ]);

  const fetchImpl = async (url, init) => {
    const pathname = new URL(url).pathname;
    if (pathname.endsWith("/open")) {
      return makeJsonResponse(200, {
        stationToken: `tok_${activeSessionId}`,
        stationId: `st_${activeSessionId}`,
        class: { id: "cls-same", name: "CTĐ-07", kind: "thuong", under18: false },
        session: { id: activeSessionId, kind: activeSessionId.endsWith("a1") ? "tap" : "kiem-tra-sau" },
        assignment: { module: "cpr", level: 2, prop: "bup-be" },
      });
    }
    if (pathname.endsWith("/results")) {
      if (offline) {
        throw new TypeError("Offline");
      }
      const parsed = JSON.parse(init.body);
      postedBodies.push(parsed);
      return makeJsonResponse(201, { id: parsed.result.id, includeInResearch: false });
    }
    return makeJsonResponse(404, { error: "not_found" });
  };

  const remote = createStationRemote({
    baseUrl: "http://127.0.0.1:54321",
    fetchImpl,
    storage,
  });

  // Mở buổi A (tập), mất mạng -> lưu kết quả gắn đúng sessionId A
  await remote.open({ qrToken: "qr_session_A", stationNumber: 2 });
  const idA = "aaaa0001-0000-4000-8000-000000000001";
  const resA = await remote.sendResult({
    studentId: "stu-01",
    isTest: false,
    result: sampleSessionResult({ id: idA }),
  });
  assert.equal(resA.queued, true);
  assert.equal(resA.persisted, true);
  assert.equal(await remote.getPendingCount({ sessionId: activeSessionId }), 1);

  // Mở buổi B (kiểm tra sau) của CÙNG LỚP khi đã có mạng -> không được gửi mục buổi A hay mục legacy
  activeSessionId = "50000000-0000-4000-8000-0000000000b2";
  offline = false;
  await remote.open({ qrToken: "qr_session_B", stationNumber: 2 });
  const flushB = await remote.flushQueue({ sessionId: activeSessionId, classId: "cls-same" });
  assert.equal(flushB.ok, true);
  assert.equal(flushB.sentCount, 0);
  assert.equal(flushB.remainingCount, 0);
  assert.equal(postedBodies.length, 0, "Tuyệt đối không gửi lượt buổi A hoặc mục legacy sang buổi B");
  assert.equal((await remote.getQueue()).length, 2, "Mục buổi A và mục legacy phải còn nguyên trên máy");

  // Mở lại buổi A -> gửi đúng mục buổi A kèm sessionId (không gửi isTest), giữ lại mục legacy
  activeSessionId = "50000000-0000-4000-8000-0000000000a1";
  await remote.open({ qrToken: "qr_session_A", stationNumber: 2 });
  const flushA = await remote.flushQueue({ sessionId: activeSessionId, classId: "cls-same" });
  assert.equal(flushA.ok, true);
  assert.equal(flushA.sentCount, 1);
  assert.equal(flushA.remainingCount, 0);
  assert.equal(postedBodies.length, 1);
  assert.equal(postedBodies[0].sessionId, activeSessionId);
  assert.equal("isTest" in postedBodies[0], false, "Client mới không gửi isTest");
  assert.equal(postedBodies[0].result.id, idA);

  const leftover = await remote.getQueue();
  assert.equal(leftover.length, 1);
  assert.equal(leftover[0].id, "99999999-9999-4999-8999-999999999999");
});

test("hang-doi-web-locks-va-luu-ben-that-bai: tuần tự hoá ghi song song bằng Web Locks/fallback và báo persisted=false khi storage hỏng", async () => {
  const backingLocal = createFakeLocalStorage();
  const slowStorage = {
    async get(k, fallback = []) {
      await new Promise((r) => setTimeout(r, 15));
      const raw = backingLocal.getItem(k);
      return raw ? JSON.parse(raw) : fallback;
    },
    async set(k, v) {
      await new Promise((r) => setTimeout(r, 15));
      backingLocal.setItem(k, JSON.stringify(v));
      return true;
    },
  };

  const lockNames = [];
  const prevNavDesc = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  let lockChain = Promise.resolve();
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      onLine: true,
      locks: {
        async request(name, cb) {
          lockNames.push(name);
          const next = lockChain.then(() => cb());
          lockChain = next.catch(() => {});
          return next;
        },
      },
    },
  });

  try {
    const remote = createStationRemote({
      baseUrl: "http://127.0.0.1:54321",
      storage: slowStorage,
      fetchImpl: async () => {
        throw new TypeError("Offline");
      },
    });

    await Promise.all([
      remote.enqueueResult({
        sessionId: "50000000-0000-4000-8000-0000000000a1",
        classId: "cls-1",
        studentId: "stu-1",
        result: sampleSessionResult({ id: "11111111-1111-4111-8111-111111111111" }),
      }),
      remote.enqueueResult({
        sessionId: "50000000-0000-4000-8000-0000000000a1",
        classId: "cls-1",
        studentId: "stu-2",
        result: sampleSessionResult({ id: "22222222-2222-4222-8222-222222222222" }),
      }),
    ]);

    const q = await remote.getQueue();
    assert.equal(q.length, 2, "Hai thao tác enqueue song song không được ghi đè mất mục của nhau");
    assert.ok(lockNames.includes("aidright:station-queue"), "Phải dùng Web Locks khi trình duyệt hỗ trợ");
  } finally {
    if (prevNavDesc) {
      Object.defineProperty(globalThis, "navigator", prevNavDesc);
    } else {
      delete globalThis.navigator;
    }
  }

  // Trường hợp cả IDB và localStorage hỏng -> storage.set() trả false
  const failingStorage = createStorage({
    indexedDB: null,
    localStorage: {
      getItem() {
        throw new Error("Quota");
      },
      setItem() {
        throw new Error("Quota");
      },
    },
  });
  const failingRemote = createStationRemote({
    baseUrl: "http://127.0.0.1:54321",
    storage: failingStorage,
    fetchImpl: async () => {
      throw new TypeError("Offline");
    },
  });
  const res = await failingRemote.enqueueResult({
    sessionId: "50000000-0000-4000-8000-0000000000a1",
    classId: "cls-1",
    studentId: "stu-1",
    result: sampleSessionResult({ id: "33333333-3333-4333-8333-333333333333" }),
  });
  assert.equal(res.persisted, false);
  assert.equal(res.queued, false);
});
