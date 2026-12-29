// Các hàm dùng chung cho Gói 5 (B7 Tóm tắt & Chi tiết, A2 Tiến độ, A3 Cá nhân & Cài đặt)

import { el, svgEl, tnum, createTabBar, createButton } from "../../components/index.js";
import {
  getB7FixtureByState,
  findGoi5FixtureResultById,
} from "../../fixtures/goi5.js";

const VARIANT_LABELS = Object.freeze({
  "duoi-nuoc": "Đuối nước",
  "nguoi-lon": "Người lớn",
  "tre-em": "Trẻ em",
  "mac-dinh": "",
});

const SKILL_LABELS = Object.freeze({
  "kiem-tra-phan-ung": "Kiểm tra phản ứng",
  "goi-115": "Gọi 115",
  "dat-tay": "Đặt tay đúng chỗ",
  "ep-dung-nhip": "Ép đúng nhịp",
  "ngua-dau-nang-cam": "Ngửa đầu nâng cằm",
  "5-hoi-thoi-dau": "5 hơi thổi đầu",
  "thoi-2-hoi": "Thổi 2 hơi",
  "dat-khan": "Đặt khăn đúng lên vết thương",
  "ep-long-ban-tay": "Ép bằng cả lòng bàn tay",
  "giu-ep-lien-tuc": "Giữ ép liên tục",
  "giu-ep-60-giay": "Giữ ép liên tục 60 giây",
  "dat-them-khan": "Khăn thấm thì đặt thêm khăn",
});

const LEVEL1_REQUIREMENTS = Object.freeze({
  "cpr:nguoi-lon": {
    camera: ["dat-tay", "ep-dung-nhip"],
    confirm: ["kiem-tra-phan-ung", "goi-115", "ngua-dau-nang-cam", "thoi-2-hoi"],
  },
  "cpr:tre-em": {
    camera: ["dat-tay", "ep-dung-nhip"],
    confirm: ["kiem-tra-phan-ung", "goi-115", "ngua-dau-nang-cam", "thoi-2-hoi"],
  },
  "cpr:duoi-nuoc": {
    camera: ["dat-tay", "ep-dung-nhip"],
    confirm: [
      "kiem-tra-phan-ung",
      "goi-115",
      "ngua-dau-nang-cam",
      "5-hoi-thoi-dau",
      "thoi-2-hoi",
    ],
  },
  "cam-mau:mac-dinh": {
    camera: ["dat-khan", "ep-long-ban-tay", "giu-ep-lien-tuc"],
    confirm: ["goi-115", "dat-them-khan"],
  },
});

