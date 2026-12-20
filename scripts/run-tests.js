"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const root = path.resolve(__dirname, "..");
const testsDirectory = path.join(root, "tests");
const tests = fs.readdirSync(testsDirectory)
  .filter((name) => /\.test\.(?:js|mjs)$/.test(name))
  .sort();

let failures = 0;
for (const test of tests) {
  const result = spawnSync(process.execPath, [path.join(testsDirectory, test)], {
    cwd: root,
    encoding: "utf8"
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.status !== 0) failures += 1;
}

for (const file of [
  "js/formatter/analytics.js", "js/formatter/app.js", "js/core/converter.js", "js/core/numeric-entry.js", "js/formatter/row-edit-test.js", "js/formatter/row-edit-a10.js", "js/formatter/layout-choice.js", "js/new/build.js", "js/new/frame-grips.js", "js/new/help.js", "js/new/index.js", "js/new/keyboard.js", "js/new/popup.js", "js/new/preview-rows.js", "js/new/row-state.js", "js/new/settings-columns.js", "js/new/styles.js", "js/new/ui-switch.js", "js/formatter/mobile-correction-focus.js",
  "js/core/parser/formatter-notation.js", "js/core/parser/chordwiki-adapter.js",
  "js/core/renderer/old-chordwiki-renderer.js", "js/preview/chordwiki-preview.js",
  "js/entries/main.js", "js/entries/preview-window.js", "js/entries/committed-preview.js"
]) {
  const result = spawnSync(process.execPath, ["--check", path.join(root, file)], {
    cwd: root,
    encoding: "utf8"
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.status !== 0) failures += 1;
}

if (failures) {
  console.error(`FAIL: ${failures}件のテストまたは構文検査が失敗しました。`);
  process.exit(1);
}

console.log(`PASS: ${tests.length}件のテストとJavaScript構文検査に成功しました。`);
