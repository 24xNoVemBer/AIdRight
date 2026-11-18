/**
 * Thành phần khung desktop Web Giảng viên (Gói 7):
 * - Thanh bên 240px (Logo First AIde, mục "Lớp" Đ1, 3 mục Đ2 mờ không bấm được).
 * - Đầu trang chuẩn, thanh tab viên nang, bảng ngữ nghĩa <table>, chip quản trị phi lâm sàng.
 */

import {
  el,
  createLogo,
  createIcon,
} from "../../app/js/components/index.js";

export function buildInstructorHash(id, params = {}) {
  const cleanId = String(id || "").replace(/^#?\/+/, "").trim();
  const usp = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) {
    if (v !== undefined && v !== null && v !== "") {
      usp.set(k, String(v));
    }
  }
  const q = usp.toString();
  return q ? `#/${cleanId}?${q}` : `#/${cleanId}`;
}

export function createSidebar({ activeSection = "lop", go }) {
  const lopHref = buildInstructorHash("d2-danh-sach-lop");
  const lopLink = el(
    "a",
    {
      className:
        activeSection === "lop"
          ? "ins-nav__item ins-nav__item--active"
          : "ins-nav__item",
      href: lopHref,
      "aria-current": activeSection === "lop" ? "page" : null,
      onClick: (ev) => {
        if (typeof go === "function") {
          ev.preventDefault();
          go("d2-danh-sach-lop");
        }
      },
    },
    [el("span", {}, "Lớp")]
  );

  const d2Items = [
    { id: "tq", label: "Tổng quan" },
    { id: "on", label: "Ôn lại" },
    { id: "tc", label: "Tổ chức" },
  ].map((item) =>
    el(
      "div",
      {
        className: "ins-nav__item ins-nav__item--disabled",
        role: "listitem",
        "aria-disabled": "true",
        dataset: { navItem: item.id, phase: "d2" },
      },
      [
        el("span", {}, item.label),
        el("span", { className: "ins-nav__d2-badge" }, "Đ2"),
      ]
    )
  );

  const logoEl = createLogo();

  return el("aside", { className: "ins-sidebar", "aria-label": "Thanh bên giảng viên" }, [
    el("div", { className: "ins-sidebar__brand" }, [
      logoEl,
      el("span", { className: "ins-sidebar__role" }, "Giảng viên"),
    ]),
    el(
      "nav",
      { className: "ins-nav", "aria-label": "Điều hướng chính" },
      [
        lopLink,
        el(
          "div",
          {
            role: "list",
            "aria-label": "Mục đợt 2 chưa mở",
            style: { display: "contents" },
          },
          d2Items
        ),
      ]
    ),
  ]);
}

export function createInstructorShell({
  screenId,
  stateName = "",
  go,
  children = [],
  dialogs = [],
}) {
  return el(
    "div",
    {
      className: "ins-layout",
      dataset: {
        screen: screenId,
        state: stateName,
      },
    },
    [
      createSidebar({ activeSection: "lop", go }),
      el(
        "main",
        { className: "ins-main", id: "main-content" },
        children
      ),
      ...dialogs,
    ]
  );
}

export function createPageHeader({ title, subtitle = null, actions = [] }) {
  return el("header", { className: "ins-header" }, [
    el("div", { className: "ins-header__titles" }, [
      el("h1", { className: "ins-header__title" }, title),
      subtitle
        ? el("p", { className: "ins-header__subtitle" }, subtitle)
        : null,
    ]),
    actions && actions.length > 0
      ? el("div", { className: "ins-header__actions" }, actions)
      : null,
  ]);
}

export function createPillTabs({ ariaLabel, tabs = [] }) {
  return el(
    "nav",
    { className: "ins-tabs", "aria-label": ariaLabel },
    tabs.map((tab) => {
      const cls = tab.active ? "ins-tab ins-tab--active" : "ins-tab";
      if (tab.href) {
        return el(
          "a",
          {
            className: cls,
            href: tab.href,
            "aria-current": tab.active ? "page" : null,
            dataset: { tab: tab.id },
            onClick: (ev) => {
              if (typeof tab.onSelect === "function") {
                ev.preventDefault();
                tab.onSelect();
              }
            },
          },
          tab.label
        );
      }
      return el(
        "button",
        {
          type: "button",
          className: cls,
          "aria-pressed": tab.active ? "true" : "false",
          dataset: { tab: tab.id },
          onClick: () => {
            if (typeof tab.onSelect === "function") {
              tab.onSelect();
            }
          },
        },
        tab.label
      );
    })
  );
}

