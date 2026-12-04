import test from "node:test";
import assert from "node:assert/strict";
import { installDomShim } from "./dom-shim.js";
import { createSkillIllustrationStage } from "../js/screens/goi2/skill-illustrations.js";
import { A1_2_SKILL_CARDS } from "../js/fixtures/goi2.js";

// POL-01 (Owner 2026-12-02): tranh thổi ngạt giữ trong repo nhưng không hiện cho học viên.
for (const key of ["thoi-2-hoi", "5-hoi-thoi-dau"]) {
  test(`POL-01: ${key} chỉ hiện khung chú thích, không có hình`, () => {
    installDomShim();
    const { illustrationKind, captions } = A1_2_SKILL_CARDS[key];
    const node = createSkillIllustrationStage({ key, illustrationKind, captions });

    assert.equal(node.querySelector("img"), null);
    assert.equal(node.querySelector("svg"), null);
    assert.equal(node.textContent, captions.join(""));
  });
}
