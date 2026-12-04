// B7 Kết quả chi tiết dọc (390 × 844+ · Figma 79:143 đạt, 79:199 chưa đạt, 79:274 Cầm máu, 79:311 gián đoạn)
// Khớp cấu trúc hi-fi chuẩn design/hifi/final/screens/b7-ket-qua-dat.html

import {
  el,
  svgEl,
  tnum,
  uid,
  createIcon,
  createButton,
  createStatusChip,
} from "../../components/index.js";
import { getVariantSkillDefs } from "../goi2/progress-logic.js";
import { SESSION_COPY } from "../../session/steps.js";
import {
  formatMmSs,
  lowerFirstChar,
  buildB7MetaLine,
  resolveSessionResult,
  renderResultNotFound,
  createBackNav,
  resolveComparisonText,
  resolveUnlockedLevel,
  buildB7NavigationTargets,
  renderTextWithScopedTnum,
} from "./helpers.js";

function createPassHeaderBadge() {
  return el("div", { className: "result-header__badge", "aria-hidden": "true" }, [
    svgEl(
      "svg",
      {
        width: "24",
        height: "24",
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2.6",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
      [svgEl("path", { d: "M5 12.5 10 17.5 19 7.5" })]
    ),
  ]);
}

function createFailHeaderBadge() {
  return el(
    "div",
    { className: "result-header__badge result-header__badge--fail", "aria-hidden": "true" },
    [createIcon("warning", { size: 22 })]
  );
}

function createInterruptedHeaderBadge() {
  return el(
    "div",
    {
      className: "result-header__badge result-header__badge--interrupted",
      "aria-hidden": "true",
    },
    [createIcon("pause", { size: 22 })]
  );
}

function mapStepToChipProps(step) {
  switch (step.status) {
    case "ok":
      return { status: "correct", label: step.detail || "Đúng" };
    case "warn":
      return { status: "warn", label: step.detail || "Cảnh báo" };
    case "fail":
      return { status: "danger", label: step.detail || "Sai" };
    case "unseen":
      return { status: "unseen", label: step.detail || "Không thấy" };
    case "unscored":
    default:
      return { status: "unscored", label: step.detail || "Chưa chấm" };
  }
}

function buildDangerErrorsCard(dangerErrors) {
  const rows = dangerErrors.map((d) => {
    const children = [tnum(formatMmSs(d.atSec)), ` · ${d.label}`];
    if (d.resolvedAfterSec !== null && d.resolvedAfterSec !== undefined) {
      children.push(" (đã sửa sau ", tnum(d.resolvedAfterSec), " giây)");
    } else {
      children.push(" (chưa sửa)");
    }
    return el("li", { className: "goi5-danger-list__item" }, children);
  });

  return el(
    "section",
    {
      className: "clinical-panel goi5-danger-panel",
      "aria-label": "Lỗi nguy hiểm",
      dataset: { section: "danger-errors" },
    },
    [
      createStatusChip({
        status: "danger",
        label: `${dangerErrors.length} lỗi nguy hiểm`,
      }),
      el("ul", { className: "goi5-danger-list" }, rows),
      el(
        "p",
        { className: "goi5-danger-panel__note" },
        "Có lỗi nguy hiểm thì chưa đạt, dù đã sửa."
      ),
    ]
  );
}

function buildStepsCard(steps) {
  const headingId = uid("steps-heading");
  const rows = steps.map((st) => {
    const chipProps = mapStepToChipProps(st);
    return el("li", { className: "step-list__row" }, [
      el("span", { className: "step-list__name" }, renderTextWithScopedTnum(st.label)),
      createStatusChip(chipProps),
    ]);
  });

  return el(
    "section",
    {
      className: "clinical-panel",
      "aria-labelledby": headingId,
      dataset: { section: "steps" },
    },
    [
      el("h2", { className: "clinical-panel__heading", id: headingId }, "Từng bước"),
      el("ul", { className: "step-list" }, rows),
    ]
  );
}

function buildMetricsCard(result) {
  const headingId = uid("metrics-heading");
  const m = result.metrics || {};

  let rows = [];
  if (result.module === "cam-mau") {
    const isMissing = (v) => v === undefined || v === null;
    const missingEl = () =>
      el("span", { className: "metric-list__value metric-list__value--muted" }, "chưa đo");
    const row = (label, value, suffix) =>
      el("li", { className: "metric-list__row" }, [
        el("span", { className: "metric-list__label" }, label),
        isMissing(value)
          ? missingEl()
          : el("span", { className: "metric-list__value" }, [
              tnum(suffix === null ? formatMmSs(value) : value),
              ...(suffix ? [suffix] : []),
            ]),
      ]);

    // Cầm máu không chấm bằng camera (Owner duyệt 04/12): liftCount là cờ tự đánh giá 0/1.
    rows = [
      row("Thời gian giữ ép", m.holdDurationSec, null),
      el("li", { className: "metric-list__row" }, [
        el("span", { className: "metric-list__label" }, SESSION_COPY.bleedSelfReportMetricLabel),
        isMissing(m.liftCount)
          ? missingEl()
          : el("span", { className: "metric-list__value" },
            Number(m.liftCount) > 0 ? SESSION_COPY.bleedSelfReportYesLabel : SESSION_COPY.bleedSelfReportNoLabel),
      ]),
    ];
  } else {
    rows = [
      el("li", { className: "metric-list__row" }, [
        el("span", { className: "metric-list__label" }, "Nhịp trung bình"),
        m.meanRateBpm !== null && m.meanRateBpm !== undefined
          ? el("span", { className: "metric-list__value" }, [
              tnum(m.meanRateBpm),
              " lần/phút",
            ])
          : el(
              "span",
              { className: "metric-list__value metric-list__value--muted" },
              "chưa đo"
            ),
      ]),
      el("li", { className: "metric-list__row" }, [
        el("span", { className: "metric-list__label" }, "Trong 100–120 lần/phút"),
        m.inTargetPct !== null && m.inTargetPct !== undefined
          ? tnum(`${m.inTargetPct}%`, "metric-list__value")
          : el(
              "span",
              { className: "metric-list__value metric-list__value--muted" },
              "chưa đo"
            ),
      ]),
      el("li", { className: "metric-list__row" }, [
        el("span", { className: "metric-list__label" }, "Khoảng dừng dài nhất"),
        m.longestPauseSec !== null && m.longestPauseSec !== undefined
          ? el("span", { className: "metric-list__value" }, [
              tnum(m.longestPauseSec),
              " giây",
            ])
          : el(
              "span",
              { className: "metric-list__value metric-list__value--muted" },
              "chưa đo"
            ),
      ]),
      el("li", { className: "metric-list__row" }, [
        el("span", { className: "metric-list__label" }, "Tay rời ngực"),
        m.handsOffCount !== null && m.handsOffCount !== undefined
          ? el("span", { className: "metric-list__value" }, [
              tnum(m.handsOffCount),
              " lần",
            ])
          : el(
              "span",
              { className: "metric-list__value metric-list__value--muted" },
              "chưa đo"
            ),
      ]),
      el("li", { className: "metric-list__row" }, [
        el("span", { className: "metric-list__label" }, "Độ sâu ép"),
        el(
          "span",
          { className: "metric-list__value metric-list__value--muted" },
          "chưa đo"
        ),
      ]),
    ];
  }

  return el(
    "section",
    {
      className: "clinical-panel",
      "aria-labelledby": headingId,
      dataset: { section: "metrics" },
    },
    [
      el("h2", { className: "clinical-panel__heading", id: headingId }, "Chỉ số"),
      el("ul", { className: "metric-list" }, rows),
      ...(result.module === "cam-mau"
        ? [el("p", { className: "goi5-metric-note" }, SESSION_COPY.bleedSelfReportNote)]
        : []),
    ]
  );
}

function buildTimelineCard(timeline) {
  const headingId = uid("timeline-heading");
  const rows = timeline.map((ev) => {
    const isErr = ev.severity === "danger" || ev.severity === "warn";
    const chip = isErr
      ? createStatusChip({
          status: ev.severity === "danger" ? "danger" : "warn",
          label:
            ev.chipLabel || (ev.severity === "danger" ? "Nguy hiểm" : "Cảnh báo"),
        })
      : null;

    return el("li", { className: "step-list__row" }, [
      el("span", { className: "step-list__name" }, [
        tnum(formatMmSs(ev.atSec), "goi5-timeline__time"),
        ev.label,
      ]),
      chip,
    ]);
  });

  return el(
    "section",
    {
      className: "clinical-panel",
      "aria-labelledby": headingId,
      dataset: { section: "timeline" },
    },
    [
      el("h2", { className: "clinical-panel__heading", id: headingId }, "Dòng thời gian"),
      el("ul", { className: "step-list" }, rows),
    ]
  );
}

function buildComparisonCard(comparisonText) {
  const headingId = uid("compare-heading");
  return el(
    "section",
    {
      className: "clinical-panel",
      "aria-labelledby": headingId,
      dataset: { section: "comparison" },
    },
    [
      el(
        "h2",
        { className: "clinical-panel__heading", id: headingId },
        "So với lần trước"
      ),
      el(
        "p",
        { className: "clinical-panel__body" },
        renderTextWithScopedTnum(comparisonText)
      ),
    ]
  );
}

function buildUnlockCallout(unlockedLevel) {
  const headingId = uid("unlock-heading");
  const titleText = unlockedLevel === 3 ? "Đã mở cấp 3" : `Đã mở cấp ${unlockedLevel}`;
  const descText =
    unlockedLevel === 3
      ? "Bạn có thể thử tình huống không có lời nhắc."
      : "Bạn có thể tập quy trình có nhắc.";

  return el(
    "section",
    {
      className: "unlock-callout",
      "aria-labelledby": headingId,
      dataset: { section: "unlock", unlockedLevel: String(unlockedLevel) },
    },
    [
      el("img", {
        className: "unlock-callout__pictogram",
        src: "./assets/pictograms/pictogram-unlock-level3.svg",
        width: "48",
        height: "48",
        alt: "",
      }),
      el("div", {}, [
        el("h2", { className: "unlock-callout__title", id: headingId }, titleText),
        el("p", { className: "unlock-callout__desc" }, descText),
      ]),
    ]
  );
}

function buildRecommendedSkillCallout(recommendedSkill) {
  const headingId = uid("recommend-heading");
  return el(
    "section",
    {
      className: "unlock-callout",
      "aria-labelledby": headingId,
      dataset: { section: "recommended" },
    },
    [
      el("div", {}, [
        el("h2", { className: "unlock-callout__title", id: headingId }, "Nên tập lại"),
        el("p", { className: "unlock-callout__desc" }, recommendedSkill.label),
      ]),
    ]
  );
}

export function render(ctx) {
  const { result, fromStore } = resolveSessionResult(ctx);
  if (!result) {
    return renderResultNotFound(ctx);
  }
  const { retryParams, moduleParams } = buildB7NavigationTargets(result);
  const backNav = createBackNav("Quay lại", () => ctx.params?.from === "history"
    ? ctx.back("a2-tien-do", { filter: ctx.params.filter })
    : ctx.back("a1-module", moduleParams));
  const sampleLabel = fromStore && !ctx.sampleResult ? null : el("p", { className: "result-header__meta" }, "Mẫu");

  // 1. Trạng thái phiên bị gián đoạn (Figma 79:311 — không tính chưa đạt, không trừ tiến độ)
  if (result.outcome === "interrupted") {
    const reasonText = lowerFirstChar(result.interruptionReason) || "ứng dụng tạm dừng";
    const descSentence = `Lần tập này bị ngắt giữa chừng vì ${reasonText}. Nó không tính là chưa đạt và không tính vào tiến độ.`;

    const mainEl = el("main", { className: "result-scroll", id: "main-content" }, [
      backNav,
      el("header", { className: "result-header" }, [
        createInterruptedHeaderBadge(),
        el("div", {}, [
          el("h1", { className: "result-header__title" }, "Gián đoạn"),
        ]),
      ]),
      sampleLabel,
      el("div", { className: "goi5-interrupted-chip" }, [
        createStatusChip({ status: "interrupted", label: "Gián đoạn" }),
      ]),
      el("p", { className: "goi5-interrupted-desc" }, descSentence),
      el("div", { className: "result-actions result-actions--pushed" }, [
        createButton({
          label: "Tập lại",
          kind: "primary",
          onClick: () => ctx.go("b1-dao-cu", retryParams),
        }),
        createButton({
          label: "Về module",
          kind: "secondary",
          onClick: () => ctx.go("a1-module", moduleParams, { back: true }),
        }),
      ]),
    ]);

    return el(
      "div",
      {
        className: "app-frame--scroll",
        dataset: { outcome: "interrupted", resultId: result.id },
      },
      [mainEl]
    );
  }

  // 2. Phiên hoàn tất: Đạt / Chưa đạt (Figma 79:143, 79:199, 79:274)
  const isPass = result.outcome === "pass";
  const hasDangerErrors = Array.isArray(result.dangerErrors) && result.dangerErrors.length > 0;
  const hasSteps = Array.isArray(result.steps) && result.steps.length > 0;
  const hasTimelineErrors =
    Array.isArray(result.timeline) &&
    result.timeline.some((ev) => ev.severity === "danger" || ev.severity === "warn");

  const comparisonText = fromStore ? resolveComparisonText(ctx.store, result) : null;
  const unlockedLevel = resolveUnlockedLevel(fromStore ? ctx.store : null, result, fromStore);
  const isBleedLevel1Pass =
    isPass && result.module === "cam-mau" && result.level === 1;

  const titleChildren =
    result.level === 3 && result.score !== null && result.score !== undefined
      ? [isPass ? "Đạt · " : "Chưa đạt · ", tnum(`${result.score}/100`)]
      : isPass
        ? "Đạt"
        : "Chưa đạt";

  const sections = [
    backNav,
    el("header", { className: "result-header" }, [
      isPass ? createPassHeaderBadge() : createFailHeaderBadge(),
      el("div", {}, [
        el("h1", { className: "result-header__title" }, titleChildren),
        el("p", { className: "result-header__meta" }, buildB7MetaLine(result)),
      ]),
    ]),
    sampleLabel,
    isPass
      ? el("div", { className: "goi5-pass-art", "aria-hidden": "true" }, [
          el("img", {
            src: "./assets/illustrations/b7-ket-qua-dat.webp",
            alt: "",
            width: 358,
            height: 170,
          }),
        ])
      : null,
  ];

  // Quy tắc bắt buộc: Lỗi nguy hiểm luôn đặt lên đầu tiên ngay dưới header
  if (hasDangerErrors) {
    sections.push(buildDangerErrorsCard(result.dangerErrors));
  }

  if (hasSteps) {
    sections.push(buildStepsCard(result.steps));
  }

  sections.push(buildMetricsCard(result));

  if (hasTimelineErrors) {
    sections.push(buildTimelineCard(result.timeline));
  }

  if (comparisonText) {
    sections.push(buildComparisonCard(comparisonText));
  }

  if (isBleedLevel1Pass) {
    const lvl1Prog =
      ctx.store && typeof ctx.store.getProgress === "function"
        ? ctx.store.getProgress("cam-mau", result.variant || "mac-dinh", 1)
        : null;
    const savedStreak = Number(lvl1Prog?.skills?.[result.skillId || ""]?.streak || 0);
    const streakVal = savedStreak > 0 ? savedStreak : 2;
    sections.push(
      el("p", { className: "goi5-practice-note" }, [
        "Đạt liên tiếp: ",
        tnum(`${streakVal}/3`),
        ". Bài tập rút ngắn còn 60 giây; ngoài đời cần ép ít nhất 10 phút.",
      ])
    );
  }

  if (unlockedLevel) {
    sections.push(buildUnlockCallout(unlockedLevel));
  }

  const recommended = result.outcome === "fail" && fromStore ? result.recommendedSkill : null;
  const skill = recommended && (!recommended.module || recommended.module === result.module)
    ? getVariantSkillDefs(result.module, result.variant).find(({ id }) => id === recommended.skillId)
    : null;
  if (recommended?.label && skill) {
    sections.push(buildRecommendedSkillCallout(recommended));
  }

  const moduleButton = createButton({
    label: "Về module",
    kind: isPass ? "primary" : "secondary",
    onClick: () => ctx.go("a1-module", moduleParams, { back: true }),
  });
  const retryButton = createButton({
    label: "Tập lại",
    kind: isPass ? "secondary" : "primary",
    onClick: () => ctx.go("b1-dao-cu", retryParams),
  });
  const actionButtons = isPass ? [moduleButton, retryButton] : [retryButton, moduleButton];
  if (skill && result.variant && skill.id !== result.skillId) {
    actionButtons.push(createButton({
      label: "Tập lại kỹ năng này",
      kind: "secondary",
      onClick: () => ctx.go("a1-2-the-ky-nang", {
        state: skill.id,
        module: result.module,
        variant: result.variant,
        skill: skill.id,
      }),
    }));
  }
  if (unlockedLevel === 3 && fromStore) {
    const level3 = ctx.store?.getProgress?.(result.module, result.variant, 3);
    if (level3 && level3.state !== "locked") {
      actionButtons.push(createButton({
        label: "Tiếp cấp 3",
        kind: "secondary",
        onClick: () => ctx.go("a1-3-cap-3", {
          module: result.module,
          variant: result.variant,
        }),
      }));
    }
  }

  const actionsClass = isBleedLevel1Pass
    ? "result-actions result-actions--pushed"
    : "result-actions";
  sections.push(el("div", { className: actionsClass }, actionButtons));

  const disclaimerClass = isBleedLevel1Pass
    ? "result-disclaimer result-disclaimer--compact"
    : "result-disclaimer";
  sections.push(
    el(
      "p",
      { className: disclaimerClass },
      "Đây là bản ghi luyện tập, không phải giấy xác nhận trình độ."
    )
  );

  const mainEl = el(
    "main",
    { className: "result-scroll", id: "main-content" },
    sections
  );

  return el(
    "div",
    {
      className: "app-frame--scroll",
      dataset: {
        outcome: result.outcome,
        resultId: result.id,
      },
    },
    [mainEl]
  );
}

export default {
  id: "b7-ket-qua",
  orientation: "portrait",
  render,
};