export function createClassSubTabs({
  activeTab,
  classId = "ctd-07",
  detailState = "can-thiep",
  under18 = false,
  go,
}) {
  const consentState = under18 ? "lop-duoi-18" : "nguoi-lon";
  const items = [
    {
      id: "buoi-hoc",
      label: "Buổi học",
      screen: "d2-1-chi-tiet-lop",
      params: { state: detailState, classId },
    },
    {
      id: "hoc-vien",
      label: "Học viên",
      screen: "d5-hoc-vien",
      params: { classId },
    },
    {
      id: "phieu-dong-y",
      label: "Phiếu đồng ý",
      screen: "d8-phieu-dong-y",
      params: { state: consentState, classId },
    },
    {
      id: "xuat",
      label: "Xuất",
      screen: "d6-xuat",
      params: { classId },
    },
  ];

  return createPillTabs({
    ariaLabel: "Mục quản lý lớp học",
    tabs: items.map((item) => ({
      id: item.id,
      label: item.label,
      active: item.id === activeTab,
      href: buildInstructorHash(item.screen, item.params),
      onSelect: () => {
        if (typeof go === "function") {
          go(item.screen, item.params);
        }
      },
    })),
  });
}

/**
 * Chip trạng thái vận hành/hành chính (Đang chạy, Đã nộp, Chưa nộp).
 * Tuân thủ Clinical Color Quarantine: không dùng xanh lá/vàng/đỏ lâm sàng cho trạng thái hành chính.
 */
export function createAdminChip({ kind = "missing", label }) {
  const iconMap = {
    running: "dot",
    submitted: "check",
    missing: "minus",
  };
  const mod = iconMap[kind] ? kind : "missing";
  return el(
    "span",
    {
      className: `ins-admin-chip ins-admin-chip--${mod}`,
      dataset: { adminStatus: mod },
    },
    [
      createIcon(iconMap[mod], { size: 12 }),
      el("span", {}, label),
    ]
  );
}

/**
 * Bảng dữ liệu ngữ nghĩa <table>.
 * columns: [{ key, label, srLabel, width }]
 * rows: [{ cells: [...], onClick }]
 */
export function createDataTable({ ariaLabel, columns = [], rows = [] }) {
  const headCells = columns.map((col) =>
    el(
      "th",
      {
        scope: "col",
        style: col.width ? { width: col.width } : null,
      },
      col.label
        ? col.label
        : el("span", { className: "sr-only" }, col.srLabel || "Thao tác")
    )
  );

  const bodyRows = rows.map((row) =>
    el(
      "tr",
      {
        className: row.onClick ? "ins-table__row--clickable" : null,
        dataset: row.dataset || null,
        onClick: row.onClick
          ? (ev) => {
              if (ev.target && typeof ev.target.closest === "function") {
                const interactive = ev.target.closest("a, button");
                if (interactive) {
                  return;
                }
              }
              row.onClick(ev);
            }
          : null,
      },
      row.cells.map((cell) =>
        el(
          "td",
          cell && typeof cell === "object" && cell.isCellSpec
            ? { className: cell.className || null }
            : {},
          cell && typeof cell === "object" && cell.isCellSpec
            ? cell.content
            : cell
        )
      )
    )
  );

  return el("div", { className: "ins-table-wrap" }, [
    el("table", { className: "ins-table", "aria-label": ariaLabel }, [
      el("thead", {}, [el("tr", {}, headCells)]),
      el("tbody", {}, bodyRows),
    ]),
  ]);
}

export function attachAutoOpenDialog(dialogEl, shouldAutoOpen) {
  let timer = null;
  if (shouldAutoOpen && dialogEl) {
    if (typeof HTMLDialogElement === "undefined") {
      dialogEl.setAttribute("open", "");
    } else {
      timer = setTimeout(() => {
        if (dialogEl.isConnected && typeof dialogEl.showModal === "function" && !dialogEl.open) {
          dialogEl.showModal();
        }
      }, 0);
    }
  }
  return () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    if (dialogEl) {
      if (typeof dialogEl.close === "function" && dialogEl.open) {
        dialogEl.close();
      } else {
        dialogEl.removeAttribute("open");
      }
    }
  };
}
