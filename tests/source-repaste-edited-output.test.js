
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const app = fs.readFileSync(path.join(__dirname, "../js/formatter/app.js"), "utf8");
const listener = app.match(/elements\.input\.addEventListener\("input", \(\) => \{([\s\S]+?)\n    if \(currentLines\.length/);
assert.ok(listener, "locate the source input paste boundary");

function check({ before, pasted, output, edited = true, whole = true, differentSong = false, copyText = output }) {
  const resets = [];
  const elements = { input: { value: pasted }, output: { value: output } };
  const run = new Function("elements", "localStorage", "updateCount", "updateLineNumbers",
    "lastConvertedInputLines", "pendingWholeSourcePaste", "outputManuallyEdited",
    "pastedTextReplacesSong", "resetEditsForPastedSong", "markActivity", "scoreTextForCopy",
    `const INPUT_STORAGE_KEY = "input"; ${listener[1]}`);
  run(elements, {setItem() {}}, () => {}, () => {}, before.split("\n"), whole,
    edited, () => differentSong, lines => resets.push(lines), () => {}, () => copyText);
  return resets;
}

const before = "[C]aaa\n\n[|][G]bbb[|]\n\n[|][F]ccc[|]";
const output = "[|][C]aaa[|]\n\n[|][F]ccc[|]";
const fixture = { before, pasted: output, output };

assert.deepEqual(check(fixture), [output.split("\n")], "full paste of manually edited output adopts its blank rows exactly once");
const transposed = output.replace("[C]", "[D]").replace("[F]", "[G]");
assert.deepEqual(check({...fixture, pasted: transposed, copyText: transposed}), [transposed.split("\n")], "the score copy button may include the active preview transposition");
assert.deepEqual(check({...fixture, whole: false}), [], "typing or partial paste must not reset hand edits");
assert.deepEqual(check({...fixture, edited: false}), [], "unedited output does not discard corrections");
assert.deepEqual(check({...fixture, pasted: output + "\n"}), [], "unrelated same-song paste keeps normal row reconciliation");
assert.deepEqual(check({...fixture, output: before, pasted: before}), [], "pasting the existing source leaves hand edits intact");
assert.deepEqual(check({...fixture, pasted: "[D]different", differentSong: true}), [["[D]different"]], "new songs still reset old edits");
console.log("PASS: complete paste of edited output adopts the pasted lines without applying previous direct edits twice");
