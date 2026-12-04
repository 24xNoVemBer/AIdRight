/**
 * Máy trạng thái tiến độ, mở khoá cấp và chuẩn hoá tham số phiên tập cho Gói 2 (A1, A1.1, A1.2, A1.3).
 *
 * Nguồn quy tắc:
 * - Spec mục A1–A1.3 & Phụ lục CPR, Cầm máu:
 *   + "Cấp 2 mở khi kỹ năng camera chấm đạt 3 lần liên tiếp và kỹ năng tự xác nhận đã xác nhận, cùng biến thể."
 *   + "Cấp 3 mở khi đạt cấp 2 một lần."
 * - Biến thể chuẩn đối chiếu từ web/app/js/session/steps.js (VARIANT_LABELS, MODULE_SHORT_LABELS).
 */

import { createInitialState } from "../../core/store.js";
import { VARIANT_LABELS, MODULE_SHORT_LABELS } from "../../session/steps.js";
import {
  A1_MODULE_CONTENT,
  LEVEL_PATH_COPY,
  LEVEL1_SKILLS_BY_MODULE,
  A1_1_COPY,
  CPR_SUMMARY_VARIANT_ORDER,
  createGoi2FixtureState,
} from "../../fixtures/goi2.js";

const CPR_VALID_VARIANTS = new Set(["nguoi-lon", "tre-em", "duoi-nuoc"]);

/**
 * Chuẩn hoá mã module ("cpr" | "cam-mau").
 * @param {string} [rawModule]
 * @returns {"cpr" | "cam-mau"}
 */
export function normalizeModuleId(rawModule) {
  return rawModule === "cam-mau" ? "cam-mau" : "cpr";
}

/**
 * Chuẩn hoá mã biến thể theo đúng hợp đồng web/app/js/session/steps.js.
 * @param {"cpr" | "cam-mau"} moduleId
 * @param {string | null | undefined} [rawVariant]
 * @returns {"duoi-nuoc" | "nguoi-lon" | "tre-em" | "mac-dinh"}
 */
export function normalizeVariantId(moduleId, rawVariant) {
  const mod = normalizeModuleId(moduleId);
  if (mod === "cam-mau") {
    return "mac-dinh";
  }
  if (rawVariant && CPR_VALID_VARIANTS.has(rawVariant) && rawVariant in VARIANT_LABELS) {
    return /** @type {"duoi-nuoc" | "nguoi-lon" | "tre-em"} */ (rawVariant);
  }
  return "duoi-nuoc";
}

/**
 * Lấy danh sách định nghĩa kỹ năng Cấp 1 của đúng module và biến thể.
 * @param {"cpr" | "cam-mau"} moduleId
 * @param {string} [variantId]
 */
export function getVariantSkillDefs(moduleId, variantId) {
  const mod = normalizeModuleId(moduleId);
  const vKey = normalizeVariantId(mod, variantId);
  return LEVEL1_SKILLS_BY_MODULE[mod]?.[vKey] || [];
}

/**
 * Kiểm tra một kỹ năng Cấp 1 đã đạt điều kiện mở khoá hay chưa.
 * - Kỹ năng camera chấm: streak >= 3 (3 lần đạt liên tiếp) hoặc cờ done = true.
 * - Kỹ năng tự xác nhận: confirmed = true hoặc cờ done = true.
 * @param {{ id: string, kind: "camera" | "self-confirm" }} skillDef
 * @param {{ streak?: number, confirmed?: boolean, done?: boolean } | null | undefined} skillProgress
 * @returns {boolean}
 */
export function isSkillCompleted(skillDef, skillProgress) {
  if (!skillDef || !skillProgress) {
    return false;
  }
  if (skillDef.kind === "camera") {
    const streak = Number(skillProgress.streak || 0);
    if (streak >= 3) {
      return true;
    }
    // Nếu có truyền streak tường minh < 3 và chưa đạt 3 lần liên tiếp thì chưa tính xong
    if (typeof skillProgress.streak === "number" && skillProgress.streak < 3) {
      return Boolean(skillProgress.done && skillProgress.streak >= 3);
    }
    return Boolean(skillProgress.done);
  }
  return Boolean(skillProgress.confirmed || skillProgress.done);
}