export function formatMmSs(totalSeconds) {
  const sec = Math.max(0, Math.round(Number(totalSeconds || 0)));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function formatMinutesText(totalSeconds) {
  const mins = Math.max(1, Math.round(Number(totalSeconds || 0) / 60));
  return `${mins} phút`;
}

export function formatModuleShort(moduleId) {
  return moduleId === "cam-mau" ? "Cầm máu" : "CPR";
}

export function formatVariantLabel(variantId) {
  return VARIANT_LABELS[variantId || ""] || "";
}

export function formatSkillLabel(skillId) {
  if (!skillId) {
    return "";
  }
  return SKILL_LABELS[skillId] || skillId;
}

export function lowerFirstChar(str) {
  const s = String(str || "").trim();
  if (!s) {
    return "";
  }
  return s.charAt(0).toLowerCase() + s.slice(1);
}

/**
 * Dựng dòng thông tin phụ dưới tiêu đề B7 khớp nguyên văn Figma 79:146, 79:202, 79:277.
 * @param {import("../../core/store.js").SessionResult} result
 */
export function buildB7MetaLine(result) {
  const parts = [formatModuleShort(result.module), `Cấp ${result.level}`];
  if (result.module === "cam-mau" && result.level === 1 && result.skillId) {
    const sk = formatSkillLabel(result.skillId);
    if (sk) {
      parts.push(sk);
    }
    return parts.join(" · ");
  }

  const varName = formatVariantLabel(result.variant);
  if (varName) {
    parts.push(varName);
  }
  if (result.level === 1 && result.skillId) {
    const sk = formatSkillLabel(result.skillId);
    if (sk) {
      parts.push(sk);
    }
  }
  parts.push(formatMinutesText(result.durationSec));
  return parts.join(" · ");
}

/**
 * Dựng câu kết luận chính cho B7 Tóm tắt ngang (92:1001 & 92:1021).
 * @param {import("../../core/store.js").SessionResult} result
 */
export function buildB7SummaryHeadline(result) {
  if (result.outcome === "pass") {
    if (result.module === "cam-mau") {
      return "Giữ ép đúng cách, không có lỗi nguy hiểm";
    }
    return result.skillId === "dat-tay"
      ? "Không có lỗi nguy hiểm"
      : "Nhịp đều, không có lỗi nguy hiểm";
  }

  if (result.outcome === "interrupted") {
    return "Phiên tập bị gián đoạn giữa chừng";
  }

  if (result.dangerErrors && result.dangerErrors.length > 0) {
    const first = result.dangerErrors[0];
    const shortText = first.shortLabel || lowerFirstChar(first.label);
    return `Có ${result.dangerErrors.length} lỗi nguy hiểm: ${shortText}`;
  }

  if (result.metrics && result.metrics.handsOffCount > 0) {
    return `Tay rời ngực ${result.metrics.handsOffCount} lần`;
  }

  // Trượt vì chưa làm hết bước (hết giờ), không phải vì nhịp
  if (result.steps?.some((s) => s.status === "fail")) {
    return "Chưa đạt";
  }

  return "Chưa đạt ngưỡng nhịp yêu cầu";
}

export function resolveSessionResult({ params = {}, store, fixturePreview } = {}) {
  if (params.id) {
    const saved = store?.getResults?.().find((result) => result.id === params.id);
    if (saved) {
      return { result: saved, fromStore: true };
    }
  }
  const fixture = fixturePreview
    ? params.id
      ? findGoi5FixtureResultById(params.id)
      : params.state && getB7FixtureByState(params.state)
    : null;
  return { result: fixture || null, fromStore: false };
}

export function renderResultNotFound(ctx, { landscape = false } = {}) {
  const artNode = el("div", { className: "goi5-not-found-art", "aria-hidden": "true" }, [
    el("img", {
      src: "./assets/illustrations/khong-tim-thay.webp",
      alt: "",
      width: 358,
      height: 180,
    }),
  ]);

  const headerNode = el("header", { className: "result-header" }, [
    el("h1", { className: "result-header__title" }, "Kết quả bài tập"),
  ]);
  const sampleNode = ctx.fixturePreview ? el("p", { className: "result-header__meta" }, "Mẫu") : null;
  const descNode = el("p", { className: "goi5-empty-desc" }, "Không tìm thấy kết quả này.");
  const disclaimerNode = el("p", { className: "result-disclaimer" },
    "Đây là bản ghi luyện tập, không phải giấy xác nhận trình độ.");
  const actionsNode = el("div", { className: "result-actions" }, [
    createButton({
      label: "Lịch sử",
      kind: "primary",
      onClick: () => ctx.go("a2-tien-do"),
    }),
  ]);

  const mainChildren = [
    createBackNav("Quay lại", () => ctx.back("a2-tien-do", { filter: ctx.params?.filter })),
  ];

  if (landscape) {
    mainChildren.push(
      el("div", { className: "goi5-not-found-grid" }, [
        el("div", { className: "goi5-not-found-copy" }, [
          headerNode,
          sampleNode,
          descNode,
          disclaimerNode,
          actionsNode,
        ]),
        artNode,
      ])
    );
  } else {
    mainChildren.push(
      headerNode,
      sampleNode,
      artNode,
      descNode,
      disclaimerNode,
      actionsNode
    );
  }

  return el("div", {
    className: landscape ? "session-frame b7-summary" : "app-frame--scroll",
    dataset: { state: "not-found" },
  }, [
    el("main", {
      className: landscape ? "b7-summary__stage" : "result-scroll",
      id: "main-content",
    }, mainChildren),
  ]);
}

/**
 * Tính câu đối chiếu "So với lần trước" từ danh sách kết quả trong store nếu chưa gán sẵn.
 * @param {any} store
 * @param {import("../../core/store.js").SessionResult} result
 * @returns {string | null}
 */
export function resolveComparisonText(store, result) {
  if (!result || result.outcome === "interrupted") {
    return null;
  }
  if (result.comparisonText) {
    return result.comparisonText;
  }
  if (!store || typeof store.getResults !== "function") {
    return null;
  }
  const history = store
    .getResults({
      module: result.module,
      variant: result.variant || undefined,
      level: result.level,
      includeInterrupted: false,
    })
    .filter((r) => r.id !== result.id && (r.skillId || null) === (result.skillId || null));

  if (history.length === 0) {
    return null;
  }
  const prev = history[0];
  const curPct = result.metrics?.inTargetPct;
  const prevPct = prev.metrics?.inTargetPct;
  if (curPct !== null && curPct !== undefined && prevPct !== null && prevPct !== undefined) {
    if (curPct > prevPct) {
      return `Nhịp đều hơn: ${curPct}% so với ${prevPct}%.`;
    }
    if (curPct < prevPct) {
      return `Nhịp kém đều hơn lần trước: ${curPct}% so với ${prevPct}%.`;
    }
    return `Nhịp ổn định như lần trước: ${curPct}%.`;
  }
  return null;
}

/**
 * Kiểm tra điều kiện mở khoá cấp mới theo đúng Phụ lục Spec:
 * - Cấp 2 mở khi đạt hết kỹ năng camera chấm (3 lần liên tiếp) và tự xác nhận trong cùng biến thể.
 * - Cấp 3 mở khi đạt cấp 2 một lần.
 * - Có lỗi nguy hiểm hoặc gián đoạn tuyệt đối không mở khoá cấp mới.
 * @param {any} store
 * @param {import("../../core/store.js").SessionResult} result
 * @param {boolean} [persistUnlock]
 * @returns {2 | 3 | null}
 */
export function resolveUnlockedLevel(store, result, persistUnlock = false) {
  if (!result || result.outcome !== "pass" || (result.dangerErrors && result.dangerErrors.length > 0)) {
    return null;
  }

  if (result.unlockedLevel === 2 || result.unlockedLevel === 3) {
    if (persistUnlock && store && typeof store.getProgress === "function") {
      const vKey = result.variant || (result.module === "cam-mau" ? "mac-dinh" : "duoi-nuoc");
      const targetLvl = store.getProgress(result.module, vKey, result.unlockedLevel);
      if (targetLvl && targetLvl.state === "locked") {
        store.setProgress(result.module, vKey, result.unlockedLevel, { state: "current" });
      }
    }
    return result.unlockedLevel;
  }

  if (!store || typeof store.getProgress !== "function") {
    return null;
  }

  const vKey = result.variant || (result.module === "cam-mau" ? "mac-dinh" : "duoi-nuoc");

  if (result.level === 2) {
    const prevPasses =
      typeof store.getResults === "function"
        ? store
            .getResults({
              module: result.module,
              variant: vKey,
              level: 2,
              includeInterrupted: false,
            })
            .filter((r) => r.id !== result.id && r.outcome === "pass")
        : [];

    if (prevPasses.length === 0) {
      const lvl3 = store.getProgress(result.module, vKey, 3);
      if (persistUnlock && lvl3 && lvl3.state === "locked") {
        store.setProgress(result.module, vKey, 3, { state: "current" });
      }
      return 3;
    }
    return null;
  }

  if (result.level === 1) {
    const reqKey = `${result.module}:${vKey}`;
    const req = LEVEL1_REQUIREMENTS[reqKey];
    const lvl1 = store.getProgress(result.module, vKey, 1);
    const lvl2 = store.getProgress(result.module, vKey, 2);
    if (!req || !lvl1 || !lvl1.skills) {
      return null;
    }
    const cameraDone = req.camera.every((sk) => {
      const entry = lvl1.skills[sk];
      return Boolean(entry && (entry.done || Number(entry.streak || 0) >= 3));
    });
    const confirmDone = req.confirm.every((sk) => {
      const entry = lvl1.skills[sk];
      return Boolean(entry && (entry.done || entry.confirmed));
    });
    if (cameraDone && confirmDone && lvl2 && lvl2.state === "locked") {
      if (persistUnlock) {
        store.setProgress(result.module, vKey, 1, { pct: 100, state: "done" });
        store.setProgress(result.module, vKey, 2, { state: "current" });
      }
      return 2;
    }
  }

  return null;
}

/**
 * Tham số điều hướng "Tập lại" (về B1 cùng bài) và "Về module" (về A1).
 * @param {import("../../core/store.js").SessionResult} result
 */
export function buildB7NavigationTargets(result) {
  const modState = result.module === "cam-mau" ? "cam-mau" : "cpr";
  const retryParams = {
    state: modState,
    module: result.module,
    level: result.level,
    ...(result.variant ? { variant: result.variant } : {}),
    ...(result.skillId ? { skill: result.skillId } : {}),
    ...(result.scenario ? { scenario: result.scenario } : {}),
  };
  const moduleParams = {
    state: modState,
    module: result.module,
    ...(result.variant ? { variant: result.variant } : {}),
  };
  return { retryParams, moduleParams };
}

/**
 * Chuyển đổi một SessionResult thành dữ liệu hiển thị cho ListRow/History trên màn A2 Tiến độ (77:150).
 * @param {import("../../core/store.js").SessionResult} result
 */
export function formatHistoryRowModel(result) {
  const modShort = formatModuleShort(result.module);
  const titleParts = [modShort, `Cấp ${result.level}`];
  if (result.level === 1 && result.skillId) {
    const sk = formatSkillLabel(result.skillId);
    if (sk) {
      titleParts.push(sk);
    }
  }
  const title = titleParts.join(" · ");
  const mins = formatMinutesText(result.durationSec);

  if (result.outcome === "interrupted") {
    const reason = lowerFirstChar(result.interruptionReason) || "tạm dừng giữa chừng";
    return {
      id: result.id,
      title,
      meta: `${mins} · ${reason}`,
      chipStatus: "interrupted",
      chipLabel: "Gián đoạn",
    };
  }

  if (result.outcome === "pass") {
    return {
      id: result.id,
      title,
      meta: `${mins} · không có lỗi nguy hiểm`,
      chipStatus: "ok",
      chipLabel: "Đạt",
    };
  }

  if (result.dangerErrors && result.dangerErrors.length > 0) {
    const first = result.dangerErrors[0];
    const shortErr = first.shortLabel || lowerFirstChar(first.label);
    return {
      id: result.id,
      title,
      meta: `${mins} · ${shortErr}`,
      chipStatus: "danger",
      chipLabel: `${result.dangerErrors.length} lỗi nguy hiểm`,
    };
  }

  let warnDetail = "chưa đạt ngưỡng nhịp";
  if (result.metrics && result.metrics.handsOffCount > 0) {
    warnDetail = `tay rời ngực ${result.metrics.handsOffCount} lần`;
  } else if (result.metrics && Number(result.metrics.liftCount || 0) > 0) {
    // Cầm máu: số lần nhấc tay đo bằng cảm ứng màn hình.
    warnDetail = `nhấc tay ${result.metrics.liftCount} lần`;
  } else {
    const badStep = (result.steps || []).find((s) => s.status === "warn" || s.status === "fail");
    if (badStep && (badStep.detail || badStep.label)) {
      warnDetail = lowerFirstChar(badStep.detail || badStep.label);
    }
  }

  return {
    id: result.id,
    title,
    meta: `${mins} · ${warnDetail}`,
    chipStatus: "warn",
    chipLabel: "Chưa đạt",
  };
}

function toDayKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Nhóm danh sách SessionResult theo ngày (Hôm nay / Hôm qua / DD/MM/YYYY), giữ nguyên thứ tự mới nhất trước.
 * @param {import("../../core/store.js").SessionResult[]} results
 * @param {Date} [referenceDate]
 */
export function groupResultsByDate(results = [], referenceDate = new Date()) {
  const today = new Date(referenceDate.getTime());
  const yesterday = new Date(referenceDate.getTime());
  yesterday.setDate(yesterday.getDate() - 1);

  const todayKey = toDayKey(today);
  const yesterdayKey = toDayKey(yesterday);

  const groups = [];
  const groupByKey = new Map();

  for (const item of results) {
    const parsed = new Date(item.timestamp);
    const validDate = Number.isNaN(parsed.getTime()) ? today : parsed;
    const key = toDayKey(validDate);

    let heading = `${validDate.getDate()}/${validDate.getMonth() + 1}/${validDate.getFullYear()}`;
    if (key === todayKey) {
      heading = "Hôm nay";
    } else if (key === yesterdayKey) {
      heading = "Hôm qua";
    }

    if (!groupByKey.has(key)) {
      const bucket = { dateKey: key, heading, items: [] };
      groupByKey.set(key, bucket);
      groups.push(bucket);
    }
    groupByKey.get(key).items.push(item);
  }

  return groups;
}

/**
 * Tách và bọc lớp .tnum cho tỷ lệ phần trăm ("86%", "71%") hoặc tỷ lệ ép-thổi ("30 : 2").
 * Tuyệt đối không bọc số cấp hay số phút trong câu văn xuôi.
 * @param {string} text
 */
export function renderTextWithScopedTnum(text) {
  const raw = String(text || "");
  const tokenRe = /(\d+\s*:\s*\d+|\d+%)/g;
  const parts = [];
  let lastIdx = 0;
  let match;
  while ((match = tokenRe.exec(raw)) !== null) {
    if (match.index > lastIdx) {
      parts.push(raw.slice(lastIdx, match.index));
    }
    parts.push(tnum(match[1]));
    lastIdx = match.index + match[1].length;
  }
  if (lastIdx < raw.length) {
    parts.push(raw.slice(lastIdx));
  }
  return parts.length > 0 ? parts : [raw];
}

export function createChevronLeftIcon(size = 18) {
  return svgEl(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "2",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    [svgEl("path", { d: "m15 18-6-6 6-6" })]
  );
}

export function createBackNav(label, onBack) {
  return el("nav", { className: "goi5-back-nav", "aria-label": "Quay lại" }, [
    el(
      "button",
      {
        type: "button",
        className: "goi5-back-btn",
        onClick: onBack,
      },
      [createChevronLeftIcon(18), el("span", {}, label)]
    ),
  ]);
}

export function createAppTabBar(active, go) {
  return createTabBar({
    active,
    navLabel: "Điều hướng chính",
    onSelect: (tabId) => {
      if (tabId === active) {
        return;
      }
      if (tabId === "tap") {
        go("home");
      } else if (tabId === "tiendo") {
        go("a2-tien-do");
      } else if (tabId === "canhan") {
        go("a3-ca-nhan");
      }
    },
  });
}
