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
  reassignLastTurnLearner,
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

test("lỗi dữ liệu cách ly tại chỗ, lượt sau gửi được và dữ liệu gốc còn sau reload", async () => {
  const local = createFakeLocalStorage();
  const storage = createStorage({ indexedDB: null, localStorage: local });
  const calls = [];
  const fetchImpl = async (_url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body);
    return body.studentId === "bad" ? makeJsonResponse(400, { error: "invalid_result" }) : makeJsonResponse(201, { id: body.result.id });
  };
  const remote = createStationRemote({ storage, fetchImpl });
  remote.setToken("token");
  const bad = { sessionId: "session-a", classId: "class-a", studentId: "bad", result: sampleSessionResult({ id: "11111111-1111-4111-8111-111111111111" }) };
  await remote.enqueueResult(bad);
  await remote.enqueueResult({ ...bad, studentId: "good", result: sampleSessionResult({ id: "22222222-2222-4222-8222-222222222222" }) });
  const before = (await remote.getQueue())[0];
  const res = await remote.flushQueue({ sessionId: "session-a" });
  assert.equal(res.sentCount, 1);
  assert.equal(res.remainingCount, 1);
  assert.equal(res.quarantinedCount, 1);
  assert.deepEqual(calls.map((c) => c.studentId), ["bad", "good"]);
  const reloaded = createStationRemote({ storage: createStorage({ indexedDB: null, localStorage: local }), fetchImpl });
  const queue = await reloaded.getQueue();
  assert.equal(queue.length, 1);
  const { reconciliation, ...original } = queue[0];
  assert.deepEqual(original, before);
  assert.deepEqual(reconciliation, { kind: "permanent", status: 400, error: "invalid_result" });
  reloaded.setToken("token");
  await reloaded.flushQueue({ sessionId: "session-a" });
  assert.equal(calls.length, 2);
});

test("đọc hàng đợi thất bại không ghi đè dữ liệu và báo lỗi", async () => {
  let writes = 0;
  const remote = createStationRemote({ storage: {
    async get() { throw new Error("read failed"); },
    async set() { writes++; return true; },
  } });
  const res = await remote.enqueueResult({ sessionId: "session", studentId: "s", result: sampleSessionResult() });
  assert.equal(res.persisted, false);
  assert.equal(res.error, "storage_read_failed");
  assert.equal(writes, 0);
});

test("flush báo thất bại khi không lưu được hàng đợi sau khi server nhận", async () => {
  let queue = [];
  let failWrite = false;
  const storage = { async get(key) { return key.endsWith(":reviews_v1") ? [] : structuredClone(queue); }, async set(_key, value) {
    if (failWrite) return false;
    queue = structuredClone(value); return true;
  } };
  const remote = createStationRemote({ storage, fetchImpl: async (_url, init) => makeJsonResponse(201, { id: JSON.parse(init.body).result.id }) });
  remote.setToken("token");
  await remote.enqueueResult({ sessionId: "session", studentId: "s", result: sampleSessionResult() });
  failWrite = true;
  const res = await remote.flushQueue({ sessionId: "session" });
  assert.equal(res.ok, false);
  assert.equal(res.error, "storage_write_failed");
  assert.equal(res.remainingCount, 1);
  assert.equal(queue.length, 1);
});

test("queue chỉ báo lưu bền sau commit IndexedDB; abort không dùng bản local cũ", async () => {
  const local = createFakeLocalStorage();
  local.setItem("first_aide:station_pending_queue_v1", JSON.stringify([{ id: "stale" }]));
  const indexedDB = { open() {
    const request = {};
    queueMicrotask(() => {
      request.result = { transaction(_name, mode) {
        const tx = { objectStore() { return {
          get() { const req = { result: undefined }; queueMicrotask(() => req.onsuccess?.()); return req; },
          put() { const req = {}; queueMicrotask(() => { req.onsuccess?.(); queueMicrotask(() => tx.onabort?.()); }); return req; },
        }; } };
        return tx;
      } };
      request.onsuccess?.();
    });
    return request;
  } };
  const storage = createStorage({ indexedDB, localStorage: local });
  const remote = createStationRemote({ storage });
  const result = await remote.enqueueResult({ sessionId: "session", studentId: "s", result: sampleSessionResult() });
  assert.equal(result.persisted, false);
  assert.equal(result.error, "storage_write_failed");
  assert.deepEqual(JSON.parse(local.getItem("first_aide:station_pending_queue_v1")), [{ id: "stale" }]);
});

