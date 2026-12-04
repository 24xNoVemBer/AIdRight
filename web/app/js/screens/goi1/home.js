import {
  el,
  createHeroCard,
  createModuleCard,
  createTabBar,
  createEmergency115,
  openDialog,
  closeDialog,
} from "../../components/index.js";
import { buildHash } from "../../core/router.js";
import { createInitialState } from "../../core/store.js";
import { createGoi1HomeFixtureState } from "../../fixtures/goi1.js";

const MODULE_META = Object.freeze({
  cpr: Object.freeze({
    id: "cpr",
    fullTitle: "Hồi sinh tim phổi (CPR)",
    shortTitle: "CPR",
    pictogramKind: "cpr",
    defaultVariant: "duoi-nuoc",
  }),
  "cam-mau": Object.freeze({
    id: "cam-mau",
    fullTitle: "Cầm máu bằng ép trực tiếp",
    shortTitle: "Cầm máu",
    pictogramKind: "cầm máu",
    defaultVariant: "mac-dinh",
  }),
});

const LEVEL_ESTIMATED_MINUTES = Object.freeze({
  1: 5,
  2: 6,
  3: 4,
});

function hasSkillProgress(skills = {}) {
  if (!skills || typeof skills !== "object") {
    return false;
  }
  return Object.values(skills).some(
    (s) => s && (s.done || s.confirmed || Number(s.streak || 0) > 0)
  );
}

function computeSkillPct(skills = {}) {
  const entries = Object.values(skills || {});
  if (entries.length === 0) {
    return 0;
  }
  const doneCount = entries.filter((s) => s && (s.done || s.confirmed)).length;
  return Math.round((doneCount / entries.length) * 100);
}

function summarizeVariantLevels(variantObj) {
  const levels = variantObj?.levels || {};
  const l1 = levels["1"] || { pct: 0, state: "current", skills: {} };
  const l2 = levels["2"] || { pct: 0, state: "locked", skills: {} };
  const l3 = levels["3"] || { pct: 0, state: "locked", skills: {} };

  const p1 = l1.state === "done" ? 100 : Math.max(Number(l1.pct || 0), computeSkillPct(l1.skills));
  const p2 = l2.state === "done" ? 100 : Number(l2.pct || 0);
  const p3 = l3.state === "done" ? 100 : Number(l3.pct || 0);

  const started =
    l1.state === "done" ||
    l2.state === "done" ||
    l3.state === "done" ||
    p1 > 0 ||
    p2 > 0 ||
    p3 > 0 ||
    hasSkillProgress(l1.skills);

  const allDone = l1.state === "done" && l2.state === "done" && l3.state === "done";

  let currentLevel = 1;
  let currentPct = p1;
  if (l1.state === "done" || p1 >= 100) {
    if (l2.state === "done" || p2 >= 100) {
      currentLevel = 3;
      currentPct = p3;
    } else {
      currentLevel = 2;
      currentPct = p2;
    }
  }

  return {
    started,
    allDone,
    currentLevel,
    currentPct: Math.max(0, Math.min(100, Math.round(currentPct))),
  };
}

function summarizeModuleProgress(progressRoot, moduleId) {
  const meta = MODULE_META[moduleId];
  const modProgress = progressRoot?.[moduleId];
  const variants = modProgress?.variants || {};
  const activeKey = modProgress?.activeVariant || meta.defaultVariant;

  let chosenSummary = summarizeVariantLevels(variants[activeKey]);

  if (!chosenSummary.started) {
    for (const [vKey, vObj] of Object.entries(variants)) {
      if (vKey === activeKey) {
        continue;
      }
      const candidate = summarizeVariantLevels(vObj);
      if (candidate.started) {
        chosenSummary = candidate;
        break;
      }
    }
  }

  return chosenSummary;
}

/**
 * Tạo câu "Lần trước chưa đạt: …" từ phiên gần nhất của đúng bài đang học dở.
 * Trả về chuỗi rỗng nếu chưa có phiên, phiên gần nhất đạt, hoặc chỉ có phiên gián đoạn.
 * @param {import("../../core/store.js").SessionResult[]} completedResults
 * @param {string} moduleId
 * @param {number} level
 * @returns {string}
 */
