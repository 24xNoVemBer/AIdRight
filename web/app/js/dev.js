import { el, tnum } from "./components/dom.js";
import { createLogo } from "./components/logo.js";
import { createButton } from "./components/button.js";
import { createStatusChip } from "./components/status-chip.js";
import { expandManifestStates } from "./screens/manifest.js";
import { buildHash } from "./core/router.js";
import { registerAppServiceWorker } from "./pwa.js";

const GOI_TITLES = Object.freeze({
  1: "Gói 1 · Mở đầu, Quyền camera, Trang chủ & Nút 115",
  2: "Gói 2 · Chi tiết Module & Kỹ năng (A1, A1.1, A1.2, A1.3)",
  3: "Gói 3 · Chuẩn bị Phiên tập & Căn chỉnh (B1–B5)",
  4: "Gói 4 · Màn Phiên tập HUD Ngang (B6 & B6x)",
  5: "Gói 5 · Kết quả B7, Tiến độ A2 & Cá nhân A3",
  6: "Gói 6 · Khu C — Chế độ Trạm tại Lớp học",
  7: "Gói 7 · Khu D — Web Giảng viên",
});

function parseDirectoryLinks(html) {
  const out = new Set();
  const re = /href=["']([^"'?#]+)["']/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const clean = decodeURIComponent(m[1]).replace(/^\.\//, "");
    if (clean && !clean.startsWith("..") && !clean.startsWith("/")) {
      out.add(clean);
    }
  }
  return out;
}

/**
 * Thu thập tập hợp đường dẫn module màn hình đã có tệp thật mà không gây request 404.
 */
