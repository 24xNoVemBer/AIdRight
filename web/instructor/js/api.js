/**
 * Lớp API bất đồng bộ (async) cho Web Giảng viên.
 * Hiện đọc/ghi hoàn toàn trên bộ nhớ từ web/instructor/js/fixtures.js (không gọi mạng).
 * Sau này thay ruột hàm bằng lời gọi tới máy chủ thật mà không cần sửa màn hình.
 */

import { createInitialFixtures } from "./fixtures.js";
import { generatePracticeRecordCsv, generateResearchCsv } from "./csv.js";

function cloneData(val) {
  return JSON.parse(JSON.stringify(val));
}

export function normalizeStudentCode(raw, fallbackIndex = 1) {
  const cleaned = String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");
  if (/^[A-Z0-9]+-[0-9]+$/.test(cleaned)) {
    return cleaned;
  }
  return `HS-${String(fallbackIndex).padStart(2, "0")}`;
}

export function createInstructorApi(initialFixtures = null) {
  let db = initialFixtures ? cloneData(initialFixtures) : createInitialFixtures();
  const realtimeCursors = new Map();

  function findClassInternal(classId) {
    if (!classId) {
      return db.classes[0] || null;
    }
    return db.classes.find((c) => c.id === classId) || null;
  }

  return {
    reset(nextFixtures = null) {
      db = nextFixtures ? cloneData(nextFixtures) : createInitialFixtures();
      realtimeCursors.clear();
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
      db.instructor.email = cleanEmail;
      db.instructor.loggedIn = true;
      return { ok: true, instructor: cloneData(db.instructor) };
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
      return { ok: true, email: cleanEmail };
    },

    async listClasses({ status = "open", forceEmpty = false } = {}) {
      if (forceEmpty) {
        return {
          items: [],
          openCount: 0,
          doneCount: 0,
        };
      }
      const openItems = db.classes.filter((c) => c.status === "open");
      const doneItems = db.classes.filter((c) => c.status === "done");
      const selected = status === "done" ? doneItems : openItems;
      return {
        items: cloneData(selected),
        openCount: openItems.length,
        doneCount: doneItems.length,
      };
    },

    async getClassDetail(classId = "ctd-07") {
      const found = findClassInternal(classId);
      return found ? cloneData(found) : null;
    },

    async getCreateClassDefaults() {
      return cloneData(db.createClassDraft);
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
      const id =
        name
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/[đĐ]/g, "d")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || `lop-${db.classes.length + 1}`;

      let students = [];
      let studentCount = 0;

      if (under18) {
        const rawCodes = Array.isArray(payload.under18Codes)
          ? payload.under18Codes
          : [];
        students = rawCodes.map((entry, idx) => {
          const code = normalizeStudentCode(
            typeof entry === "object" ? entry.code : entry,
            idx + 1
          );
          return {
            id: code.toLowerCase(),
            anonId: `NC-U18-${String(idx + 1).padStart(2, "0")}`,
            code,
            achievedLevel: "Chưa tập",
            practiceDate: "–",
            moduleName: payload.module || "CPR",
            remainingErrors: "–",
            attemptSummary: "0 lượt",
            frequentError: "–",
            consent: { schoolSubmitted: false, parentSubmitted: false },
            research: null,
            beforeAfter: [],
            attempts: [],
          };
        });
        studentCount = students.length;
      } else {
        const lines = String(payload.rosterText || "")
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        students = lines.map((displayName, idx) => ({
          id: `hv-${idx + 1}`,
          anonId: `NC-N-${String(idx + 1).padStart(3, "0")}`,
          displayName,
          achievedLevel: "Chưa tập",
          practiceDate: "–",
          moduleName: payload.module || "CPR",
          remainingErrors: "–",
          attemptSummary: "0 lượt",
          frequentError: "–",
          consent: { submitted: false, submittedDate: "–" },
          research: null,
          beforeAfter: [],
          attempts: [],
        }));
        studentCount = students.length || Number(payload.defaultCount || 0);
      }

      const type = payload.type || "Thí điểm – can thiệp";
      const isControl = type === "Thí điểm – đối chứng";
      const isPilot =
        type === "Thí điểm – can thiệp" || type === "Thí điểm – đối chứng";
      const dateStr = payload.date || "10/3/2027";

      const sessions = isControl
        ? [
            {
              id: `${id}-s1`,
              date: payload.testPre || dateStr,
              kind: "Kiểm tra trước",
              status: "not_started",
              statusText: "Chưa bắt đầu",
              received: "–",
              actionLabel: "Bắt đầu buổi",
              actionKind: "secondary",
            },
            {
              id: `${id}-s2`,
              date: payload.testPost || dateStr,
              kind: "Kiểm tra sau",
              status: "not_started",
              statusText: "Chưa bắt đầu",
              received: "–",
              actionLabel: "Bắt đầu buổi",
              actionKind: "secondary",
            },
            {
              id: `${id}-s3`,
              date: payload.testDelayed || dateStr,
              kind: "Kiểm tra sau 2 tuần",
              status: "not_started",
              statusText: "Chưa bắt đầu",
              received: "–",
              actionLabel: "Bắt đầu buổi",
              actionKind: "secondary",
            },
          ]
        : isPilot
          ? [
              {
                id: `${id}-s1`,
                date: payload.testPre || dateStr,
                kind: "Kiểm tra trước",
                status: "not_started",
                statusText: "Chưa bắt đầu",
                received: "–",
                actionLabel: "Bắt đầu buổi",
                actionKind: "secondary",
              },
              {
                id: `${id}-s2`,
                date: dateStr,
                kind: "Tập",
                status: "not_started",
                statusText: "Chưa bắt đầu",
                received: "–",
                actionLabel: "Bắt đầu buổi",
                actionKind: "secondary",
              },
              {
                id: `${id}-s3`,
                date: payload.testPost || dateStr,
                kind: "Kiểm tra sau",
                status: "not_started",
                statusText: "Chưa bắt đầu",
                received: "–",
                actionLabel: "Bắt đầu buổi",
                actionKind: "secondary",
              },
              {
                id: `${id}-s4`,
                date: payload.testDelayed || dateStr,
                kind: "Kiểm tra sau 2 tuần",
                status: "not_started",
                statusText: "Chưa bắt đầu",
                received: "–",
                actionLabel: "Bắt đầu buổi",
                actionKind: "secondary",
              },
            ]
          : [
              {
                id: `${id}-s1`,
                date: dateStr,
                kind: "Tập",
                status: "not_started",
                statusText: "Chưa bắt đầu",
                received: "–",
                actionLabel: "Bắt đầu buổi",
                actionKind: "secondary",
              },
            ];

      const newClass = {
        id,
        name,
        org,
        date: dateStr,
        location: payload.location || "",
        type,
        status: "open",
        under18,
        studentCount,
        passedDisplay: isControl ? "chỉ kiểm tra" : `0/${studentCount}`,
        stationCount: Math.max(0, Number(payload.stationCount || 0)),
        detailState: isControl ? "doi-chung" : "can-thiep",
        testSchedule: {
          pre: payload.testPre || "",
          post: payload.testPost || "",
          delayed: payload.testDelayed || "",
        },
        assignment: {
          module: payload.module || "CPR",
          level: payload.level || "Cấp 2",
          variant: "Đuối nước",
          prop: payload.prop || "Búp bê tập CPR",
        },
        ...(isControl
          ? {
              controlNote: {
                title: "Lớp đối chứng",
                body: "Lớp này học bằng video và tờ rơi ở ngoài app. Trạm chỉ dùng để làm ba bài kiểm tra, không có buổi Tập.",
              },
            }
          : {}),
        sessions,
        consentBaseSubmitted: 0,
        students,
      };

      const existingIdx = db.classes.findIndex((c) => c.id === id);
      if (existingIdx >= 0) {
        db.classes[existingIdx] = newClass;
      } else {
        db.classes.unshift(newClass);
      }

      return { ok: true, classItem: cloneData(newClass) };
    },

    async startSession(classId, sessionId) {
      const cls = findClassInternal(classId);
      if (!cls) {
        return null;
      }
      for (const s of cls.sessions || []) {
        if (s.id === sessionId) {
          s.status = "running";
          s.statusText = "Đang chạy";
          s.actionLabel = "Mở buổi học";
          s.actionKind = "primary";
        }
      }
      return cloneData(cls);
    },

    async endSession(classId = "ctd-07") {
      const cls = findClassInternal(classId);
      if (cls) {
        for (const s of cls.sessions || []) {
          if (s.status === "running") {
            s.status = "done";
            s.statusText = "Đã xong";
            s.actionLabel = "Xem";
            s.actionKind = "text";
          }
        }
      }
      return cls ? cloneData(cls) : null;
    },

    async getLiveSession(classId = "ctd-07") {
      const targetId = db.liveSessions[classId] ? classId : "ctd-07";
      const live = db.liveSessions[targetId];
      const cls = findClassInternal(targetId);
      return {
        ...cloneData(live),
        rosterCandidates: cloneData(
          cls?.rosterUnpracticed || [
            { id: "pham-dung", displayName: "Phạm Dung" },
            { id: "do-khanh", displayName: "Đỗ Khánh" },
            { id: "dinh-nga", displayName: "Đinh Nga" },
          ]
        ),
      };
    },

    async refreshSessionQr(classId = "ctd-07") {
      const targetId = db.liveSessions[classId] ? classId : "ctd-07";
      const live = db.liveSessions[targetId];
      live.qrSeq = (live.qrSeq || 1) + 1;
      live.qrSeed = `FA-${targetId.toUpperCase()}-1003-${String(live.qrSeq).padStart(2, "0")}`;
      return cloneData(live);
    },

    async pollLiveSession(classId = "ctd-07") {
      const targetId = db.liveSessions[classId] ? classId : "ctd-07";
      const live = db.liveSessions[targetId];
      const frames = live.realtimeFrames || [];
      if (frames.length === 0) {
        return cloneData(live);
      }

      const idx = realtimeCursors.get(targetId) || 0;
      const frame = frames[idx % frames.length];
      realtimeCursors.set(targetId, idx + 1);

      for (const stPatch of frame.stations || []) {
        const station = live.stations.find((s) => s.id === stPatch.id);
        if (station) {
          station.state = stPatch.state;
          station.statusText = stPatch.statusText;
        }
      }

      for (const stuPatch of frame.studentUpdates || []) {
        const stu = live.students.find((s) => s.id === stuPatch.id);
        if (stu) {
          stu.state = stuPatch.state;
          stu.statusText = stuPatch.statusText;
        }
      }

      return cloneData(live);
    },

    async resolveTempStudent(
      classId = "ctd-07",
      { tempId = "temp-ngo-minh", mode = "merge", targetStudentId = "" } = {}
    ) {
      const targetId = db.liveSessions[classId] ? classId : "ctd-07";
      const live = db.liveSessions[targetId];
      const tempIdx = live.students.findIndex((s) => s.id === tempId);
      if (tempIdx < 0) {
        return { ok: false, error: "Không tìm thấy tên tạm cần ghép." };
      }

      const tempEntry = live.students[tempIdx];

      if (mode === "add_new") {
        tempEntry.name = tempEntry.rawTempName || "Ngô Minh";
        tempEntry.isTemp = false;
        delete tempEntry.rawTempName;
        delete tempEntry.stationNote;
        const cls = findClassInternal(targetId);
        if (cls && !cls.under18) {
          cls.studentCount += 1;
        }
        return { ok: true, live: cloneData(live) };
      }

      if (!targetStudentId) {
        return { ok: false, error: "Vui lòng chọn học viên trong danh sách lớp." };
      }

      const existing = live.students.find((s) => s.id === targetStudentId);
      if (existing) {
        existing.state = tempEntry.state;
        existing.statusText = tempEntry.statusText;
        live.students.splice(tempIdx, 1);
      } else {
        tempEntry.id = targetStudentId;
        tempEntry.isTemp = false;
      }

      return { ok: true, live: cloneData(live) };
    },

    async getStudentDetail(classId = "ctd-07", studentId = null) {
      const cls = findClassInternal(classId) || findClassInternal("ctd-07");
      if (!cls) {
        return null;
      }
      const list = cls.students || [];
      const student =
        (studentId ? list.find((s) => s.id === studentId) : list[0]) || list[0] || null;
      if (!student) {
        return null;
      }
      return {
        classId: cls.id,
        className: cls.name,
        under18: Boolean(cls.under18),
        student: cloneData(student),
      };
    },

    async getConsentList(classId = "ctd-07") {
      const cls = findClassInternal(classId) || findClassInternal("ctd-07");
      const students = cls.students || [];
      const under18 = Boolean(cls.under18);

      let submittedCount = 0;
      if (under18) {
        submittedCount = students.filter(
          (s) => s.consent?.schoolSubmitted && s.consent?.parentSubmitted
        ).length;
      } else {
        const visibleSubmitted = students.filter((s) => s.consent?.submitted).length;
        submittedCount = (cls.consentBaseSubmitted || 0) + visibleSubmitted;
      }

      return {
        classId: cls.id,
        className: cls.name,
        under18,
        totalCount: under18 ? students.length : cls.studentCount,
        submittedCount,
        rows: cloneData(students),
      };
    },

    async markConsentSubmitted(classId = "ctd-07", studentId, dateStr = "10/3/2027") {
      const cls = findClassInternal(classId);
      if (!cls) {
        return null;
      }
      const st = (cls.students || []).find((s) => s.id === studentId);
      if (!st) {
        return null;
      }
      if (cls.under18) {
        st.consent = { schoolSubmitted: true, parentSubmitted: true };
      } else {
        st.consent = { submitted: true, submittedDate: dateStr };
      }
      return this.getConsentList(classId);
    },

    async withdrawConsent(classId = "ctd-07", studentId) {
      const cls = findClassInternal(classId);
      if (!cls) {
        return null;
      }
      const st = (cls.students || []).find((s) => s.id === studentId);
      if (!st) {
        return null;
      }
      if (cls.under18) {
        st.consent = { schoolSubmitted: false, parentSubmitted: false };
      } else {
        st.consent = { submitted: false, submittedDate: "–" };
      }
      // Loại lượt của học viên khỏi dữ liệu xuất nghiên cứu. Bản ghi luyện tập được giữ.
      st.research = null;
      return this.getConsentList(classId);
    },

    async exportPracticeCsv(classId = "ctd-07") {
      const cls = findClassInternal(classId) || findClassInternal("ctd-07");
      return generatePracticeRecordCsv(cls);
    },

    async exportResearchCsv() {
      return generateResearchCsv(db.classes);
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

import {
  getApiMode,
  getSupabaseUrl,
  getSupabasePublishableKey,
} from "../../shared/api-config.js";
import { createClient } from "../vendor/supabase-js.mjs";
import { createSupabaseInstructorApi } from "./api-supabase.js";

export function createActiveInstructorApi({
  mode = getApiMode(),
  client = null,
  url = getSupabaseUrl(),
  publishableKey = getSupabasePublishableKey(),
} = {}) {
  if (mode === "live") {
    let sessionStorage = null;
    try { sessionStorage = globalThis.sessionStorage || null; } catch { /* private mode: memory-only auth */ }
    const auth = sessionStorage ? {storage:sessionStorage, autoRefreshToken:false} : {persistSession:false, autoRefreshToken:false};
    const supabaseClient = client || createClient(url, publishableKey, {auth});
    return createSupabaseInstructorApi(supabaseClient);
  }
  return createInstructorApi();
}

export const instructorApi = createActiveInstructorApi();
export default instructorApi;
