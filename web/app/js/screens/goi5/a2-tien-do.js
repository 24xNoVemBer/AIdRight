// A2 Tiến độ — Lịch sử theo ngày & trạng thái trống (390 × 844 · Figma 77:150, 77:207)
// Phạm vi Đ1: chỉ làm lịch sử theo ngày và lọc module; bỏ hoàn toàn phần Đ2 (Tổng quan, lỗi hay mắc, lịch ôn).

import {
  el,
  createButton,
  createHistoryRow,
} from "../../components/index.js";
import { createA2FixtureResults } from "../../fixtures/goi5.js";
import {
  formatHistoryRowModel,
  groupResultsByDate,
  createAppTabBar,
} from "./helpers.js";

const MODULE_FILTERS = Object.freeze([
  { id: "all", label: "Tất cả" },
  { id: "cpr", label: "CPR" },
  { id: "cam-mau", label: "Cầm máu" },
]);

function resolveA2Results(ctx) {
  const stateParam = ctx?.params?.state || "";
  if (ctx.fixturePreview && stateParam === "trong") {
    return [];
  }
  const storeResults =
    ctx?.store && typeof ctx.store.getResults === "function"
      ? ctx.store.getResults()
      : [];

  if (storeResults.length > 0) {
    return storeResults;
  }
  if (ctx.fixturePreview && stateParam === "co-lich-su") {
    return createA2FixtureResults();
  }
  return [];
}

function buildEmptyContent(ctx) {
  return el("div", { className: "goi5-empty-box", dataset: { state: "trong" } }, [
    el("div", { className: "goi5-hero-art goi5-hero-art--full" }, [
      el("img", {
        src: "./assets/illustrations/a2-trong.webp",
        alt: "Chưa có gì ở đây",
        width: 358,
        height: 200,
      }),
    ]),
    el("h2", { className: "goi5-empty-title" }, "Chưa có buổi tập nào"),
    el(
      "p",
      { className: "goi5-empty-desc" },
      "Sau mỗi lần tập, kết quả sẽ hiện ở đây để bạn xem lại."
    ),
    createButton({
      label: "Bắt đầu với CPR cấp 1",
      kind: "primary",
      size: "lg",
      onClick: () => ctx.go("a1-module", { state: "cpr", module: "cpr" }),
    }),
  ]);
}

export function render(ctx) {
  const allResults = resolveA2Results(ctx);
  const fromFixture = ctx.fixturePreview && !ctx.store?.getResults?.().length;
  const requestedFilter = ctx.params?.filter;
  let activeFilter = MODULE_FILTERS.some(({ id }) => id === requestedFilter)
    ? requestedFilter
    : "all";

  if (allResults.length === 0) {
    const emptyMain = el(
      "main",
      { className: "app-scroll goi5-tab-scroll", id: "main-content" },
      [
        el("h1", { className: "goi5-page-title" }, "Tiến độ"),
        ctx.fixturePreview ? el("p", { className: "goi5-local-note" }, "Mẫu") : null,
        buildEmptyContent(ctx),
      ]
    );
    return el("div", { className: "app-frame", dataset: { state: "trong" } }, [
      emptyMain,
      createAppTabBar("tiendo", ctx.go),
    ]);
  }

  const filterBar = el("div", {
    className: "goi5-filter-bar",
    role: "group",
    "aria-label": "Lọc lịch sử theo module",
  });

  const groupsHost = el("div", { className: "goi5-date-groups" });

  function renderFilteredGroups() {
    filterBar.replaceChildren(
      ...MODULE_FILTERS.map((f) =>
        el(
          "button",
          {
            type: "button",
            className: "goi5-filter-pill",
            "aria-pressed": activeFilter === f.id ? "true" : "false",
            dataset: { filter: f.id },
            onClick: () => {
              activeFilter = f.id;
              renderFilteredGroups();
            },
          },
          f.label
        )
      )
    );

    const filtered =
      activeFilter === "all"
        ? allResults
        : allResults.filter((r) => r.module === activeFilter);

    if (filtered.length === 0) {
      groupsHost.replaceChildren(
        el("p", { className: "goi5-empty-desc" }, "Chưa có buổi tập nào")
      );
      return;
    }

    const groups = groupResultsByDate(filtered);
    const groupNodes = groups.map((group) => {
      const listItems = group.items.map((resItem) => {
        const rowModel = formatHistoryRowModel(resItem);
        return el("li", {}, [
          createHistoryRow({
            title: rowModel.title,
            meta: rowModel.meta,
            chipStatus: rowModel.chipStatus,
            chipLabel: rowModel.chipLabel,
            onClick: () => {
              const filter = activeFilter === "all" ? null : activeFilter;
              return ctx.go("b7-ket-qua", { id: rowModel.id, from: "history", filter }, {
                backParams: { filter },
              });
            },
          }),
        ]);
      });

      return el(
        "section",
        {
          className: "goi5-date-group",
          dataset: { dateKey: group.dateKey },
        },
        [
          el("h2", { className: "goi5-date-group__heading" }, group.heading),
          el("ul", { className: "goi5-history-list" }, listItems),
        ]
      );
    });

    groupsHost.replaceChildren(...groupNodes);
  }

  renderFilteredGroups();

  const mainEl = el(
    "main",
    { className: "app-scroll goi5-tab-scroll", id: "main-content" },
    [
      el("h1", { className: "goi5-page-title" }, "Tiến độ"),
      filterBar,
      el("p", { className: "goi5-local-note" }, ctx.fixturePreview || fromFixture ? "Mẫu" : "Lịch sử chỉ lưu trên máy này"),
      groupsHost,
    ]
  );

  return el("div", { className: "app-frame", dataset: { state: "co-lich-su" } }, [
    mainEl,
    createAppTabBar("tiendo", ctx.go),
  ]);
}

export default {
  id: "a2-tien-do",
  orientation: "portrait",
  render,
};
