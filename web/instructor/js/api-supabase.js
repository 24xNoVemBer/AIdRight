/**
 * Lớp dữ liệu Supabase cho Web Giảng viên (Khu D).
 * Khớp 100% tên hàm và hình dạng dữ liệu trả về với createInstructorApi() bản fixture,
 * tuân thủ Hợp đồng dữ liệu trong docs/plans/2026-11-26-backend-d1.md.
 *
 * Nguyên tắc bảo mật bắt buộc:
 * - Lớp có học viên dưới 18 tuổi (under18 = true): tuyệt đối không bao giờ gửi hay hiện tên người, chỉ dùng mã số.
 * - Không bao giờ ghi log mã QR hay mật khẩu.
 */

import { buildCsvDocument } from "./csv.js";

const DEFAULT_QR_HELP_TEXT = "Quét bằng app để mở trạm. Mã hết hạn sau 10 phút.";

const CONTROL_NOTE = Object.freeze({
  title: "Lớp đối chứng",
  body: "Lớp này học bằng video và tờ rơi ở ngoài app. Trạm chỉ dùng để làm ba bài kiểm tra, không có buổi Tập.",
});

const CLASS_KIND_TO_UI = {
  thuong: "Thường",
  "thi-diem-can-thiep": "Thí điểm – can thiệp",
  "thi-diem-doi-chung": "Thí điểm – đối chứng",
};

const SESSION_KIND_TO_UI = {
  tap: "Tập",
  "kiem-tra-truoc": "Kiểm tra trước",
  "kiem-tra-sau": "Kiểm tra sau",
  "kiem-tra-sau-2-tuan": "Kiểm tra sau 2 tuần",
};

const SESSION_KIND_ORDER = {
  "kiem-tra-truoc": 1,
  tap: 2,
  "kiem-tra-sau": 3,
  "kiem-tra-sau-2-tuan": 4,
};

const PROP_TO_DB = {
  "Búp bê tập CPR": "bup-be",
  "Gối": "goi",
  "Thú bông": "thu-bong",
  "Khăn": "khan",
  "Áo": "ao",
};

const PROP_TO_UI = {
  "bup-be": "Búp bê tập CPR",
  goi: "Gối",
  "thu-bong": "Thú bông",
  khan: "Khăn",
  ao: "Áo",
};

const LIVE_STUDENT_STATUS_TO_UI = {
  "chua-tap": { state: "notyet", statusText: "Chưa tập" },
  "dang-tap": { state: "active", statusText: "Đang tập" },
  dat: { state: "pass", statusText: "Đạt" },
  "chua-dat": { state: "fail", statusText: "Chưa đạt" },
};

function normalizeStudentCodeLocal(raw, fallbackIndex = 1) {
  const cleaned = String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");
  if (/^[A-Z0-9]+-[0-9]+$/.test(cleaned)) {
    return cleaned;
  }
  return `HS-${String(fallbackIndex).padStart(2, "0")}`;
}

function mapUiTypeToDbKind(typeStr) {
  const clean = String(typeStr || "").trim().toLowerCase();
  if (clean.includes("đối chứng") || clean === "thi-diem-doi-chung") {
    return "thi-diem-doi-chung";
  }
  if (clean.includes("can thiệp") || clean === "thi-diem-can-thiep") {
    return "thi-diem-can-thiep";
  }
  return "thuong";
}

function mapDbKindToUiType(kind) {
  return CLASS_KIND_TO_UI[kind] || "Thường";
}

function mapUiModuleToDb(moduleStr) {
  const clean = String(moduleStr || "").trim().toLowerCase();
  if (clean.includes("cầm máu") || clean === "cam-mau") {
    return "cam-mau";
  }
  return "cpr";
}

function mapDbModuleToShortUi(moduleCode) {
  return moduleCode === "cam-mau" ? "Cầm máu bằng ép trực tiếp" : "CPR";
}

function mapDbModuleToFullUi(moduleCode) {
  return moduleCode === "cam-mau"
    ? "Cầm máu bằng ép trực tiếp"
    : "Hồi sinh tim phổi (CPR)";
}

function mapUiLevelToDb(levelVal) {
  const num = Number(String(levelVal || "").replace(/[^0-9]/g, ""));
  if (num === 1 || num === 2 || num === 3) {
    return num;
  }
  return 2;
}

function mapDbLevelToUi(levelNum) {
  const num = Number(levelNum);
  if (num === 1 || num === 2 || num === 3) {
    return `Cấp ${num}`;
  }
  return "Cấp 2";
}

function mapUiPropToDb(propStr) {
  const clean = String(propStr || "").trim();
  if (!clean) {
    return null;
  }
  return PROP_TO_DB[clean] || clean;
}

function mapDbPropToUi(propCode) {
  if (!propCode) {
    return "Búp bê tập CPR";
  }
  return PROP_TO_UI[propCode] || propCode;
}

function mapVariantToLabel(variant) {
  if (variant === "nguoi-lon") {
    return "Người lớn";
  }
  if (variant === "tre-em") {
    return "Trẻ em";
  }
  if (variant === "duoi-nuoc") {
    return "Đuối nước";
  }
  return "";
}

function formatDateObjToUi(d) {
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function formatDateObjToIso(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseUiDateToIso(input, fallbackDate = new Date()) {
  const raw = String(input || "").trim();
  if (!raw) {
    return formatDateObjToIso(fallbackDate);
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return raw.slice(0, 10);
  }
  const m = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    const day = String(Number(m[1])).padStart(2, "0");
    const month = String(Number(m[2])).padStart(2, "0");
    return `${m[3]}-${month}-${day}`;
  }
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return formatDateObjToIso(parsed);
  }
  return formatDateObjToIso(fallbackDate);
}

function formatIsoDateToUi(iso) {
  if (!iso) {
    return "–";
  }
  const raw = String(iso).trim();
  const datePart = raw.slice(0, 10);
  const m = datePart.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    return `${Number(m[3])}/${Number(m[2])}/${m[1]}`;
  }
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return formatDateObjToUi(parsed);
  }
  return raw;
}

function formatShortDayMonth(iso) {
  if (!iso) {
    return "";
  }
  const raw = String(iso).trim().slice(0, 10);
  const m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    return `${Number(m[3])}/${Number(m[2])}`;
  }
  return formatIsoDateToUi(iso);
}

function formatAttemptTimestamp(iso) {
  if (!iso) {
    return "–";
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return formatIsoDateToUi(iso);
  }
  const day = parsed.getDate();
  const month = parsed.getMonth() + 1;
  const hh = parsed.getHours();
  const mm = String(parsed.getMinutes()).padStart(2, "0");
  return `${day}/${month} · ${hh}:${mm}`;
}