test("lỗi đọc IndexedDB không dùng fallback để ghi đè hàng đợi", async () => {
  const local = createFakeLocalStorage();
  let writes = 0;
  const indexedDB = { open() { const req = {}; queueMicrotask(() => {
    req.result = { transaction() { return { objectStore() { return {
      get() { const op = {}; queueMicrotask(() => op.onerror?.()); return op; },
      put() { writes++; const op = {}; queueMicrotask(() => op.onerror?.()); return op; },
    }; } }; } }; req.onsuccess?.();
  }); return req; } };
  const remote = createStationRemote({ storage: createStorage({ indexedDB, localStorage: local }) });
  const result = await remote.enqueueResult({ sessionId: "session", studentId: "s", result: sampleSessionResult() });
  assert.equal(result.error, "storage_read_failed");
  assert.equal(result.persisted, false);
  assert.equal(writes, 0);
});

test("lỗi tạm thời dừng FIFO, lưu backoff qua reload và retry giữ nguyên định danh", async () => {
  const local = createFakeLocalStorage();
  let now = 1000;
  let status = 503;
  const sent = [];
  const fetchImpl = async (_url, init) => { const body = JSON.parse(init.body); sent.push(body); return makeJsonResponse(status, status === 503 ? { error: "result_insert_failed" } : { id: body.result.id }); };
  const makeRemote = () => createStationRemote({ storage: createStorage({ indexedDB: null, localStorage: local }), fetchImpl, now: () => now });
  let remote = makeRemote();
  remote.setToken("token");
  const first = { sessionId: "s1", studentId: "stu-1", result: sampleSessionResult({ id: "11111111-1111-4111-8111-111111111111" }) };
  await remote.enqueueResult(first);
  await remote.enqueueResult({ ...first, studentId: "stu-2", result: sampleSessionResult({ id: "22222222-2222-4222-8222-222222222222" }) });
  const failed = await remote.flushQueue({ sessionId: "s1" });
  assert.equal(failed.sentCount, 0);
  assert.equal(sent.length, 1);
  remote = makeRemote(); remote.setToken("token");
  status = 201;
  await remote.flushQueue({ sessionId: "s1" });
  assert.equal(sent.length, 1);
  now += 1000;
  const recovered = await remote.flushQueue({ sessionId: "s1" });
  assert.equal(recovered.sentCount, 2);
  assert.deepEqual(sent[0], sent[1]);
});

test("401 và session mismatch dừng hàng đợi, không cách ly hay đổi danh tính", async () => {
  for (const response of [makeJsonResponse(401, { error: "station_closed" }), makeJsonResponse(409, { error: "session_mismatch" })]) {
    let calls = 0;
    const storage = createStorage({ indexedDB: null, localStorage: createFakeLocalStorage() });
    const remote = createStationRemote({ storage, fetchImpl: async () => { calls++; return response; } });
    remote.setToken("token");
    await remote.enqueueResult({ sessionId: "s1", studentId: "student", result: sampleSessionResult() });
    await remote.enqueueResult({ sessionId: "s1", studentId: "other", result: sampleSessionResult({ id: "22222222-2222-4222-8222-222222222222" }) });
    const before = await remote.getQueue();
    const result = await remote.flushQueue({ sessionId: "s1" });
    assert.equal(result.ok, false);
    assert.equal(calls, 1);
    assert.deepEqual(await remote.getQueue(), before);
  }
});

test("lỗi dữ liệu gửi trực tiếp được giữ bền để đối soát", async () => {
  const storage = createStorage({ indexedDB: null, localStorage: createFakeLocalStorage() });
  const remote = createStationRemote({ storage, fetchImpl: async () => makeJsonResponse(404, { error: "student_not_found" }) });
  remote.setToken("token");
  const res = await remote.sendResult({ sessionId: "s1", studentId: "student", result: sampleSessionResult() });
  assert.equal(res.persisted, true);
  const queue = await remote.getQueue();
  assert.equal(queue.length, 1);
  assert.equal(queue[0].studentId, "student");
  assert.equal(queue[0].reconciliation.error, "student_not_found");
});

test("UUID trùng khác học viên không ghi đè lượt chưa đồng bộ", async () => {
  const remote = createStationRemote({ storage: createStorage({ indexedDB: null, localStorage: createFakeLocalStorage() }) });
  const result = sampleSessionResult();
  await remote.enqueueResult({ sessionId: "s1", studentId: "first", result });
  const original = await remote.getQueue();
  const collision = await remote.enqueueResult({ sessionId: "s1", studentId: "second", result });
  assert.equal(collision.persisted, false);
  assert.equal(collision.error, "result_id_conflict");
  assert.deepEqual(await remote.getQueue(), original);
});

