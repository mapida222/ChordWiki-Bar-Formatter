"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "row-edit-a10.css"), "utf8");
const script = fs.readFileSync(path.join(root, "js", "row-edit-a10.js"), "utf8");
const app = fs.readFileSync(path.join(root, "js", "app.js"), "utf8");
const entry = fs.readFileSync(path.join(root, "js", "entries", "main.js"), "utf8");

// Opt-in only: the normal app must look and behave as before.
assert(app.includes('get("rowEditA10") === "1"'), "A-10 must open only with ?rowEditA10=1");
assert(script.includes('get("rowEditA10") !== "1"'), "the A-10 view module must stay idle without the flag");
assert(html.includes('href="row-edit-a10.css?v='), "A-10 stylesheet must be linked");
assert(entry.includes('await import("../row-edit-a10.js")'), "A-10 module must load after the app");
assert(css.split("\n").filter((line) => /^[^\s/@}]/.test(line) && !line.startsWith("html.row-edit-a10") && !line.startsWith(".row-locks {")).length === 0,
  "every top-level A-10 rule must be scoped to html.row-edit-a10");
assert(css.includes("@media (min-width: 700px)"), "A-10 layout is the PC layout only");

// Tags: direct edit, source, needs check. No "same as automatic" tag.
assert(app.includes('{ direct: "直接編集", source: "原文", check: "要確認" }'));
assert(!app.includes("自動と同じ"));
const tagFunction = app.slice(app.indexOf("function rowEditA10Tag"), app.indexOf("function rowIsLocked"));
assert(tagFunction.indexOf('return "direct"') < tagFunction.indexOf('"check"'), "a direct edit must win over the count check");
assert(tagFunction.indexOf('return "source"') < tagFunction.indexOf('"check"'), "a source row must win over the count check");
assert(app.includes("rowCheckIndices = new Set((result.correctionErrors || []).map(({ line }) => line - 1))"), "needs-check comes from the count mismatch only");

// Lock: completion keeps the row against automatic rewrites and editing unlocks it.
assert(app.includes("applyRowLocks(CBFConverter.restoreSourceAdoptedLines("), "locked result lines must survive re-rendering");
assert(app.includes("if (refreshCorrections || sourceChanged.size) restoreLockedCorrections();"), "locked row values must survive regenerated corrections");
assert((app.match(/unlockRow\((index|lineIndex)\)/g) || []).length >= 6, "every edit path must unlock its row without asking");
assert(!/confirm\(/.test(app.slice(app.indexOf("function unlockRow"), app.indexOf("function applyRowLocks"))), "unlocking must not ask for confirmation");
assert(app.includes("const lockable = correctionSlotCounts[index] > 0;"), "empty and comment rows have no lock");

// View: gutter lock, filter, progress, shared heading.
assert(script.includes('className = "row-locks"'));
assert(script.includes("aria-pressed"));
for (const label of ["全部", "未完成", "要確認"]) assert(script.includes(`"${label}"`), `filter ${label} is missing`);
for (const label of ["完成（鍵）", "要確認（数が合わない）", "未完成", "全体"]) assert(script.includes(label), `progress ${label} is missing`);
assert(script.includes("return category(row) === filter;"), "filter groups match the progress counts");
assert(app.includes('class="a10-tag"'), "tags wrap their text so the colour fits the word");
assert(script.includes("行修正・変換後"));
assert(script.includes("変換後から復元"));
assert(css.includes(".row-lock[aria-pressed=\"true\"]"));
assert(css.includes('[data-a10-tag="check"]'), "only needs-check gets its own colour");
assert(css.includes("overflow-x: scroll"), "both editors keep matching scroll ranges");

console.log("PASS: ROW-042 A-10 one-table row editing prototype");