function mapSessionStatus(dbStatus) {
  if (dbStatus === "dang-dien-ra") {
    return {
      status: "running",
      statusText: "Đang chạy",
      actionLabel: "Mở buổi học",
      actionKind: "primary",
    };
  }
  if (dbStatus === "da-xong") {
    return {
      status: "done",
      statusText: "Đã xong",
      actionLabel: "Xem",
      actionKind: "text",
    };
  }
  return {
    status: "not_started",
    statusText: "Chưa bắt đầu",
    actionLabel: "Bắt đầu buổi",
    actionKind: "secondary",
  };
}

function unwrapSingleRow(data) {
  if (Array.isArray(data)) {
    return data[0] || null;
  }
  return data || null;
}

function slugifyClassName(input) {
  return (
    String(input || "lop")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, "d")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "lop"
  );
}

function extractMainErrorFromTurn(tr) {
  const payload = tr?.payload && typeof tr.payload === "object" ? tr.payload : {};
  const dangerErrors = Array.isArray(payload.dangerErrors) ? payload.dangerErrors : [];
  if (dangerErrors.length > 0) {
    const labels = dangerErrors
      .map((d) => String(d.shortLabel || d.label || d.code || "").trim())
      .filter(Boolean);
    if (labels.length > 0) {
      return labels.join("; ");
    }
  }
  const timeline = Array.isArray(payload.timeline) ? payload.timeline : [];
  const warnEvents = timeline
    .filter((ev) => ev && (ev.severity === "danger" || ev.severity === "warn"))
    .map((ev) => String(ev.label || ev.chipLabel || "").trim())
    .filter(Boolean);
  if (warnEvents.length > 0) {
    return warnEvents[0];
  }
  const handsOff = Number(payload.metrics?.handsOffCount || 0);
  if (handsOff > 0) {
    return `Tay rời ngực ${handsOff} lần`;
  }
  return "–";
}

function buildStudentSummary(studentRow, turns, sessionKindById, under18, defaultModuleCode) {
  const sortedTurns = [...turns].sort((a, b) =>
    String(a.recorded_at || "").localeCompare(String(b.recorded_at || ""))
  );

  const attempts = sortedTurns.map((tr) => {
    const payload = tr?.payload && typeof tr.payload === "object" ? tr.payload : {};
    const dangerErrors = Array.isArray(payload.dangerErrors) ? payload.dangerErrors : [];
    const sessionKind =
      sessionKindById.get(tr.class_session_id) || (tr.is_test ? "kiem-tra-truoc" : "tap");
    const moduleShort = mapDbModuleToShortUi(tr.module || defaultModuleCode);
    const variantLabel = mapVariantToLabel(payload.variant);
    const isTestSession = Boolean(tr.is_test) || sessionKind !== "tap";

    const lesson = isTestSession
      ? `${SESSION_KIND_TO_UI[sessionKind] || "Kiểm tra"} · ${moduleShort}`
      : `${moduleShort} cấp ${tr.level || 2}${variantLabel ? ` · ${variantLabel}` : ""}`;

    let chipStatus = "warn";
    let chipLabel = "Chưa đạt";
    if (dangerErrors.length > 0) {
      chipStatus = "danger";
      chipLabel = `${dangerErrors.length} lỗi nguy hiểm`;
    } else if (isTestSession) {
      chipStatus = "ok";
      chipLabel = "Không lỗi nguy hiểm";
    } else if (tr.outcome === "pass") {
      chipStatus = "ok";
      chipLabel = "Đạt";
    } else if (tr.outcome === "interrupted") {
      chipStatus = "warn";
      chipLabel = "Gián đoạn";
    }

    return {
      date: formatAttemptTimestamp(tr.recorded_at),
      lesson,
      chipStatus,
      chipLabel,
      mainError: extractMainErrorFromTurn(tr),
    };
  });

  const passedTurns = sortedTurns.filter((t) => t.outcome === "pass");
  let achievedLevel = "Chưa tập";
  if (passedTurns.length > 0) {
    const best = passedTurns.reduce((acc, cur) =>
      Number(cur.level || 0) >= Number(acc.level || 0) ? cur : acc
    );
    const variantLabel = mapVariantToLabel(best.payload?.variant);
    achievedLevel = `${mapDbModuleToShortUi(best.module || defaultModuleCode)} · Cấp ${best.level || 1}${
      variantLabel ? ` (${variantLabel})` : ""
    }`;
  } else if (sortedTurns.length > 0) {
    achievedLevel = "Chưa đạt";
  }

  const attemptSummary =
    sortedTurns.length === 0
      ? "0 lượt"
      : `${sortedTurns.length} lượt, ${passedTurns.length} lượt đạt`;

  const errorCounts = new Map();
  for (const att of attempts) {
    if (att.mainError && att.mainError !== "–") {
      errorCounts.set(att.mainError, (errorCounts.get(att.mainError) || 0) + 1);
    }
  }
  let frequentError = "–";
  let bestCount = 0;
  for (const [label, count] of errorCounts.entries()) {
    if (count > bestCount) {
      bestCount = count;
      frequentError = label;
    }
  }

  const latestByKind = new Map();
  for (const tr of sortedTurns) {
    const kind = sessionKindById.get(tr.class_session_id);
    if (kind && kind !== "tap") {
      latestByKind.set(kind, tr);
    }
  }
  const beforeAfter = [];
  const preTurn = latestByKind.get("kiem-tra-truoc");
  const postTurn = latestByKind.get("kiem-tra-sau");
  if (preTurn || postTurn) {
    const formatTestLine = (label, turn) => {
      if (!turn) {
        return `${label}: chưa có dữ liệu.`;
      }
      const count = Array.isArray(turn.payload?.dangerErrors)
        ? turn.payload.dangerErrors.length
        : 0;
      return `${label}: ${count} lỗi nguy hiểm.`;
    };
    beforeAfter.push(formatTestLine("Kiểm tra trước", preTurn));
    beforeAfter.push(formatTestLine("Kiểm tra sau", postTurn));
  }

  const latestTurn = sortedTurns[sortedTurns.length - 1] || null;
  const baseStudent = {
    id: studentRow.id,
    code: studentRow.code,
    achievedLevel,
    practiceDate: latestTurn ? formatIsoDateToUi(latestTurn.recorded_at) : "–",
    moduleName: mapDbModuleToFullUi(latestTurn?.module || defaultModuleCode),
    remainingErrors: frequentError,
    attemptSummary,
    frequentError,
    beforeAfter,
    attempts,
  };

  if (!under18) {
    baseStudent.displayName = studentRow.display_name || studentRow.code;
  }

  return baseStudent;
}