test("server xác nhận nhưng xóa hàng đợi thất bại vẫn báo pending thực tế", async () => {
  let queue = [];
  let failWrite = false;
  const storage = { async get(key) { return key.endsWith(":reviews_v1") ? [] : structuredClone(queue); }, async set(_key, value) {
    if (failWrite) return false;
    queue = structuredClone(value); return true;
  } };
  const remote = createStationRemote({ storage, fetchImpl: async (_url, init) => makeJsonResponse(200, { id: JSON.parse(init.body).result.id, duplicate: true }) });
  remote.setToken("token");
  const entry = { sessionId: "s1", studentId: "student", result: sampleSessionResult() };
  await remote.enqueueResult(entry);
  failWrite = true;
  const sent = await remote.sendResult(entry);
  assert.equal(sent.ok, true);
  assert.equal(sent.pendingCount, 1);
  assert.equal(sent.queueError, "storage_write_failed");
  assert.equal(queue.length, 1);
});

test("lỗi permanent sau retry trực tiếp gắn metadata vào đúng mục đã tồn tại", async () => {
  const storage = createStorage({ indexedDB: null, localStorage: createFakeLocalStorage() });
  const remote = createStationRemote({ storage, fetchImpl: async () => makeJsonResponse(404, { error: "student_not_found" }) });
  remote.setToken("token");
  const entry = { sessionId: "s1", studentId: "student", result: sampleSessionResult() };
  await remote.enqueueResult(entry);
  const original = (await remote.getQueue())[0];
  await remote.sendResult(entry);
  const updated = (await remote.getQueue())[0];
  const { reconciliation, ...unchanged } = updated;
  assert.deepEqual(unchanged, original);
  assert.deepEqual(reconciliation, { kind: "permanent", status: 404, error: "student_not_found" });
});

test("phản hồi 200 sai UUID không được coi là xác nhận hoặc xóa hàng đợi", async () => {
  const storage = createStorage({ indexedDB: null, localStorage: createFakeLocalStorage() });
  const remote = createStationRemote({ storage, fetchImpl: async () => makeJsonResponse(200, { id: "wrong" }) });
  remote.setToken("token");
  const entry = { sessionId: "s1", studentId: "student", result: sampleSessionResult() };
  await remote.enqueueResult(entry);
  const flush = await remote.flushQueue({ sessionId: "s1" });
  assert.equal(flush.ok, false);
  assert.equal(flush.remainingCount, 1);
  assert.equal((await remote.getQueue())[0].result.id, entry.result.id);
});

test("lỗi đọc queue trả trạng thái không xác định thay vì phá luồng", async () => {
  const remote = createStationRemote({ storage: { async get() { throw new Error("denied"); } } });
  remote.setToken("token");
  assert.equal(await remote.getQueue(), null);
  assert.equal(await remote.getPendingCount(), null);
  const result = await remote.flushQueue({ sessionId: "s1" });
  assert.equal(result.ok, false);
  assert.equal(result.error, "storage_read_failed");
  assert.equal(result.remainingCount, null);
});

test("IndexedDB mở lỗi tạm thời phải được thử lại nhưng không ghi fallback", async () => {
  let opens = 0;
  const local = createFakeLocalStorage();
  const indexedDB = { open() { const req = {}; opens++; queueMicrotask(() => {
    if (opens === 1) { req.onerror?.(); return; }
    req.result = { transaction() { return { objectStore() { return {
      get() { const op = { result: [{ id: "existing" }] }; queueMicrotask(() => op.onsuccess?.()); return op; },
    }; } }; } }; req.onsuccess?.();
  }); return req; } };
  const storage = createStorage({ indexedDB, localStorage: local });
  const remote = createStationRemote({ storage });
  assert.equal(await remote.getQueue(), null);
  assert.deepEqual(await remote.getQueue(), [{ id: "existing" }]);
  assert.equal(opens, 2);
  assert.equal(local.getItem("first_aide:station_pending_queue_v1"), null);
});

test("queue phát hiện hai bản lưu cũ khác nhau và không gửi hay ghi đè bản nào", async () => {
  const queueStorageKey = "first_aide:station_pending_queue_v1";
  const local = createFakeLocalStorage();
  const prior = [{ id: "only-idb" }];
  const localCopy = JSON.stringify([{ id: "only-local" }]);
  local.setItem(queueStorageKey, localCopy);
  let writes = 0;
  const indexedDB = { open() {
    const req = { result: { transaction() { return { objectStore() { return {
      get() {
        const op = { result: prior };
        queueMicrotask(() => op.onsuccess());
        return op;
      },
      put() { writes++; },
    }; } }; } } };
    queueMicrotask(() => req.onsuccess());
    return req;
  } };
  const remote = createStationRemote({
    storage: createStorage({ indexedDB, localStorage: local }),
    fetchImpl: async () => { assert.fail("must not submit an ambiguous copy"); },
  });
  remote.setToken("station");
  assert.equal(await remote.getQueue(), null);
  assert.equal((await remote.flushQueue()).error, "storage_read_failed");
  assert.equal(local.getItem(queueStorageKey), localCopy);
  assert.deepEqual(prior, [{ id: "only-idb" }]);
  assert.equal(writes, 0);
});