/**
 * Kiểm tra kho dữ liệu đã có tương tác / dữ liệu thật của người học hay vẫn ở trạng thái trắng ban đầu.
 * @param {any} stateSnapshot
 * @returns {boolean}
 */
export function hasLiveStoreActivity(stateSnapshot) {
  if (!stateSnapshot || typeof stateSnapshot !== "object") {
    return false;
  }
  if (stateSnapshot.profile?.onboarded) {
    return true;
  }
  if (Array.isArray(stateSnapshot.results) && stateSnapshot.results.length > 0) {
    return true;
  }

  const prog = stateSnapshot.progress || {};
  if (prog.cpr?.activeVariant && prog.cpr.activeVariant !== "duoi-nuoc") {
    return true;
  }

  for (const modObj of Object.values(prog)) {
    if (!modObj || typeof modObj !== "object" || !modObj.variants) {
      continue;
    }
    for (const varObj of Object.values(modObj.variants)) {
      const levels = varObj?.levels || {};
      const l1 = levels["1"];
      const l2 = levels["2"];
      const l3 = levels["3"];
      if (l1 && (Number(l1.pct || 0) > 0 || l1.state === "done")) {
        return true;
      }
      if (l1?.skills && Object.keys(l1.skills).length > 0) {
        return true;
      }
      if (l2 && (Number(l2.pct || 0) > 0 || l2.state !== "locked")) {
        return true;
      }
      if (
        l3 &&
        (Number(l3.pct || 0) > 0 ||
          l3.state !== "locked" ||
          (l3.bestScore !== null && l3.bestScore !== undefined))
      ) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Quyết định dùng snapshot mẫu Figma (?state=... khi chụp ảnh trên store trắng) hay đọc trực tiếp từ store.
 */
export function resolveGoi2StateSnapshot(screenId, params = {}, store = null, fixturePreview = false) {
  if (fixturePreview && params.state) {
    const snapshot = createGoi2FixtureState(screenId, params.state);
    if (screenId === "a1-module" && params.state === "hoan-thanh") {
      const levels = snapshot.progress.cpr.variants["duoi-nuoc"].levels;
      levels["1"].state = "done";
      levels["1"].pct = 100;
      levels["2"].state = "done";
      levels["2"].pct = 100;
      levels["3"].state = "current";
    }
    return { snapshot, fromFixture: true };
  }

  const liveSnap =
    store && typeof store.getState === "function"
      ? store.getState()
      : createInitialState();

  const wantsLive =
    params.live === "1" ||
    Boolean(params.module) ||
    Boolean(params.variant) ||
    hasLiveStoreActivity(liveSnap);

  if (!wantsLive && params.state) {
    return {
      snapshot: createGoi2FixtureState(screenId, params.state),
      fromFixture: true,
    };
  }

  return {
    snapshot: liveSnap,
    fromFixture: false,
  };
}

/**
 * Đánh giá danh sách kỹ năng Cấp 1 kèm trạng thái mở khoá tuần tự cho kỹ năng camera.
 */
export function evaluateLevel1Skills(moduleId, variantId, skillsMap = {}) {
  const defs = getVariantSkillDefs(moduleId, variantId);
  const safeSkills = skillsMap && typeof skillsMap === "object" ? skillsMap : {};

  let prevCameraDone = true;
  let activeCameraAssigned = false;
  let doneCount = 0;

  const rows = defs.map((def) => {
    const raw = safeSkills[def.id] || null;
    const done = isSkillCompleted(def, raw);
    if (done) {
      doneCount += 1;
    }

    if (def.kind === "self-confirm") {
      return {
        id: def.id,
        title: def.title,
        kind: "self-confirm",
        cardState: def.cardState,
        unlocked: true,
        done,
        streak: 0,
        subtitle: A1_1_COPY.selfConfirmSub,
        statusKind: done ? "confirmed" : "unseen",
        statusText: done ? A1_1_COPY.statusConfirmed : A1_1_COPY.statusUnseen,
      };
    }

    const rawStreak = Math.max(0, Math.floor(Number(raw?.streak || 0)));
    const unlocked = prevCameraDone || done || rawStreak > 0;
    const isActiveCamera = unlocked && !done && !activeCameraAssigned;
    if (isActiveCamera) {
      activeCameraAssigned = true;
    }
    prevCameraDone = done;

    const displayStreak = done ? 3 : Math.min(2, rawStreak);
    const statusKind = !unlocked
      ? "locked"
      : done
        ? "camera-done"
        : "camera-streak";
    const statusText = !unlocked
      ? A1_1_COPY.statusLocked
      : done
        ? A1_1_COPY.statusCameraDone
        : `${displayStreak}/3`;

    return {
      id: def.id,
      title: def.title,
      kind: "camera",
      cardState: def.cardState,
      unlocked,
      done,
      streak: displayStreak,
      subtitle: isActiveCamera ? A1_1_COPY.cameraActiveSub : A1_1_COPY.cameraSub,
      statusKind,
      statusText,
    };
  });

  const totalCount = defs.length;
  const allDone = totalCount > 0 && doneCount === totalCount;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return {
    rows,
    doneCount,
    totalCount,
    allDone,
    pct,
  };
}

/**
 * Đánh giá toàn bộ lộ trình 3 cấp của một biến thể theo đúng quy tắc mở khoá của Spec.
 */
export function evaluateVariantProgress(snapshotOrStore, moduleId, rawVariantId) {
  const mod = normalizeModuleId(moduleId);
  const modMeta = A1_MODULE_CONTENT[mod];

  let progressMod = null;
  let allResults = [];

  if (snapshotOrStore && typeof snapshotOrStore.getProgress === "function") {
    progressMod = snapshotOrStore.getProgress(mod);
    allResults =
      typeof snapshotOrStore.getResults === "function"
        ? snapshotOrStore.getResults({ module: mod, includeInterrupted: false })
        : [];
  } else {
    progressMod = snapshotOrStore?.progress?.[mod] || null;
    allResults = Array.isArray(snapshotOrStore?.results)
      ? snapshotOrStore.results.filter(
          (r) => r && r.module === mod && r.outcome !== "interrupted"
        )
      : [];
  }

  const activeVariant = normalizeVariantId(
    mod,
    rawVariantId || progressMod?.activeVariant || modMeta.defaultVariant
  );

  const variantObj = progressMod?.variants?.[activeVariant] || { levels: {} };
  const levels = variantObj.levels || {};
  const l1 = levels["1"] || { pct: 0, state: "current", bestScore: null, skills: {} };
  const l2 = levels["2"] || { pct: 0, state: "locked", bestScore: null, skills: {} };
  const l3 = levels["3"] || { pct: 0, state: "locked", bestScore: null, skills: {} };

  const skillEval = evaluateLevel1Skills(mod, activeVariant, l1.skills);
  const hasExplicitSkillsRecord =
    l1.skills && typeof l1.skills === "object" && Object.keys(l1.skills).length > 0;

  // Cấp 1 hoàn thành khi mọi kỹ năng camera >= 3 liên tiếp VÀ mọi kỹ năng tự xác nhận đã xác nhận,
  // hoặc khi store đã đánh dấu rõ l1.state === "done" mà không bị mâu thuẫn bởi bảng skills đang dở.
  const level1Done = hasExplicitSkillsRecord
    ? skillEval.allDone
    : Boolean(l1.state === "done" || skillEval.allDone);

  const level1Pct = level1Done
    ? 100
    : Math.max(0, Math.min(99, Math.max(Number(l1.pct || 0), skillEval.pct)));
  const level1State = level1Done ? "done" : "current";

  const variantResults = allResults.filter(
    (r) => normalizeVariantId(mod, r.variant) === activeVariant
  );

  const level2PassedOnce = variantResults.some(
    (r) => Number(r.level) === 2 && r.outcome === "pass"
  );

  // Spec: "Cấp 2 mở khi kỹ năng camera chấm đạt 3 lần liên tiếp và kỹ năng tự xác nhận đã xác nhận, cùng biến thể"
  const level2Unlocked = hasExplicitSkillsRecord
    ? level1Done
    : Boolean(
        level1Done ||
          l2.state === "current" ||
          l2.state === "done" ||
          level2PassedOnce
      );

  const level2Done = Boolean(
    level2Unlocked &&
      (l2.state === "done" || Number(l2.pct || 0) >= 100 || level2PassedOnce)
  );
  const level2State = level2Done ? "done" : level2Unlocked ? "current" : "locked";
  const level2Pct = level2Done
    ? 100
    : level2Unlocked
      ? Math.max(0, Math.min(99, Math.round(Number(l2.pct || 0))))
      : 0;

  const level3Results = variantResults.filter((r) => Number(r.level) === 3);
  const level3PassedOnce = level3Results.some(
    (r) =>
      r.outcome === "pass" &&
      (r.score === null || r.score === undefined || Number(r.score) >= 80) &&
      (!Array.isArray(r.dangerErrors) || r.dangerErrors.length === 0)
  );

  // Spec: "Cấp 3 mở khi đạt cấp 2 một lần"
  const level3Unlocked = Boolean(
    level2Done || l3.state === "current" || l3.state === "done" || level3PassedOnce
  );
  const level3Done = Boolean(
    level3Unlocked &&
      (l3.state === "done" || Number(l3.pct || 0) >= 100 || level3PassedOnce)
  );
  const level3State = level3Done ? "done" : level3Unlocked ? "current" : "locked";

  const bestScoreFromResults = level3Results.reduce((best, r) => {
    if (typeof r.score !== "number" || Number.isNaN(r.score)) {
      return best;
    }
    return best === null ? r.score : Math.max(best, r.score);
  }, null);

  const bestScore =
    typeof l3.bestScore === "number" && typeof bestScoreFromResults === "number"
      ? Math.max(l3.bestScore, bestScoreFromResults)
      : typeof l3.bestScore === "number"
        ? l3.bestScore
        : bestScoreFromResults;

  const level3Pct = level3Done
    ? 100
    : level3Unlocked
      ? Math.max(0, Math.min(99, Math.round(Number(l3.pct || 0))))
      : 0;

  let activeLevel = 1;
  let summaryPct = level1Pct;
  let ctaLabel = level1Pct > 0 ? "Tập tiếp cấp 1" : "Bắt đầu cấp 1";
  let ctaTarget = "a1-1-ky-nang";

  if (level1Done && !level2Done) {
    activeLevel = 2;
    summaryPct = level2Pct;
    ctaLabel = level2Pct > 0 ? "Tập tiếp cấp 2" : "Bắt đầu cấp 2";
    ctaTarget = "a1-3-cap-2";
  } else if (level1Done && level2Done) {
    activeLevel = 3;
    summaryPct = level3Done ? 100 : level3Pct;
    ctaLabel =
      level3Done || bestScore !== null || level3Pct > 0
        ? "Tập tiếp cấp 3"
        : "Bắt đầu cấp 3";
    ctaTarget = "a1-3-cap-3";
  }

  const levelSteps = [
    {
      level: 1,
      state: level1State,
      title: LEVEL_PATH_COPY.titles[1],
      statusText:
        level1State === "done"
          ? LEVEL_PATH_COPY.statusDone
          : LEVEL_PATH_COPY.statusCurrent,
      targetScreen: "a1-1-ky-nang",
    },
    {
      level: 2,
      state: level2State,
      title: LEVEL_PATH_COPY.titles[2],
      statusText:
        level2State === "done"
          ? LEVEL_PATH_COPY.statusDone
          : level2State === "current"
            ? LEVEL_PATH_COPY.statusCurrent
            : LEVEL_PATH_COPY.statusLocked[2],
      targetScreen: "a1-3-cap-2",
    },
    {
      level: 3,
      state: level3State,
      title: LEVEL_PATH_COPY.titles[3],
      statusText:
        level3State === "done"
          ? LEVEL_PATH_COPY.statusDone
          : level3State === "current"
            ? LEVEL_PATH_COPY.statusCurrent
            : LEVEL_PATH_COPY.statusLocked[3],
      targetScreen: "a1-3-cap-3",
    },
  ];

  const variantLabel = VARIANT_LABELS[activeVariant] || "";
  const moduleShortLabel = MODULE_SHORT_LABELS[mod] || modMeta.shortTitle;

  return {
    module: mod,
    moduleShortLabel,
    variant: activeVariant,
    variantLabel,
    summaryPct,
    activeLevel,
    ctaLabel,
    ctaTarget,
    bestScore,
    levels: {
      1: { state: level1State, pct: level1Pct, done: level1Done },
      2: { state: level2State, pct: level2Pct, unlocked: level2Unlocked, done: level2Done },
      3: {
        state: level3State,
        pct: level3Pct,
        unlocked: level3Unlocked,
        done: level3Done,
        bestScore,
      },
    },
    levelSteps,
    skills: skillEval,
  };
}

/**
 * Tạo mảng tóm tắt tiến độ 3 biến thể CPR cho dòng "Đuối nước 60% · Người lớn 0% · Trẻ em 0%" (Figma 91:679).
 */
export function buildCprVariantSummaries(snapshotOrStore) {
  return CPR_SUMMARY_VARIANT_ORDER.map((item) => {
    const evaluated = evaluateVariantProgress(snapshotOrStore, "cpr", item.id);
    return {
      id: item.id,
      label: item.label,
      pct: evaluated.summaryPct,
    };
  });
}

/**
 * Ghi nhận hoàn thành một kỹ năng tự xác nhận vào store qua setProgress (KHÔNG mở camera).
 * Tự động cập nhật % cấp 1 và mở khoá cấp 2 nếu toàn bộ kỹ năng cấp 1 của biến thể đã đạt.
 */
export async function confirmSelfSkillInStore(
  store,
  { moduleId, variantId, skillId }
) {
  const mod = normalizeModuleId(moduleId);
  const vKey = normalizeVariantId(mod, variantId);
  if (!store || typeof store.setProgress !== "function" || !skillId) {
    return null;
  }

  const currentL1 =
    (typeof store.getProgress === "function"
      ? store.getProgress(mod, vKey, 1)
      : null) || {
      pct: 0,
      state: "current",
      bestScore: null,
      skills: {},
    };

  const prevSkill = currentL1.skills?.[skillId] || {
    streak: 0,
    confirmed: false,
    done: false,
  };

  const mergedSkills = {
    ...(currentL1.skills || {}),
    [skillId]: {
      ...prevSkill,
      confirmed: true,
      done: true,
    },
  };

  const skillEval = evaluateLevel1Skills(mod, vKey, mergedSkills);
  const nextL1State = skillEval.allDone ? "done" : "current";
  const nextL1Pct = skillEval.allDone ? 100 : skillEval.pct;

  await store.setProgress(mod, vKey, 1, {
    activeVariant: vKey,
    pct: nextL1Pct,
    state: nextL1State,
    skills: mergedSkills,
  });

  if (skillEval.allDone) {
    const currentL2 =
      typeof store.getProgress === "function"
        ? store.getProgress(mod, vKey, 2)
        : null;
    if (!currentL2 || currentL2.state === "locked") {
      await store.setProgress(mod, vKey, 2, { state: "current" });
    }
  }

  return {
    module: mod,
    variant: vKey,
    skillId,
    level1Done: skillEval.allDone,
    pct: nextL1Pct,
  };
}

/**
 * Bắt đầu phiên tập từ Gói 2 sang B1 Chọn đạo cụ:
 * - Bắt buộc truyền đầy đủ { module, cap, variant, skill } theo hợp đồng việc 11.
 * - Đồng thời ghi sessionConfig vào store.setRuntime để B4–B6 nhận đủ biến thể, cấp và mã kỹ năng.
 */
export async function startPracticeFromGoi2(
  ctx,
  { module, cap, variant, skill = null, scenario = null }
) {
  const mod = normalizeModuleId(module);
  const vKey = normalizeVariantId(mod, variant);
  const capNum = cap === 3 ? 3 : cap === 2 ? 2 : 1;
  if (capNum === 3 && !evaluateVariantProgress(ctx?.store, mod, vKey).levels[3].unlocked) {
    return null;
  }
  const skillVal = capNum !== 2 && skill ? String(skill) : null;
  const scenarioParam = capNum === 3 && scenario ? { scenario } : {};

  if (ctx?.store) {
    if (typeof ctx.store.setProgress === "function") {
      await ctx.store.setProgress(mod, vKey, null, { activeVariant: vKey });
    }
    if (typeof ctx.store.setRuntime === "function") {
      ctx.store.setRuntime("sessionConfig", {
        module: mod,
        variant: vKey,
        level: capNum,
        skillId: skillVal,
        ...scenarioParam,
      });
    }
  }

  if (typeof ctx?.go === "function") {
    return ctx.go("b1-dao-cu", {
      module: mod,
      cap: capNum,
      variant: vKey,
      skill: skillVal,
      ...scenarioParam,
    });
  }
  return null;
}
