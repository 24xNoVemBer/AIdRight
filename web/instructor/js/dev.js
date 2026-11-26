/**
 * Trang danh mục kiểm tra toàn bộ 8 màn × 15 trạng thái Gói 7 (web/instructor/dev.html).
 */

import {
  el,
  tnum,
  createLogo,
  createButton,
  createStatusChip,
} from "../../app/js/components/index.js";
import { expandInstructorStates } from "./manifest.js";
import { buildInstructorHash, createDataTable } from "./shell.js";

export function mountInstructorDevCatalog(customRoot = null) {
  const root = customRoot || document.getElementById("instructor-dev-root");
  if (!root) {
    return null;
  }

  const rows = expandInstructorStates();

  const header = el("header", { className: "ins-dev-header" }, [
    el("div", { className: "ins-dev-header__titles" }, [
      createLogo({ showMark: true }),
      el(
        "h1",
        { className: "ins-dev-header__title" },
        "Danh mục màn Gói 7 · Web Giảng viên"
      ),
      el("p", { className: "ins-dev-header__desc" }, [
        "Tổng cộng ",
        tnum(rows.length),
        " trạng thái màn hình Đợt 1 (Desktop ",
        tnum("1440×900"),
        "). Bấm vào từng đường dẫn để mở trực tiếp trong ứng dụng.",
      ]),
    ]),
    createButton({
      label: "Mở Web Giảng viên",
      kind: "primary",
      href: "./index.html",
      fullWidth: false,
    }),
  ]);

  const table = createDataTable({
    ariaLabel: "Danh mục màn hình và trạng thái Gói 7",
    columns: [
      { key: "route", label: "Đường dẫn", width: "340px" },
      { key: "title", label: "Màn hình & trạng thái", width: "340px" },
      { key: "figma", label: "Node Figma", width: "160px" },
      { key: "status", label: "Trạng thái dựng", width: "180px" },
    ],
    rows: rows.map((row) => {
      const routeHash = buildInstructorHash(row.id, { state: row.state });
      const href = `./index.html${routeHash}`;
      return {
        dataset: { screenId: row.id, state: row.state },
        cells: [
          el(
            "a",
            {
              className: "ins-table__row-link",
              href,
            },
            routeHash
          ),
          row.stateLabel,
          tnum(row.figma),
          createStatusChip({ status: "ok", label: "Đã làm" }),
        ],
      };
    }),
  });

  root.replaceChildren(header, table);
  root.setAttribute("data-dev-ready", "true");
  return root;
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  mountInstructorDevCatalog();
}