test("queue giữ bản gốc đọc được khi dọn mirror thất bại rồi nâng cấp khi thử lại", async () => {
  const queueStorageKey = "first_aide:station_pending_queue_v1";
  const local = createFakeLocalStorage();
  let persisted = [{ id: "legacy" }];
  local.setItem(queueStorageKey, JSON.stringify(persisted));
  const remove = local.removeItem;
  local.removeItem = () => { throw new Error("legacy storage unavailable"); };
  const indexedDB = { open() {
    const req = { result: { transaction() {
      const tx = { objectStore() { return {
        get(key) {
          const op = { result: key.endsWith(":reviews_v1") ? undefined : persisted };
          queueMicrotask(() => op.onsuccess());
          return op;
        },
        put(next) {
          queueMicrotask(() => {
            persisted = next;
            tx.oncomplete();
          });
          return {};
        },
      }; } };
      return tx;
    } } };
    queueMicrotask(() => req.onsuccess());
    return req;
  } };
  const makeRemote = () => createStationRemote({ storage: createStorage({ indexedDB, localStorage: local }) });
  const args = { studentId: "sample", sessionId: "sample-session", result: sampleSessionResult() };
  assert.equal((await makeRemote().enqueueResult(args)).persisted, false);
  assert.deepEqual(await makeRemote().getQueue(), [{ id: "legacy" }]);
  local.removeItem = remove;
  const enqueued = await makeRemote().enqueueResult(args);
  assert.equal(enqueued.persisted, true);
  assert.equal(local.getItem(queueStorageKey), null);
  const queue = await makeRemote().getQueue();
  assert.equal(queue.length, 2);
  assert.equal(queue[0].id, "legacy");
  assert.equal(queue[1].studentId, "sample");
});

test("invalid_session_id và legacy thiếu session được cách ly, không chặn mục hợp lệ", async () => {
  const local = createFakeLocalStorage();
  const storage = createStorage({ indexedDB: null, localStorage: local });
  const legacy = { id: "legacy", classId: "class", studentId: "old", result: sampleSessionResult({ id: "33333333-3333-4333-8333-333333333333" }) };
  await storage.set("station_pending_queue_v1", [legacy]);
  const calls = [];
  const remote = createStationRemote({ storage, fetchImpl: async (_url, init) => {
    const body = JSON.parse(init.body); calls.push(body);
    return body.studentId === "bad" ? makeJsonResponse(400, { error: "invalid_session_id" }) : makeJsonResponse(201, { id: body.result.id });
  } });
  remote.setToken("token");
  await remote.enqueueResult({ classId: "class", sessionId: "bad-id", studentId: "bad", result: sampleSessionResult() });
  await remote.enqueueResult({ classId: "class", sessionId: "s1", studentId: "good", result: sampleSessionResult({ id: "22222222-2222-4222-8222-222222222222" }) });
  const res = await remote.flushQueue({ classId: "class" });
  assert.equal(res.sentCount, 1);
  assert.deepEqual(calls.map((c) => c.studentId), ["bad", "good"]);
  const queue = await remote.getQueue();
  assert.equal(queue.length, 2);
  assert.equal(queue[0].sessionId, undefined);
  assert.equal(queue[0].studentId, "old");
  assert.equal(queue[0].reconciliation.error, "missing_session_id");
  assert.equal(queue[1].reconciliation.error, "invalid_session_id");
});


