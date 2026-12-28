import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateLevel1Skills } from "../app/js/screens/goi2/progress-logic.js";

test("Đường demo CPR trên hồ sơ mới mở Ép đúng nhịp sau ba lượt Đặt tay đạt liên tiếp", () => {
  for (const variant of ["duoi-nuoc", "nguoi-lon", "tre-em"]) {
    for (const streak of [0, 1, 2, 3]) {
      const skills = streak ? { "dat-tay": { streak } } : {};
      const { rows } = evaluateLevel1Skills("cpr", variant, skills);
      assert.equal(rows.find(row => row.id === "dat-tay").unlocked, true);
      assert.equal(rows.find(row => row.id === "ep-dung-nhip").unlocked, streak === 3);
    }
  }
});