export function buildPreviousFailureNote(completedResults, moduleId, level) {
  const matching = (completedResults || []).filter(
    (r) => r.module === moduleId && Number(r.level) === Number(level)
  );
  if (matching.length === 0) {
    return "";
  }
  const latest = matching[0];
  if (latest.outcome !== "fail") {
    return "";
  }

  const metrics = latest.metrics || {};
  if (Number(metrics.handsOffCount || 0) > 0) {
    return `Lần trước chưa đạt: tay rời ngực ${Number(metrics.handsOffCount)} lần`;
  }
  if (Array.isArray(latest.dangerErrors) && latest.dangerErrors.length > 0) {
    const firstDanger = latest.dangerErrors[0];
    const reason = (firstDanger.shortLabel || firstDanger.label || "").trim();
    if (reason) {
      const lowered = reason.charAt(0).toLowerCase() + reason.slice(1);
      return `Lần trước chưa đạt: ${lowered}`;
    }
  }
  if (Number(metrics.liftCount || 0) > 0) {
    return "Lần trước chưa đạt: nhấc tay sớm";
  }
  if (metrics.meanRateBpm !== null && metrics.meanRateBpm !== undefined) {
    if (Number(metrics.meanRateBpm) < 100) {
      return "Lần trước chưa đạt: ép quá chậm";
    }
    if (Number(metrics.meanRateBpm) > 120) {
      return "Lần trước chưa đạt: ép quá nhanh";
    }
  }
  return "Lần trước chưa đạt: cần tập lại bước này";
}

/**
 * Suy diễn mô hình hiển thị Trang chủ từ trạng thái store theo đúng Spec mục 5.3.
 */