test("station live: lỗi đọc storage chặn gửi để bảo vệ hold, không cho thoát mù", async () => {
  await withLiveLocation(async () => {
    let heartbeats = 0;
    const remote = createStationRemote({ storage: { async get() { throw new Error("denied"); } }, fetchImpl: async (url, init) => {
      if (url.endsWith("/open")) return makeJsonResponse(200, { stationToken: "token", stationId: "station", class: { id: "class", name: "Lớp", kind: "thuong", under18: false }, session: { id: "s1", kind: "tap" }, assignment: { module: "cpr", level: 2, prop: "bup-be" } });
      if (url.endsWith("/heartbeat")) { heartbeats++; return makeJsonResponse(204, null); }
      if (url.endsWith("/results")) return makeJsonResponse(201, { id: JSON.parse(init.body).result.id });
      if (url.endsWith("/roster")) return makeJsonResponse(200, { students: [] });
      return makeJsonResponse(204, null);
    } });
    setStationRemote(remote);
    const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
    const qr = await verifyStationQr("valid-token");
    const opened = await openStationSession(store, { classKey: qr.classKey, stationNumber: 2, pin: "2468" });
    assert.equal(opened.ok, true);
    assert.equal(heartbeats, 0);
    const roster = await getClassRoster(store);
    assert.equal(roster.pendingCount, null);
    const result = await recordStationTurnResult(store, { learner: { id: "student", label: "Tên" }, sessionId: "s1", outcome: "pass" });
    assert.equal(result.synced, false);
    assert.equal(await getPendingStationResults(store), null);
    const retry = await retrySyncPendingResults(store);
    assert.equal(retry.ok, false);
    assert.equal(retry.error, "storage_read_failed");
    const exit = await exitStationMode(store, { pin: "2468" });
    assert.equal(exit.ok, false);
    assert.equal(exit.reason, "storage_read_failed");
    await exitStationMode(store, { pin: "2468", forceWithPending: true });
  });
});

test("không đổi học viên live đã lưu vào hàng đợi", async () => {
  await withLiveLocation(async () => {
    let stored = [];
    let failWrite = false;
    const storage = { async get() { return structuredClone(stored); }, async set(_key, value) {
      if (failWrite) return false; stored = structuredClone(value); return true;
    } };
    const remote = createStationRemote({ storage, fetchImpl: async (url) => {
      if (url.endsWith("/open")) return makeJsonResponse(200, { stationToken: "token", stationId: "station", class: { id: "class", name: "Lớp", kind: "thuong", under18: false }, session: { id: "s1", kind: "tap" }, assignment: { module: "cpr", level: 2, prop: "bup-be" } });
      return makeJsonResponse(204, null);
    } });
    setStationRemote(remote);
    const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
    const qr = await verifyStationQr("valid-token");
    await openStationSession(store, { classKey: qr.classKey, stationNumber: 2, pin: "2468" });
    setStationOnlineOverride(store, false);
    const original = await recordStationTurnResult(store, { learner: { id: "first", label: "Người đầu" }, sessionId: "s1", outcome: "pass" });
    assert.equal(original.persisted, true);
    failWrite = true;
    assert.equal(await reassignLastTurnLearner(store, { id: "second", label: "Người sau" }), null);
    assert.equal((await getStationSession(store)).session.lastTurnRecord.learnerId, "first");
    assert.equal(stored[0].studentId, "first");
    failWrite = false;
    const corrected = await reassignLastTurnLearner(store, { id: "second", label: "Người sau" });
    assert.equal(corrected, null);
    assert.equal(stored[0].studentId, "first");
    assert.equal((await getStationSession(store)).session.lastTurnRecord.learnerId, "first");
    await exitStationMode(store, { pin: "2468", forceWithPending: true });
  });
});


test("Vẫn thoát khi không đọc được queue: đóng trạm, giữ nguyên mọi kết quả", async () => {
  await withLiveLocation(async () => {
    const original = [{ id: "original", sessionId: "s1", studentId: "student", result: sampleSessionResult() }];
    let writes = 0;
    let closed = 0;
    let readDenied = true;
    const remote = createStationRemote({ storage: { async get() { if (readDenied) throw new Error("read denied"); return structuredClone(original); }, async set() { writes++; return true; } }, fetchImpl: async (url) => {
      if (url.endsWith("/open")) return makeJsonResponse(200, { stationToken: "token", stationId: "station", class: { id: "class", name: "Lớp", kind: "thuong", under18: false }, session: { id: "s1", kind: "tap" }, assignment: { module: "cpr", level: 2, prop: "bup-be" } });
      if (url.endsWith("/close")) closed++;
      return makeJsonResponse(204, null);
    } });
    setStationRemote(remote);
    const store = createStore({ storage: createStorage({ indexedDB: null, localStorage: null }) });
    const qr = await verifyStationQr("valid-token");
    await openStationSession(store, { classKey: qr.classKey, stationNumber: 2, pin: "2468" });
    const exit = await exitStationMode(store, { pin: "2468", forceWithPending: true });
    assert.equal(exit.ok, true);
    assert.equal(exit.preservedPendingCount, null);
    assert.equal(closed, 1);
    assert.equal(writes, 0);
    readDenied = false;
    assert.deepEqual(await remote.getQueue(), original);
  });
});
