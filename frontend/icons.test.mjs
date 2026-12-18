import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

test("UI source uses vector icons instead of emoji or symbol glyphs", () => {
  const files = ["index.html"];
  for (const root of ["src", "public"]) {
    for (const path of readdirSync(root, { recursive: true })) {
      if (/\.(?:jsx?|tsx?|css|html|json)$/.test(path)) files.push(join(root, path));
    }
  }
  const violations = [];
  const forbidden = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u2190-\u21ff\u2600-\u27bf]|\u20e3|\ufe0f|&(?:rarr|larr|check|star|times);/u;
  for (const file of files) {
    readFileSync(file, "utf8").split("\n").forEach((line, i) => {
      if (forbidden.test(line)) violations.push(file + ":" + (i + 1));
    });
  }
  assert.deepEqual(violations, []);
});