export function deriveHomeViewModel(stateSnapshot) {
  const state = stateSnapshot || createInitialState();
  const displayName = String(state.profile?.displayName || "").trim();
  const greeting = displayName ? `Chào ${displayName}` : "Chào bạn";

  const allResults = Array.isArray(state.results) ? state.results : [];
  // Phiên bị gián đoạn không tính là chưa đạt và không tính vào tiến độ (Spec B6x)
  const completedResults = allResults.filter((r) => r && r.outcome !== "interrupted");

  const cprSummary = summarizeModuleProgress(state.progress, "cpr");
  const bleedSummary = summarizeModuleProgress(state.progress, "cam-mau");
  const bothModulesDone = cprSummary.allDone && bleedSummary.allDone;

  // Nếu cả hai module chưa có pct trong progress nhưng đã có kết quả phiên tập thì suy diễn từ phiên gần nhất
  if (!cprSummary.started && !bleedSummary.started && completedResults.length > 0) {
    const latest = completedResults[0];
    const lvl = latest.level === 3 ? 3 : latest.level === 2 ? 2 : 1;
    if (latest.module === "cam-mau") {
      bleedSummary.started = true;
      bleedSummary.currentLevel = lvl;
    } else {
      cprSummary.started = true;
      cprSummary.currentLevel = lvl;
    }
  }

  const anyStarted =
    cprSummary.started || bleedSummary.started || completedResults.length > 0;

  const moduleCards = [
    cprSummary.allDone
      ? {
          id: "cpr",
          state: "done",
          title: MODULE_META.cpr.fullTitle,
          meta: "Đã đạt cả 3 cấp",
          pictogramKind: MODULE_META.cpr.pictogramKind,
        }
      : cprSummary.started
        ? {
            id: "cpr",
            state: "progress",
            title: MODULE_META.cpr.fullTitle,
            levelProgress: `${cprSummary.currentLevel}/3`,
            progressPct: cprSummary.currentPct,
            pictogramKind: MODULE_META.cpr.pictogramKind,
          }
        : {
            id: "cpr",
            state: "new",
            title: MODULE_META.cpr.fullTitle,
            meta: "Chưa bắt đầu",
            pictogramKind: MODULE_META.cpr.pictogramKind,
          },
    bleedSummary.allDone
      ? {
          id: "cam-mau",
          state: "done",
          title: MODULE_META["cam-mau"].fullTitle,
          meta: "Đã đạt cả 3 cấp",
          pictogramKind: MODULE_META["cam-mau"].pictogramKind,
        }
      : bleedSummary.started
        ? {
            id: "cam-mau",
            state: "progress",
            title: MODULE_META["cam-mau"].fullTitle,
            levelProgress: `${bleedSummary.currentLevel}/3`,
            progressPct: bleedSummary.currentPct,
            pictogramKind: MODULE_META["cam-mau"].pictogramKind,
          }
        : {
            id: "cam-mau",
            state: "new",
            title: MODULE_META["cam-mau"].fullTitle,
            meta: "Chưa bắt đầu",
            pictogramKind: MODULE_META["cam-mau"].pictogramKind,
          },
  ];

  if (!anyStarted) {
    return {
      mode: "nguoi-moi",
      greeting,
      subtitle: "Bắt đầu bằng 5 phút đầu tiên nhé",
      hero: {
        type: "new",
        module: "cpr",
        cap: 1,
        title: "CPR · Cấp 1",
        meta: "Bắt đầu · Tập từng kỹ năng, khoảng 5 phút",
        ctaLabel: "Tập ngay",
      },
      modules: moduleCards,
      upcoming: {
        title: "Sắp có",
        meta: "Tư thế nằm nghiêng an toàn, Hóc dị vật",
      },
    };
  }

  // Chọn bài đang học dở cho thẻ chính (ưu tiên module vừa tập nếu chưa xong cả 3 cấp)
  let heroModuleId = "cpr";
  let heroSummary = cprSummary;

  const latestCompleted = completedResults[0] || null;
  if (
    latestCompleted?.module === "cam-mau" &&
    bleedSummary.started &&
    !bleedSummary.allDone
  ) {
    heroModuleId = "cam-mau";
    heroSummary = bleedSummary;
  } else if (cprSummary.started && !cprSummary.allDone) {
    heroModuleId = "cpr";
    heroSummary = cprSummary;
  } else if (bleedSummary.started && !bleedSummary.allDone) {
    heroModuleId = "cam-mau";
    heroSummary = bleedSummary;
  } else if (cprSummary.allDone && !bleedSummary.started) {
    return {
      mode: "dang-hoc",
      greeting,
      subtitle: "Bắt đầu bằng 5 phút đầu tiên nhé",
      hero: {
        type: "new",
        module: "cam-mau",
        cap: 1,
        title: "Cầm máu · Cấp 1",
        meta: "Bắt đầu · Tập từng kỹ năng, khoảng 5 phút",
        ctaLabel: "Tập ngay",
      },
      modules: moduleCards,
      upcoming: {
        title: "Sắp có",
        meta: "Tư thế nằm nghiêng an toàn, Hóc dị vật",
      },
    };
  }

  const heroMeta = MODULE_META[heroModuleId];
  const cap = heroSummary.currentLevel;
  const estMinutes = LEVEL_ESTIMATED_MINUTES[cap] || 6;
  const previousNote = buildPreviousFailureNote(completedResults, heroModuleId, cap);

  return {
    mode: "dang-hoc",
    greeting,
    subtitle: `Tập ${estMinutes} phút hôm nay?`,
    hero: {
      type: "continue",
      module: heroModuleId,
      variant: state.progress?.[heroModuleId]?.activeVariant || MODULE_META[heroModuleId].defaultVariant,
      cap,
      title: `${heroMeta.shortTitle} · Cấp ${cap}`,
      meta: bothModulesDone ? "" : `Tiếp tục · khoảng ${estMinutes} phút`,
      progressPct: bothModulesDone ? null : heroSummary.currentPct,
      progressPrefix: bothModulesDone ? "" : "Đã xong",
      progressSuffix: bothModulesDone ? "" : "cấp này",
      progressAriaLabel: bothModulesDone ? "" : `Tiến độ ${heroMeta.shortTitle} Cấp ${cap}`,
      previousNote,
      ctaLabel: "Tập ngay",
    },
    modules: moduleCards,
    upcoming: {
      title: "Sắp có",
      meta: "Tư thế nằm nghiêng an toàn, Hóc dị vật",
    },
  };
}

function resolveSnapshotForHome(ctx) {
  const forcedState = ctx?.params?.state;
  if (
    forcedState === "nguoi-moi" ||
    forcedState === "dang-hoc" ||
    forcedState === "hop-goi-115"
  ) {
    return createGoi1HomeFixtureState(forcedState);
  }
  if (ctx?.store && typeof ctx.store.getState === "function") {
    return ctx.store.getState();
  }
  return createInitialState();
}

/**
 * Trang chủ (Figma: 76:114 người mới, 76:146 đang học, 177:778 hộp gọi 115)
 * Khớp cấu trúc DOM của design/hifi/final/screens/trang-chu-*.html & hop-goi-115.html.
 */