function formatResearchMetricCell(row) {
  if (!row) {
    return "–";
  }
  const metrics = row.metrics && typeof row.metrics === "object" ? row.metrics : null;
  if (metrics && typeof metrics.dangerErrorCount === "number") {
    return `${metrics.dangerErrorCount} lỗi nguy hiểm`;
  }
  if (metrics && Array.isArray(metrics.dangerErrors)) {
    return `${metrics.dangerErrors.length} lỗi nguy hiểm`;
  }
  if (row.score !== null && row.score !== undefined) {
    return `${row.score} điểm`;
  }
  if (row.outcome === "pass") {
    return "Đạt";
  }
  if (row.outcome === "fail") {
    return "Chưa đạt";
  }
  if (row.outcome === "interrupted") {
    return "Gián đoạn";
  }
  return "–";
}

function assertNoError(error, fallbackMessage) {
  if (error) {
    throw new Error(error.message || fallbackMessage);
  }
}

export function createSupabaseInstructorApi(client) {
  if (!client) {
    throw new Error("createSupabaseInstructorApi yêu cầu truyền đối tượng client Supabase.");
  }

  // Giữ mã QR vừa tạo trong bộ nhớ phiên để cấp cho D4 (máy chủ chỉ lưu hash). Không bao giờ log.
  const qrCacheByClass = new Map();
  const qrCacheBySession = new Map();
  let cachedInstructor = null;

  async function resolveCurrentUserId() {
    if (cachedInstructor?.id) {
      return cachedInstructor.id;
    }
    if (client.auth && typeof client.auth.getUser === "function") {
      const { data } = await client.auth.getUser();
      if (data?.user?.id) {
        cachedInstructor = {
          ...(cachedInstructor || {}),
          id: data.user.id,
          email: data.user.email || cachedInstructor?.email || "",
          loggedIn: true,
        };
        return data.user.id;
      }
    }
    if (client.auth && typeof client.auth.getSession === "function") {
      const { data } = await client.auth.getSession();
      if (data?.session?.user?.id) {
        cachedInstructor = {
          ...(cachedInstructor || {}),
          id: data.session.user.id,
          email: data.session.user.email || cachedInstructor?.email || "",
          loggedIn: true,
        };
        return data.session.user.id;
      }
    }
    return null;
  }

  async function loadOrgNameMap() {
    const orgByInstructorId = new Map();
    const orgNameById = new Map();
    try {
      const [instRes, orgRes] = await Promise.all([
        client.from("instructors").select("id, org_id, display_name"),
        client.from("orgs").select("id, name"),
      ]);
      for (const org of orgRes?.data || []) {
        orgNameById.set(org.id, org.name);
      }
      for (const inst of instRes?.data || []) {
        orgByInstructorId.set(inst.id, orgNameById.get(inst.org_id) || "");
      }
    } catch {
      // Bỏ qua nếu client giả chưa mock bảng instructors/orgs
    }
    return { orgByInstructorId, orgNameById };
  }

  function storeQrCache(classId, sessionId, qrToken, qrExpiresAt, seq) {
    const entry = {
      classId,
      sessionId,
      qrToken,
      qrExpiresAt: qrExpiresAt || null,
      qrSeq: seq,
    };
    if (classId) {
      qrCacheByClass.set(classId, entry);
    }
    if (sessionId) {
      qrCacheBySession.set(sessionId, entry);
    }
    return entry;
  }

  async function resolveLiveSessionId(classId, explicitSessionId = null) {
    if (explicitSessionId) {
      return explicitSessionId;
    }
    const cached = qrCacheByClass.get(classId);
    if (cached?.sessionId) {
      return cached.sessionId;
    }
    const { data, error } = await client
      .from("class_sessions")
      .select("id, status")
      .eq("class_id", classId)
      .eq("status", "dang-dien-ra");
    assertNoError(error, "Không tìm thấy buổi học đang diễn ra.");
    const rows = Array.isArray(data) ? data : data ? [data] : [];
    return rows[0]?.id || null;
  }

  async function loadClassRow(classId) {
    if (classId) {
      const res = await client
        .from("classes")
        .select("*")
        .eq("id", classId)
        .maybeSingle();
      if (!res?.error && res?.data) {
        return unwrapSingleRow(res.data);
      }
    }
    const fallbackRes = await client
      .from("classes")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1);
    if (fallbackRes?.error) {
      return null;
    }
    return unwrapSingleRow(fallbackRes?.data);
  }

  function buildClassObject(clsRow, { orgName = "", sessions = [], students = [], turns = [] } = {}) {
    const under18 = Boolean(clsRow.under18);
    const isControl = clsRow.kind === "thi-diem-doi-chung";
    const activeStudents = students.filter((s) => !s.merged_into && !s.is_temp);
    const studentCount = activeStudents.length;

    const passedStudentIds = new Set(
      turns.filter((t) => t.outcome === "pass").map((t) => t.student_id)
    );

    const sessionKindById = new Map(sessions.map((s) => [s.id, s.kind]));
    const turnsBySessionId = new Map();
    const turnsByStudentId = new Map();
    for (const tr of turns) {
      if (!turnsBySessionId.has(tr.class_session_id)) {
        turnsBySessionId.set(tr.class_session_id, new Set());
      }
      turnsBySessionId.get(tr.class_session_id).add(tr.student_id);

      if (!turnsByStudentId.has(tr.student_id)) {
        turnsByStudentId.set(tr.student_id, []);
      }
      turnsByStudentId.get(tr.student_id).push(tr);
    }

    const sortedSessions = [...sessions].sort((a, b) => {
      const dateCmp = String(a.scheduled_on || "").localeCompare(String(b.scheduled_on || ""));
      if (dateCmp !== 0) {
        return dateCmp;
      }
      return (SESSION_KIND_ORDER[a.kind] || 99) - (SESSION_KIND_ORDER[b.kind] || 99);
    });

    const uiSessions = sortedSessions.map((s) => {
      const mapped = mapSessionStatus(s.status);
      const receivedCount = turnsBySessionId.get(s.id)?.size || 0;
      return {
        id: s.id,
        date: formatIsoDateToUi(s.scheduled_on),
        kind: SESSION_KIND_TO_UI[s.kind] || "Tập",
        status: mapped.status,
        statusText: mapped.statusText,
        received: mapped.status === "not_started" ? "–" : `${receivedCount}/${studentCount}`,
        actionLabel: mapped.actionLabel,
        actionKind: mapped.actionKind,
      };
    });

    const preSession = sortedSessions.find((s) => s.kind === "kiem-tra-truoc");
    const postSession = sortedSessions.find((s) => s.kind === "kiem-tra-sau");
    const delayedSession = sortedSessions.find((s) => s.kind === "kiem-tra-sau-2-tuan");
    const firstDateIso = sortedSessions[0]?.scheduled_on || clsRow.created_at;

    const uiStudents = activeStudents.map((st) =>
      buildStudentSummary(
        st,
        turnsByStudentId.get(st.id) || [],
        sessionKindById,
        under18,
        clsRow.assigned_module
      )
    );

    return {
      id: clsRow.id,
      name: clsRow.name,
      org: orgName,
      date: formatIsoDateToUi(firstDateIso),
      location: "",
      type: mapDbKindToUiType(clsRow.kind),
      status: clsRow.status === "done" ? "done" : "open",
      under18,
      studentCount,
      passedDisplay: isControl ? "chỉ kiểm tra" : `${passedStudentIds.size}/${studentCount}`,
      stationCount: Number(clsRow.station_count || 0),
      detailState: isControl ? "doi-chung" : "can-thiep",
      testSchedule: {
        pre: preSession ? formatIsoDateToUi(preSession.scheduled_on) : "",
        post: postSession ? formatIsoDateToUi(postSession.scheduled_on) : "",
        delayed: delayedSession ? formatIsoDateToUi(delayedSession.scheduled_on) : "",
      },
      assignment: {
        module: mapDbModuleToShortUi(clsRow.assigned_module),
        level: mapDbLevelToUi(clsRow.assigned_level),
        variant: "Đuối nước",
        prop: mapDbPropToUi(clsRow.assigned_prop),
      },
      ...(isControl ? { controlNote: { ...CONTROL_NOTE } } : {}),
      sessions: uiSessions,
      students: uiStudents,
    };
  }

  return {
    reset() {
      qrCacheByClass.clear();
      qrCacheBySession.clear();
      cachedInstructor = null;
    },

    async login({ email = "", password = "" } = {}) {
      const cleanEmail = String(email || "").trim();
      const cleanPass = String(password || "").trim();
      if (!cleanEmail || !cleanPass) {
        return {
          ok: false,
          errors: {
            email: cleanEmail ? "" : "Vui lòng nhập email.",
            password: cleanPass ? "" : "Vui lòng nhập mật khẩu.",
          },
        };
      }

      const { data, error } = await client.auth.signInWithPassword({
        email: cleanEmail,
        password: cleanPass,
      });

      if (error) {
        return {
          ok: false,
          errors: {
            email: "",
            password: "Email hoặc mật khẩu không đúng.",
          },
        };
      }

      const instructor = {
        id: data?.user?.id || null,
        email: data?.user?.email || cleanEmail,
        loggedIn: true,
      };
      cachedInstructor = instructor;
      return { ok: true, instructor };
    },

    async requestPasswordReset(email = "") {
      const cleanEmail = String(email || "").trim();
      if (!cleanEmail) {
        return {
          ok: false,
          errors: {
            email: "Vui lòng nhập email.",
          },
        };
      }

      const { error } = await client.auth.resetPasswordForEmail(cleanEmail);
      if (error) {
        return {
          ok: false,
          errors: {
            email: error.message || "Không gửi được liên kết đặt lại mật khẩu.",
          },
        };
      }

      return { ok: true, email: cleanEmail };
    },

    async listClasses({ status = "open", forceEmpty = false } = {}) {
      if (forceEmpty) {
        return { items: [], openCount: 0, doneCount: 0 };
      }

      const { data: classRows, error } = await client
        .from("classes")
        .select("*")
        .order("created_at", { ascending: false });
      assertNoError(error, "Không tải được danh sách lớp.");

      const rows = Array.isArray(classRows) ? classRows : [];
      if (rows.length === 0) {
        return { items: [], openCount: 0, doneCount: 0 };
      }

      const classIds = rows.map((c) => c.id);
      const [{ orgByInstructorId }, studentsRes, sessionsRes] = await Promise.all([
        loadOrgNameMap(),
        client.from("students").select("id, class_id, code, display_name, is_temp, merged_into").in("class_id", classIds),
        client.from("class_sessions").select("*").in("class_id", classIds),
      ]);

      const allStudents = Array.isArray(studentsRes?.data) ? studentsRes.data : [];
      const allSessions = Array.isArray(sessionsRes?.data) ? sessionsRes.data : [];
      const sessionIds = allSessions.map((s) => s.id);
      let allTurns = [];
      if (sessionIds.length > 0) {
        const turnsRes = await client
          .from("turn_results")
          .select("id, class_session_id, student_id, outcome, module, level, is_test, recorded_at, payload")
          .in("class_session_id", sessionIds);
        allTurns = Array.isArray(turnsRes?.data) ? turnsRes.data : [];
      }

      const mapped = rows.map((clsRow) => {
        const clsStudents = allStudents.filter((s) => s.class_id === clsRow.id);
        const clsSessions = allSessions.filter((s) => s.class_id === clsRow.id);
        const clsSessionIdSet = new Set(clsSessions.map((s) => s.id));
        const clsTurns = allTurns.filter((t) => clsSessionIdSet.has(t.class_session_id));
        const orgName = orgByInstructorId.get(clsRow.instructor_id) || "";
        return buildClassObject(clsRow, {
          orgName,
          sessions: clsSessions,
          students: clsStudents,
          turns: clsTurns,
        });
      });

      const openItems = mapped.filter((c) => c.status === "open");
      const doneItems = mapped.filter((c) => c.status === "done");
      const selected = status === "done" ? doneItems : openItems;

      return {
        items: selected,
        openCount: openItems.length,
        doneCount: doneItems.length,
      };
    },

    async getClassDetail(classId = null) {
      const clsRow = await loadClassRow(classId);
      if (!clsRow) {
        return null;
      }

      const [{ orgByInstructorId }, studentsRes, sessionsRes] = await Promise.all([
        loadOrgNameMap(),
        client
          .from("students")
          .select("id, class_id, code, display_name, is_temp, merged_into")
          .eq("class_id", clsRow.id),
        client.from("class_sessions").select("*").eq("class_id", clsRow.id),
      ]);

      const clsStudents = Array.isArray(studentsRes?.data) ? studentsRes.data : [];
      const clsSessions = Array.isArray(sessionsRes?.data) ? sessionsRes.data : [];
      const sessionIds = clsSessions.map((s) => s.id);
      let clsTurns = [];
      if (sessionIds.length > 0) {
        const turnsRes = await client
          .from("turn_results")
          .select("id, class_session_id, student_id, outcome, module, level, is_test, recorded_at, payload")
          .in("class_session_id", sessionIds);
        clsTurns = Array.isArray(turnsRes?.data) ? turnsRes.data : [];
      }

      return buildClassObject(clsRow, {
        orgName: orgByInstructorId.get(clsRow.instructor_id) || "",
        sessions: clsSessions,
        students: clsStudents,
        turns: clsTurns,
      });
    },

    async getCreateClassDefaults() {
      const today = new Date();
      const plus7 = new Date(today.getTime() + 7 * 86400000);
      const plus21 = new Date(today.getTime() + 21 * 86400000);
      const { orgByInstructorId, orgNameById } = await loadOrgNameMap();
      const userId = await resolveCurrentUserId();
      const defaultOrg =
        (userId && orgByInstructorId.get(userId)) ||
        Array.from(orgNameById.values())[0] ||
        "";

      return {
        name: "",
        org: defaultOrg,
        date: formatDateObjToUi(today),
        location: "",
        type: "Thí điểm – can thiệp",
        stationCount: "6",
        testPre: formatDateObjToUi(today),
        testPost: formatDateObjToUi(plus7),
        testDelayed: formatDateObjToUi(plus21),
        module: "CPR",
        level: "Cấp 2",
        prop: "Búp bê tập CPR",
        adultRosterPlaceholder:
          "Dán danh sách, mỗi dòng một tên:\nNguyễn An\nTrần Bình\nLê Chi\n…",
        defaultAdultCount: 0,
        under18Codes: [
          { code: "HS-01", consentText: "Chưa nộp" },
          { code: "HS-02", consentText: "Chưa nộp" },
          { code: "HS-03", consentText: "Chưa nộp" },
          { code: "HS-04", consentText: "Chưa nộp" },
        ],
      };
    },

    async createClass(payload = {}) {
      const name = String(payload.name || "").trim();
      const org = String(payload.org || "").trim();
      if (!name || !org) {
        return {
          ok: false,
          errors: {
            name: name ? "" : "Vui lòng nhập tên lớp.",
            org: org ? "" : "Vui lòng nhập đơn vị.",
          },
        };
      }

      const under18 = Boolean(payload.under18);
      const kind = mapUiTypeToDbKind(payload.type);
      const isControl = kind === "thi-diem-doi-chung";
      const isPilot = kind === "thi-diem-can-thiep" || isControl;
      const assignedModule = mapUiModuleToDb(payload.module);
      const assignedLevel = mapUiLevelToDb(payload.level);
      const assignedProp = mapUiPropToDb(payload.prop);
      const rawStationCount = Number(payload.stationCount);
      const stationCount = Number.isFinite(rawStationCount)
        ? Math.min(6, Math.max(1, Math.round(rawStationCount)))
        : 1;
      const instructorId = await resolveCurrentUserId();

      const classInsert = {
        ...(instructorId ? { instructor_id: instructorId } : {}),
        name,
        kind,
        under18,
        status: "open",
        assigned_module: assignedModule,
        assigned_level: assignedLevel,
        assigned_prop: assignedProp,
        station_count: stationCount,
      };

      const { data: createdRaw, error: classErr } = await client
        .from("classes")
        .insert(classInsert)
        .select()
        .single();
      assertNoError(classErr, "Không thể tạo lớp mới.");
      const createdClass = unwrapSingleRow(createdRaw);

      let studentRowsToInsert = [];
      if (under18) {
        // Lớp dưới 18 tuổi: tuyệt đối chỉ gửi code, KHÔNG bao giờ gửi cột display_name.
        const rawCodes = Array.isArray(payload.under18Codes) ? payload.under18Codes : [];
        const seenCodes = new Set();
        rawCodes.forEach((entry, idx) => {
          const code = normalizeStudentCodeLocal(
            typeof entry === "object" && entry !== null ? entry.code : entry,
            idx + 1
          );
          if (!seenCodes.has(code)) {
            seenCodes.add(code);
            studentRowsToInsert.push({
              class_id: createdClass.id,
              code,
              is_temp: false,
            });
          }
        });
      } else {
        const lines = String(payload.rosterText || "")
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        studentRowsToInsert = lines.map((displayName, idx) => ({
          class_id: createdClass.id,
          code: `HV-${String(idx + 1).padStart(2, "0")}`,
          display_name: displayName,
          is_temp: false,
        }));
      }

      let insertedStudents = [];
      if (studentRowsToInsert.length > 0) {
        const { data: stuData, error: stuErr } = await client
          .from("students")
          .insert(studentRowsToInsert)
          .select();
        assertNoError(stuErr, "Không thể lưu danh sách học viên.");
        insertedStudents = Array.isArray(stuData) ? stuData : studentRowsToInsert;
      }

      const baseDate = payload.date || formatDateObjToUi(new Date());
      const sessionDefs = isControl
        ? [
            { kind: "kiem-tra-truoc", scheduled_on: parseUiDateToIso(payload.testPre || baseDate) },
            { kind: "kiem-tra-sau", scheduled_on: parseUiDateToIso(payload.testPost || baseDate) },
            {
              kind: "kiem-tra-sau-2-tuan",
              scheduled_on: parseUiDateToIso(payload.testDelayed || baseDate),
            },
          ]
        : isPilot
          ? [
              { kind: "kiem-tra-truoc", scheduled_on: parseUiDateToIso(payload.testPre || baseDate) },
              { kind: "tap", scheduled_on: parseUiDateToIso(baseDate) },
              { kind: "kiem-tra-sau", scheduled_on: parseUiDateToIso(payload.testPost || baseDate) },
              {
                kind: "kiem-tra-sau-2-tuan",
                scheduled_on: parseUiDateToIso(payload.testDelayed || baseDate),
              },
            ]
          : [{ kind: "tap", scheduled_on: parseUiDateToIso(baseDate) }];

      const sessionRowsToInsert = sessionDefs.map((s) => ({
        class_id: createdClass.id,
        kind: s.kind,
        scheduled_on: s.scheduled_on,
        status: "chua-bat-dau",
      }));

      const { data: sessData, error: sessErr } = await client
        .from("class_sessions")
        .insert(sessionRowsToInsert)
        .select();
      assertNoError(sessErr, "Không thể tạo lịch buổi học.");
      const insertedSessions = Array.isArray(sessData) ? sessData : sessionRowsToInsert;

      const classItem = buildClassObject(createdClass, {
        orgName: org,
        sessions: insertedSessions,
        students: insertedStudents,
        turns: [],
      });
      classItem.location = payload.location || "";

      return { ok: true, classItem };
    },

    async startSession(classId, sessionId) {
      const { data, error } = await client.rpc("start_class_session", {
        p_session_id: sessionId,
      });
      assertNoError(error, "Không thể bắt đầu buổi học.");

      const rpcRow = unwrapSingleRow(data) || {};
      const qrToken = rpcRow.qr_token || "";
      const qrExpiresAt = rpcRow.qr_expires_at || null;
      const cacheEntry = storeQrCache(classId, sessionId, qrToken, qrExpiresAt, 1);

      const cls = await this.getClassDetail(classId);
      return {
        ...(cls || { id: classId }),
        classId,
        sessionId,
        qrSeed: cacheEntry.qrToken || sessionId,
        qrSeq: cacheEntry.qrSeq,
        qrExpiresAt: cacheEntry.qrExpiresAt,
        qrHelpText: DEFAULT_QR_HELP_TEXT,
      };
    },

    async endSession(classId, explicitSessionId = null) {
      const sessionId = await resolveLiveSessionId(classId, explicitSessionId);
      if (sessionId) {
        const { error } = await client.rpc("end_class_session", {
          p_session_id: sessionId,
        });
        assertNoError(error, "Không thể kết thúc buổi học.");
        qrCacheBySession.delete(sessionId);
      }
      qrCacheByClass.delete(classId);
      return this.getClassDetail(classId);
    },

    async getLiveSession(classId) {
      const [rpcRes, clsRow] = await Promise.all([
        client.rpc("live_session_view", { p_class_id: classId }),
        loadClassRow(classId),
      ]);
      assertNoError(rpcRes.error, "Không tải được dữ liệu buổi học.");

      const view = rpcRes.data && typeof rpcRes.data === "object" ? rpcRes.data : {};
      const session = view.session && typeof view.session === "object" ? view.session : null;
      const under18 = Boolean(clsRow?.under18);
      const className = clsRow?.name || classId;
      const moduleShort = mapDbModuleToShortUi(clsRow?.assigned_module);
      const levelNum = clsRow?.assigned_level || 2;

      const sessionId = session?.id || qrCacheByClass.get(classId)?.sessionId || null;
      const cachedQr =
        (sessionId && qrCacheBySession.get(sessionId)) || qrCacheByClass.get(classId) || null;
      if (sessionId && cachedQr && !qrCacheByClass.has(classId)) {
        storeQrCache(classId, sessionId, cachedQr.qrToken, cachedQr.qrExpiresAt, cachedQr.qrSeq);
      } else if (sessionId && !cachedQr) {
        storeQrCache(
          classId,
          sessionId,
          "",
          session?.qr_expires_at || session?.qrExpiresAt || null,
          1
        );
      }

      const rawStudents = Array.isArray(view.students) ? view.students : [];
      const studentNameByCode = new Map();
      for (const s of rawStudents) {
        const displayName = s.displayName ?? s.display_name ?? null;
        if (s.code && displayName) {
          studentNameByCode.set(s.code, displayName);
        }
      }

      const students = rawStudents.map((s) => {
        const mappedStatus =
          LIVE_STUDENT_STATUS_TO_UI[s.status] || LIVE_STUDENT_STATUS_TO_UI["chua-tap"];
        const isTemp = Boolean(s.isTemp ?? s.is_temp);

        if (under18) {
          return {
            id: s.id,
            code: s.code,
            state: mappedStatus.state,
            statusText: mappedStatus.statusText,
            isTemp,
          };
        }

        const rawName = s.displayName ?? s.display_name ?? s.code;
        return {
          id: s.id,
          code: s.code,
          name: isTemp ? `${rawName} (tên tạm)` : rawName,
          ...(isTemp
            ? {
                rawTempName: rawName,
                stationNote: s.stationNote || "trạm",
              }
            : {}),
          state: mappedStatus.state,
          statusText: mappedStatus.statusText,
          isTemp,
        };
      });

      const rawStations = Array.isArray(view.stations) ? view.stations : [];
      const stations = [...rawStations]
        .sort((a, b) => Number(a.number || 0) - Number(b.number || 0))
        .map((st) => {
          const num = Number(st.number || 0);
          const pendingCount = Number(st.pendingCount ?? st.pending_count ?? 0);
          const currentCode = st.currentStudentCode ?? st.current_student_code ?? null;
          let state = "online";
          let statusText = "Trực tuyến · đang chờ";

          if (!st.online) {
            state = "offline";
            statusText =
              pendingCount > 0
                ? `Mất kết nối · ${pendingCount} kết quả chờ gửi`
                : "Mất kết nối";
          } else if (pendingCount > 0) {
            state = "pending";
            statusText = `${pendingCount} kết quả chờ gửi`;
          } else if (currentCode) {
            const label = under18
              ? currentCode
              : studentNameByCode.get(currentCode) || currentCode;
            statusText = `Trực tuyến · ${label} đang tập`;
          }

          return {
            id: `st-${num}`,
            number: num,
            title: `Trạm ${num}`,
            state,
            statusText,
          };
        });

      const rosterCandidates = rawStudents
        .filter((s) => !Boolean(s.isTemp ?? s.is_temp) && s.status === "chua-tap")
        .map((s) =>
          under18
            ? { id: s.id, code: s.code }
            : {
                id: s.id,
                code: s.code,
                displayName: s.displayName ?? s.display_name ?? s.code,
              }
        );

      const sessionKindLabel = SESSION_KIND_TO_UI[session?.kind] || "Tập";
      const sessionDateShort = formatShortDayMonth(
        session?.scheduled_on || session?.scheduledOn || clsRow?.created_at
      );

      return {
        classId,
        sessionId,
        under18,
        title: `${className} · Buổi ${sessionKindLabel}${sessionDateShort ? ` ${sessionDateShort}` : ""}`,
        subtitle: `Lớp › ${className} › Buổi học · tự làm mới mỗi 10 giây`,
        lessonHeading: `Học viên · bài: ${moduleShort} cấp ${levelNum}`,
        qrSeed: cachedQr?.qrToken || sessionId || classId,
        qrSeq: cachedQr?.qrSeq || 1,
        qrExpiresAt:
          cachedQr?.qrExpiresAt || session?.qr_expires_at || session?.qrExpiresAt || null,
        qrHelpText: DEFAULT_QR_HELP_TEXT,
        stations,
        students,
        rosterCandidates,
      };
    },

    async refreshSessionQr(classId, explicitSessionId = null) {
      const sessionId = await resolveLiveSessionId(classId, explicitSessionId);
      if (!sessionId) {
        throw new Error("Không tìm thấy buổi học đang diễn ra để tạo mã QR mới.");
      }

      const { data, error } = await client.rpc("refresh_session_qr", {
        p_session_id: sessionId,
      });
      assertNoError(error, "Không thể tạo mã QR mới.");

      const rpcRow = unwrapSingleRow(data) || {};
      const qrToken = rpcRow.qr_token || "";
      const qrExpiresAt = rpcRow.qr_expires_at || null;
      const prevSeq =
        qrCacheBySession.get(sessionId)?.qrSeq || qrCacheByClass.get(classId)?.qrSeq || 1;
      const nextEntry = storeQrCache(classId, sessionId, qrToken, qrExpiresAt, prevSeq + 1);

      return {
        classId,
        sessionId,
        qrSeed: nextEntry.qrToken || sessionId,
        qrSeq: nextEntry.qrSeq,
        qrExpiresAt: nextEntry.qrExpiresAt,
        qrHelpText: DEFAULT_QR_HELP_TEXT,
      };
    },

    async pollLiveSession(classId) {
      return this.getLiveSession(classId);
    },

    async resolveTempStudent(
      classId,
      { tempId = "", mode = "merge", targetStudentId = "" } = {}
    ) {
      if (!tempId) {
        return { ok: false, error: "Không tìm thấy tên tạm cần ghép." };
      }

      if (mode === "add_new") {
        const { error } = await client
          .from("students")
          .update({ is_temp: false })
          .eq("id", tempId);
        if (error) {
          return { ok: false, error: error.message || "Không thể thêm học viên mới." };
        }
        const live = await this.getLiveSession(classId);
        return { ok: true, live };
      }

      if (!targetStudentId) {
        return { ok: false, error: "Vui lòng chọn học viên trong danh sách lớp." };
      }

      const { error } = await client.rpc("resolve_temp_student", {
        p_temp_id: tempId,
        p_target_id: targetStudentId,
      });
      if (error) {
        return { ok: false, error: error.message || "Không thể ghép tên tạm." };
      }

      const live = await this.getLiveSession(classId);
      return { ok: true, live };
    },

    async getStudentDetail(classId, studentId = null) {
      const clsRow = await loadClassRow(classId);
      if (!clsRow) {
        return null;
      }

      const [studentsRes, sessionsRes] = await Promise.all([
        client
          .from("students")
          .select("id, class_id, code, display_name, is_temp, merged_into")
          .eq("class_id", clsRow.id),
        client.from("class_sessions").select("id, kind").eq("class_id", clsRow.id),
      ]);

      const activeStudents = (Array.isArray(studentsRes?.data) ? studentsRes.data : []).filter(
        (s) => !s.merged_into
      );
      const studentRow =
        (studentId ? activeStudents.find((s) => s.id === studentId) : activeStudents[0]) ||
        activeStudents[0] ||
        null;
      if (!studentRow) {
        return null;
      }

      const turnsRes = await client
        .from("turn_results")
        .select("id, class_session_id, student_id, is_test, module, level, outcome, recorded_at, payload")
        .eq("student_id", studentRow.id)
        .order("recorded_at", { ascending: true });
      const turns = Array.isArray(turnsRes?.data) ? turnsRes.data : [];
      const sessionKindById = new Map(
        (Array.isArray(sessionsRes?.data) ? sessionsRes.data : []).map((s) => [s.id, s.kind])
      );

      const under18 = Boolean(clsRow.under18);
      const student = buildStudentSummary(
        studentRow,
        turns,
        sessionKindById,
        under18,
        clsRow.assigned_module
      );

      return {
        classId: clsRow.id,
        className: clsRow.name,
        under18,
        student,
      };
    },

    async getConsentList(classId) {
      const clsRow = await loadClassRow(classId);
      if (!clsRow) {
        return null;
      }

      const under18 = Boolean(clsRow.under18);
      const { data: stuData, error: stuErr } = await client
        .from("students")
        .select("id, class_id, code, display_name, is_temp, merged_into")
        .eq("class_id", clsRow.id)
        .order("code", { ascending: true });
      assertNoError(stuErr, "Không tải được danh sách học viên.");

      const activeStudents = (Array.isArray(stuData) ? stuData : []).filter(
        (s) => !s.merged_into && !s.is_temp
      );
      const studentIds = activeStudents.map((s) => s.id);

      const consentByStudentId = new Map();
      if (studentIds.length > 0) {
        const { data: consentRows, error: consentErr } = await client
          .from("consents")
          .select("student_id, adult_on, school_on, parent_on, withdrawn_at")
          .in("student_id", studentIds);
        assertNoError(consentErr, "Không tải được phiếu đồng ý.");
        for (const c of Array.isArray(consentRows) ? consentRows : []) {
          consentByStudentId.set(c.student_id, c);
        }
      }

      const rows = activeStudents.map((st) => {
        const c = consentByStudentId.get(st.id) || null;
        const withdrawn = Boolean(c?.withdrawn_at);
        if (under18) {
          return {
            id: st.id,
            code: st.code,
            consent: {
              schoolSubmitted: !withdrawn && Boolean(c?.school_on),
              parentSubmitted: !withdrawn && Boolean(c?.parent_on),
            },
          };
        }
        const submitted = !withdrawn && Boolean(c?.adult_on);
        return {
          id: st.id,
          code: st.code,
          displayName: st.display_name || st.code,
          consent: {
            submitted,
            submittedDate: submitted ? formatIsoDateToUi(c.adult_on) : "–",
          },
        };
      });

      const submittedCount = under18
        ? rows.filter((r) => r.consent.schoolSubmitted && r.consent.parentSubmitted).length
        : rows.filter((r) => r.consent.submitted).length;

      return {
        classId: clsRow.id,
        className: clsRow.name,
        under18,
        totalCount: rows.length,
        submittedCount,
        rows,
      };
    },

    async markConsentSubmitted(classId, studentId, dateStr = null) {
      const clsRow = await loadClassRow(classId);
      if (!clsRow || !studentId) {
        return null;
      }

      const isoDate = parseUiDateToIso(dateStr || formatDateObjToUi(new Date()));
      const consentPayload = clsRow.under18
        ? {
            student_id: studentId,
            school_on: isoDate,
            parent_on: isoDate,
            withdrawn_at: null,
          }
        : {
            student_id: studentId,
            adult_on: isoDate,
            withdrawn_at: null,
          };

      const { error } = await client
        .from("consents")
        .upsert(consentPayload, { onConflict: "student_id" });
      assertNoError(error, "Không thể ghi nhận phiếu đồng ý.");

      return this.getConsentList(clsRow.id);
    },

    async withdrawConsent(classId, studentId) {
      if (!studentId) {
        return null;
      }
      const { error } = await client.rpc("withdraw_consent", {
        p_student_id: studentId,
      });
      assertNoError(error, "Không thể rút đồng ý và xoá dữ liệu nghiên cứu.");

      return this.getConsentList(classId);
    },

    async exportPracticeCsv(classId) {
      const clsRow = await loadClassRow(classId);
      const targetId = clsRow?.id || classId;
      const className = clsRow?.name || String(classId || "lop");
      const isUnder18 = Boolean(clsRow?.under18);

      const { data, error } = await client.rpc("export_practice_rows", {
        p_class_id: targetId,
      });
      assertNoError(error, "Không thể xuất bản ghi luyện tập.");

      const headers = [
        "Lớp",
        isUnder18 ? "Mã số" : "Học viên",
        "Ngày tập",
        "Module",
        "Cấp đã đạt",
        "Các lỗi còn mắc",
      ];

      const rpcRows = Array.isArray(data) ? data : [];
      const rows = rpcRows.map((r) => {
        let achieved = "Chưa tập";
        if (r.outcome === "pass" && r.level) {
          achieved = `${mapDbModuleToShortUi(r.module)} · Cấp ${r.level}`;
        } else if (r.outcome === "fail") {
          achieved = "Chưa đạt";
        } else if (r.outcome === "interrupted") {
          achieved = "Gián đoạn";
        } else if (r.level) {
          achieved = `Cấp ${r.level}`;
        }

        return [
          className,
          isUnder18 ? r.code : r.display_name || r.code || "–",
          r.recorded_on ? formatIsoDateToUi(r.recorded_on) : "–",
          r.module ? mapDbModuleToFullUi(r.module) : "–",
          achieved,
          r.main_errors || "–",
        ];
      });

      const slug = slugifyClassName(className);
      return {
        filename: `ban-ghi-luyen-tap-${slug}.csv`,
        headers,
        rows,
        content: buildCsvDocument(headers, rows),
      };
    },

    async exportResearchCsv(classId = null) {
      let targetClasses = [];
      if (classId) {
        const clsRow = await loadClassRow(classId);
        if (clsRow) {
          targetClasses = [clsRow];
        }
      } else {
        const { data: allClasses, error } = await client
          .from("classes")
          .select("id, name, kind, under18");
        assertNoError(error, "Không tải được danh sách lớp để xuất dữ liệu nghiên cứu.");
        targetClasses = (Array.isArray(allClasses) ? allClasses : []).filter(
          (c) => c.kind === "thi-diem-can-thiep" || c.kind === "thi-diem-doi-chung"
        );
      }

      const headers = [
        "Mã ẩn danh",
        "Nhóm",
        "Lớp",
        "Kiểm tra trước",
        "Kiểm tra sau",
        "Kiểm tra sau 2 tuần",
      ];

      const rows = [];
      for (const cls of targetClasses) {
        const { data, error } = await client.rpc("export_research_rows", {
          p_class_id: cls.id,
        });
        assertNoError(error, "Không thể xuất dữ liệu nghiên cứu.");

        const byParticipant = new Map();
        for (const r of Array.isArray(data) ? data : []) {
          const ref = r.participant_ref;
          if (!ref) {
            continue;
          }
          if (!byParticipant.has(ref)) {
            byParticipant.set(ref, {
              participantRef: ref,
              groupLabel:
                r.study_group === "doi-chung"
                  ? "Thí điểm – đối chứng"
                  : "Thí điểm – can thiệp",
              className: cls.name,
              pre: null,
              post: null,
              delayed: null,
            });
          }
          const bucket = byParticipant.get(ref);
          if (r.session_kind === "kiem-tra-truoc") {
            bucket.pre = r;
          } else if (r.session_kind === "kiem-tra-sau") {
            bucket.post = r;
          } else if (r.session_kind === "kiem-tra-sau-2-tuan") {
            bucket.delayed = r;
          }
        }

        for (const entry of byParticipant.values()) {
          rows.push([
            entry.participantRef,
            entry.groupLabel,
            entry.className,
            formatResearchMetricCell(entry.pre),
            formatResearchMetricCell(entry.post),
            formatResearchMetricCell(entry.delayed),
          ]);
        }
      }

      return {
        filename: "du-lieu-nghien-cuu-an-danh.csv",
        headers,
        rows,
        content: buildCsvDocument(headers, rows),
      };
    },

    async exportConsentTemplate(under18 = false) {
      const lines = under18
        ? [
            "MẪU PHIẾU ĐỒNG Ý THAM GIA NGHIÊN CỨU — LỚP HỌC VIÊN DƯỚI 18 TUỔI",
            "Đơn vị: AIdRight",
            "1. Xác nhận đồng ý của Nhà trường (ký tên, đóng dấu).",
            "2. Xác nhận đồng ý của Phụ huynh / Người giám hộ hợp pháp.",
            "Lưu ý: Máy chủ AIdRight chỉ lưu mã số học sinh (ví dụ HS-01), không lưu họ tên và không lưu video.",
          ]
        : [
            "MẪU PHIẾU ĐỒNG Ý THAM GIA NGHIÊN CỨU — HỌC VIÊN TRƯỞNG THÀNH",
            "Đơn vị: AIdRight",
            "1. Học viên tự nguyện cho phép ghi nhận chỉ số kiểm tra trước, sau và sau 2 tuần phục vụ nghiên cứu ẩn danh.",
            "2. Video xử lý ngay trên thiết bị, không gửi lên máy chủ.",
            "3. Học viên có quyền rút đồng ý và yêu cầu xoá dữ liệu nghiên cứu bất kỳ lúc nào.",
          ];
      return {
        filename: under18
          ? "mau-phieu-dong-y-duoi-18.txt"
          : "mau-phieu-dong-y-nghien-cuu.txt",
        mimeType: "text/plain;charset=utf-8;",
        content: `\uFEFF${lines.join("\r\n")}\r\n`,
      };
    },
  };
}
