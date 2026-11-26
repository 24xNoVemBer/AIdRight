import { el } from "./dom.js";
import { createIcon } from "./icons.js";

const DEFAULT_TABS = [
  { id: "tap", label: "Tập", href: "#tap", icon: "tab-tap" },
  { id: "tiendo", label: "Tiến độ", href: "#tien-do", icon: "tab-tiendo" },
  { id: "canhan", label: "Cá nhân", href: "#ca-nhan", icon: "tab-canhan" },
];

/**
 * TabBar (Figma: 74:171 — 3 tab dưới cao 64px: Tập · Tiến độ · Cá nhân)
 * Variants: active = tap | tiendo | canhan
 */
export function createTabBar(props = {}) {
  const {
    active = "tap",
    tabs = DEFAULT_TABS,
    navLabel = "Điều hướng chính",
    onSelect = null,
  } = props;

  const items = tabs.map((tab) => {
    const isActive = tab.id === active;
    const classes = isActive
      ? "tab-bar__item tab-bar__item--active"
      : "tab-bar__item";

    const children = [
      createIcon(tab.icon || `tab-${tab.id}`, { size: 22, active: isActive }),
      el("span", {}, tab.label),
    ];

    if (tab.href && !onSelect) {
      return el(
        "a",
        {
          className: classes,
          href: tab.href,
          "aria-current": isActive ? "page" : null,
          dataset: { tab: tab.id },
        },
        children
      );
    }

    return el(
      "button",
      {
        type: "button",
        className: classes,
        "aria-current": isActive ? "page" : null,
        dataset: { tab: tab.id },
        onClick: onSelect ? () => onSelect(tab.id) : null,
      },
      children
    );
  });

  return el(
    "nav",
    {
      className: "tab-bar",
      "aria-label": navLabel,
      dataset: { active },
    },
    items
  );
}
