import test from "node:test";
import assert from "node:assert/strict";
import { buildB7NavigationTargets } from "../js/screens/goi5/helpers.js";

test("B7 retry preserves the complete attempt context for every outcome", () => {
  for (const outcome of ["pass", "fail", "interrupted"]) {
    const { retryParams } = buildB7NavigationTargets({
      id: `old-${outcome}`,
      module: "cpr",
      variant: "duoi-nuoc",
      level: 3,
      skillId: "ep-tim",
      scenario: "tre-em",
      outcome,
    });
    assert.deepEqual(retryParams, {
      state: "cpr",
      module: "cpr",
      level: 3,
      variant: "duoi-nuoc",
      skill: "ep-tim",
      scenario: "tre-em",
    });
    assert.equal("id" in retryParams, false);
  }
});