export const homeScreen = {
  id: "home",
  orientation: "portrait",
  render(ctx = {}) {
    const forcedState = ctx?.params?.state || "";
    const snapshot = resolveSnapshotForHome(ctx);
    const vm = deriveHomeViewModel(snapshot);

    const heroNode = createHeroCard({
      id: "ready",
      type: vm.hero.type,
      title: vm.hero.title,
      meta: vm.hero.meta,
      progressPct: vm.hero.type === "continue" ? vm.hero.progressPct : null,
      progressPrefix: vm.hero.progressPrefix || "",
      progressSuffix: vm.hero.progressSuffix || "",
      progressAriaLabel: vm.hero.progressAriaLabel || "",
      previousNote: vm.hero.previousNote || "",
      ctaLabel: vm.hero.ctaLabel,
      onAction: () => {
        if (typeof ctx.go === "function") {
          ctx.go("b1-dao-cu", {
            module: vm.hero.module,
            ...(vm.hero.type === "continue" && vm.hero.variant !== MODULE_META[vm.hero.module].defaultVariant
              ? { variant: vm.hero.variant }
              : {}),
            cap: vm.hero.cap,
          });
        }
      },
    });

    const moduleNodes = vm.modules.map((mod) => {
      const card = createModuleCard({
        state: mod.state,
        title: mod.title,
        meta: mod.meta || "",
        levelProgress: mod.levelProgress || null,
        progressPct: typeof mod.progressPct === "number" ? mod.progressPct : null,
        pictogramKind: mod.pictogramKind,
        href: buildHash("a1-module", { state: mod.id }),
      });
      card.addEventListener("click", (ev) => {
        ev.preventDefault();
        if (typeof ctx.go === "function") {
          ctx.go("a1-module", { state: mod.id });
        }
      });
      return card;
    });

    const { fab, dialog } = createEmergency115({
      dialogProps: { id: "dialog-115" },
    });

    const fabBubble = el(
      "span",
      { className: "fab-115-bubble", "aria-hidden": "true" },
      "Gọi 115"
    );
    fabBubble.addEventListener("click", () => {
      fab.click();
    });

    const tabRoutes = {
      tap: "home",
      tiendo: "a2-tien-do",
      canhan: "a3-ca-nhan",
    };

    const tabBar = createTabBar({
      active: "tap",
      navLabel: "Điều hướng chính",
      tabs: [
        { id: "tap", label: "Tập", href: buildHash("home"), icon: "tab-tap" },
        { id: "tiendo", label: "Tiến độ", href: buildHash("a2-tien-do"), icon: "tab-tiendo" },
        { id: "canhan", label: "Cá nhân", href: buildHash("a3-ca-nhan"), icon: "tab-canhan" },
      ],
    });

    for (const tabItem of tabBar.querySelectorAll(".tab-bar__item")) {
      const tabKey = tabItem.getAttribute("data-tab");
      const targetId = tabRoutes[tabKey];
      if (targetId) {
        tabItem.addEventListener("click", (ev) => {
          ev.preventDefault();
          if (typeof ctx.go === "function") {
            ctx.go(targetId);
          }
        });
      }
    }

    const frame = el(
      "div",
      {
        className: "app-frame",
        dataset: {
          screen: "home",
          homeState: forcedState || vm.mode,
        },
      },
      [
        el("main", { className: "app-scroll app-scroll--with-fab", id: "main-content" }, [
          el("header", { className: "home-header" }, [
            el("h1", { className: "home-header__title" }, vm.greeting),
            el("p", { className: "home-header__subtitle" }, vm.subtitle),
          ]),
          el("div", { className: "home-hero-showcase" }, [
            el("div", { className: "home-banner", "aria-hidden": "true" }, [
              el("img", {
                src: "./assets/illustrations/trang-chu-banner.webp",
                alt: "",
                width: 358,
                height: 192,
              }),
            ]),
            heroNode,
          ]),
          el("section", { "aria-labelledby": "modules-heading" }, [
            el("h2", { className: "section-heading", id: "modules-heading" }, "Module"),
            el("div", { className: "module-stack" }, moduleNodes),
          ]),
        ]),
        fabBubble,
        fab,
        dialog,
        tabBar,
      ]
    );

    let openTimer = null;
    if (forcedState === "hop-goi-115") {
      if (typeof HTMLDialogElement === "undefined") {
        openDialog(dialog);
      } else {
        openTimer = setTimeout(() => {
          if (dialog.isConnected) {
            openDialog(dialog);
          }
        }, 0);
      }
    }

    frame.destroy = () => {
      if (openTimer !== null) {
        clearTimeout(openTimer);
        openTimer = null;
      }
      closeDialog(dialog);
    };

    return frame;
  },
};

export default homeScreen;
