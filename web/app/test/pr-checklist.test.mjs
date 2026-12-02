import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { renderPracticeChecklist } from "../js/components/practice-checklist.js";

const items = [
  { id: "shoulders", label: "Chưa thấy hai vai", status: "pending" },
  { id: "prop", label: "Gối nằm trong khung", status: "ok" },
  { id: "light", label: "Chưa đọc được", status: "unknown" },
];

test("practice checklist renders the same status glyphs in passive and interactive rows", () => {
  const doc = installDomShim();
  const passive = doc.createElement("ul");
  const interactive = doc.createElement("ul");
  const selected = [];
  renderPracticeChecklist(passive, items);
  renderPracticeChecklist(interactive, items, (id) => selected.push(id));

  for (const list of [passive, interactive]) {
    const rows = list.querySelectorAll(".practice__check");
    assert.deepEqual(rows.map((row) => row.getAttribute("data-status")), ["pending", "ok", "unknown"]);
    const icons = list.querySelectorAll(".practice__check-icon");
    assert.deepEqual(icons.map((icon) => icon.textContent), ["", "✓", ""]);
    assert.ok(icons[2].querySelector("svg"));
    assert.ok(icons.every((icon) => icon.getAttribute("aria-hidden") === "true"));
  }

  assert.equal(passive.querySelectorAll("button").length, 0);
  const buttons = interactive.querySelectorAll("button");
  assert.deepEqual(buttons.map((button) => button.getAttribute("aria-pressed")), ["false", "true", "false"]);
  buttons[0].click();
  assert.deepEqual(selected, ["shoulders"]);
});