export async function detectImplementedModules() {
  const implemented = new Set();

  try {
    if (typeof fetch !== "function") {
      return implemented;
    }

    try {
      const precacheRes = await fetch(new URL("../precache.json", import.meta.url), {
        cache: "no-store",
      });
      if (precacheRes && precacheRes.ok) {
        const raw = await precacheRes.json();
        const list = Array.isArray(raw) ? raw : raw.assets || [];
        for (const item of list) {
          const clean = String(item).replace(/^\.\//, "");
          if (clean.startsWith("js/screens/")) {
            implemented.add(`./${clean}`);
          }
        }
      }
    } catch {
      // Bỏ qua nếu chưa sinh precache.json
    }

    try {
      const screensDirUrl = new URL("./screens/", import.meta.url);
      const dirRes = await fetch(screensDirUrl, { cache: "no-store" });
      if (dirRes && dirRes.ok) {
        const html = await dirRes.text();
        if (html.includes("<a ") || html.includes("<A ")) {
          const subdirs = [...parseDirectoryLinks(html)].filter((d) =>
            /^goi[0-9]+\/?$/.test(d)
          );
          await Promise.all(
            subdirs.map(async (sub) => {
              const folder = sub.replace(/\/+$/, "");
              const subRes = await fetch(
                new URL(`./screens/${folder}/`, import.meta.url),
                { cache: "no-store" }
              );
              if (subRes && subRes.ok) {
                const subHtml = await subRes.text();
                for (const file of parseDirectoryLinks(subHtml)) {
                  if (file.endsWith(".js")) {
                    implemented.add(`./js/screens/${folder}/${file}`);
                  }
                }
              }
            })
          );
        }
      }
    } catch {
      // Máy chủ tĩnh không mở directory listing -> dùng kết quả từ precache.json
    }
  } catch {
    return implemented;
  }

  return implemented;
}

function formatViewportLabel(row) {
  const dims = `${row.viewport.width}×${row.viewport.height}`;
  if (row.area === "D") {
    return `Web ${dims}`;
  }
  return row.orientation === "landscape" ? `Ngang ${dims}` : `Dọc ${dims}`;
}

export async function mountDevCatalog(customRoot, customImplementedSet) {
  const root = customRoot || document.getElementById("dev-root");
  if (!root) {
    return null;
  }

  const implementedModules =
    customImplementedSet || (await detectImplementedModules());
  const allRows = expandManifestStates();

  let activeFilter = "all";

  const doneCount = allRows.filter(
    (r) => r.module && implementedModules.has(r.module)
  ).length;

  const listHost = el("div", { className: "dev-groups", id: "dev-groups" });
  const filterBar = el("div", {
    className: "dev-filters",
    role: "toolbar",
    "aria-label": "Lọc theo gói công việc",
  });

  const filterOptions = [
    { key: "all", label: "Tất cả" },
    { key: "1", label: "Gói 1" },
    { key: "2", label: "Gói 2" },
    { key: "3", label: "Gói 3" },
    { key: "4", label: "Gói 4" },
    { key: "5", label: "Gói 5" },
    { key: "6", label: "Khu C" },
    { key: "7", label: "Khu D" },
  ];

  function renderGroups() {
    for (const btn of filterBar.querySelectorAll(".dev-filter-btn")) {
      btn.setAttribute(
        "aria-pressed",
        btn.getAttribute("data-filter") === activeFilter ? "true" : "false"
      );
    }

    const grouped = new Map();
    for (const row of allRows) {
      if (activeFilter !== "all" && String(row.goi) !== activeFilter) {
        continue;
      }
      if (!grouped.has(row.goi)) {
        grouped.set(row.goi, []);
      }
      grouped.get(row.goi).push(row);
    }

    const sections = [];
    for (const [goiNum, rows] of grouped.entries()) {
      const items = rows.map((row) => {
        // Gói 7 (web giảng viên) là app riêng trong web/instructor/, cùng id màn.
        const isInstructor = row.goi === 7;
        const isDone =
          isInstructor || Boolean(row.module && implementedModules.has(row.module));
        const routeHash = buildHash(row.id, { state: row.state });
        const href = isInstructor
          ? `../instructor/index.html${routeHash}`
          : `./index.html${routeHash}`;
        const chip = createStatusChip({
          status: isDone ? "ok" : "unscored",
          label: isDone ? "Đã làm" : "Chưa làm",
        });

        return el("li", { className: "dev-row" }, [
          el(
            "a",
            {
              className: "dev-row__link",
              href,
              dataset: {
                screenId: row.id,
                state: row.state,
                implemented: isDone ? "true" : "false",
              },
            },
            [
              el("span", { className: "dev-row__route" }, routeHash),
              el("span", { className: "dev-row__title" }, row.title),
              el(
                "span",
                { className: "dev-row__meta" },
                `Figma ${row.figma} · ${formatViewportLabel(row)}`
              ),
              el("span", { className: "dev-row__status" }, [chip]),
            ]
          ),
        ]);
      });

      sections.push(
        el(
          "section",
          {
            className: "dev-group",
            "aria-labelledby": `dev-goi-${goiNum}`,
          },
          [
            el(
              "h2",
              { className: "dev-group__title", id: `dev-goi-${goiNum}` },
              GOI_TITLES[goiNum] || `Gói ${goiNum}`
            ),
            el("ul", { className: "dev-list" }, items),
          ]
        )
      );
    }

    listHost.replaceChildren(...sections);
  }

  for (const opt of filterOptions) {
    const btn = el(
      "button",
      {
        type: "button",
        className: "dev-filter-btn",
        dataset: { filter: opt.key },
        "aria-pressed": opt.key === activeFilter ? "true" : "false",
        onClick: () => {
          activeFilter = opt.key;
          renderGroups();
        },
      },
      opt.label
    );
    filterBar.appendChild(btn);
  }

  const header = el("header", { className: "dev-header" }, [
    el("div", { className: "dev-header__titles" }, [
      createLogo({ showMark: true }),
      el("h1", { className: "dev-header__title" }, "Danh mục màn Đợt 1"),
      el("p", { className: "dev-header__summary" }, [
        "Tổng cộng ",
        tnum(allRows.length),
        " trạng thái màn hình Đ1 (đã làm: ",
        tnum(doneCount),
        ", chưa làm: ",
        tnum(allRows.length - doneCount),
        "). Bấm vào từng dòng để mở trong vỏ ứng dụng.",
      ]),
    ]),
    el("div", { className: "dev-header__links" }, [
      createButton({
        label: "Mở vỏ ứng dụng",
        kind: "primary",
        href: "./index.html",
        fullWidth: false,
      }),
      createButton({
        label: "Thư viện thành phần",
        kind: "secondary",
        href: "./gallery.html",
        fullWidth: false,
      }),
    ]),
  ]);

  renderGroups();
  root.replaceChildren(header, filterBar, listHost);
  root.setAttribute("data-dev-ready", "true");
  return root;
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  mountDevCatalog();
  // Trang danh mục cũng kiểm tra bản mới, để mở thẳng dev.html không bị kẹt bản cũ
  registerAppServiceWorker();
}
