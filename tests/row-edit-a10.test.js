"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "css", "row-edit-a10.css"), "utf8");
const script = fs.readFileSync(path.join(root, "js", "formatter", "row-edit-a10.js"), "utf8");
const app = fs.readFileSync(path.join(root, "js", "formatter", "app.js"), "utf8");
const entry = fs.readFileSync(path.join(root, "js", "entries", "main.js"), "utf8");

// Opt-in only: the normal app must look and behave as before.
assert(app.includes('get("rowEditA10") === "1"'), "A-10 must open only with ?rowEditA10=1");
assert(script.includes('get("rowEditA10") !== "1"'), "the A-10 view module must stay idle without the flag");
assert(html.includes('href="css/row-edit-a10.css?v='), "A-10 stylesheet must be linked");
assert(entry.includes('await import("../formatter/row-edit-a10.js")'), "A-10 module must load after the app");
assert(css.split("\n").filter((line) => /^[^\s/@}]/.test(line) && !line.startsWith("html.row-edit-a10")).length === 0,
  "every top-level A-10 rule must be scoped to html.row-edit-a10");
assert(css.includes("@media (min-width: 700px)"), "A-10 layout is the PC layout only");

// Tags: direct edit, source, needs check. No "same as automatic" tag.
assert(app.includes('{ direct: "直接編集", source: "原文", check: "要確認" }'));
assert(!app.includes("自動と同じ"));
const tagFunction = app.slice(app.indexOf("function rowEditA10Tag"), app.indexOf("function rowEditA10Rows"));
assert(tagFunction.indexOf('return "direct"') < tagFunction.indexOf('"check"'), "a direct edit must win over the count check");
assert(tagFunction.indexOf('return "source"') < tagFunction.indexOf('"check"'), "a source row must win over the count check");
assert(app.includes("rowCheckIndices = new Set((result.correctionErrors || []).map(({ line }) => line - 1))"), "needs-check comes from the count mismatch only");

// Switch: 自動 is the default; each row switches between 自動 and 原文.
assert(!/rowLocks|unlockRow|toggleRowLock/.test(app), "locks were dropped (2026-12-15: 自動 leads)");
assert(app.includes('data-a10-switch="${target}"'), "every row with values has a switch");
assert(app.includes('const switchLabel = target === "source" ? "原文" : "自動";'), "switch labels are the short words 原文 and 自動");
assert(!/自分で打つ|原文に戻す|自動に戻す/.test(app + script), "no long switch words on screen");
const switchFunction = app.slice(app.indexOf("function switchRowEditA10"), app.indexOf("globalThis.CBFRowEditA10State"));
assert(switchFunction.includes('setRowAdoptionMode(index, "source")') && switchFunction.includes('setRowAdoptionMode(index, "auto")'));
assert(switchFunction.includes("focusEditorLine(elements.output, index)"), "原文 puts the cursor on that result line");
assert(switchFunction.includes("correctionUndoStack.push({ rowEditA10: true"), "a switch is one undo step");
assert(app.includes("if (last?.rowEditA10)") && app.includes("if (next?.rowEditA10)"), "↶ ↷ undo and redo a switch");
assert(!/confirm\(/.test(switchFunction), "switching does not ask for confirmation");

// View: filter with counts and the shared heading. No progress bar.
assert(script.includes("aria-pressed"));
for (const label of ["全部", "原文・直接編集", "要確認"]) assert(script.includes(`"${label}"`), `filter ${label} is missing`);
assert(!/a10-progress|完成（鍵）|未完成/.test(script + css), "no progress bar or lock counts");
assert(script.includes('return filter === "all" || category(row) === filter;'), "the count on a filter is the rows it leaves bright");
assert(app.includes('class="a10-tag"'), "tags wrap their text so the colour fits the word");
assert(script.includes("行修正・変換後"));
assert(!script.includes("読み直す") && script.includes("rebuildButton.textContent = originalRebuildText") && script.includes("originalRefreshText"), "the menu uses the existing button texts and narrow screens keep them");
assert(css.includes(".a10-update-items > .context-help { display: none; }"), "the open menu shows a note under each action instead of a separate ? help");
assert(css.includes('[data-a10-tag="check"]'), "only needs-check gets its own colour");
assert(css.includes(".a10-switch {") && css.includes("border: 1px solid"), "the switch is outlined, unlike the filled state tags");
assert(css.includes("overflow-x: scroll"), "both editors keep matching scroll ranges");

// Width (2026-12-16): 03 is narrow and 04 text starts right after it; 04 heading stays in the right column.
assert(css.includes("--a10-correction-width:") && css.includes("width: var(--a10-correction-width)"), "03 keeps a narrow fixed width");
assert(css.includes("html.row-edit-a10 .output-card > .editor-shell { grid-column: 1; width: auto; margin-left: var(--a10-correction-width); }"), "04 text starts right after 03");
// Page layout (2026-12-19, 案3): 01, 03 and 05 in the wide left column; 02 and the guides on the right,
// their first frame starting at the 03 table frame; corners on the divider narrow the side column.
assert(css.includes("grid-template-columns: minmax(0, 1fr) var(--left-column-width);") && css.includes("html.row-edit-a10 .settings-panel { left: auto; right: 0; }"), "the side column is on the right");
assert(css.includes("html.row-edit-a10 .left-lower-stack { grid-column: 2; grid-row: 2 / 4; margin-top: var(--a10-side-offset, 0px); }") && script.includes("function alignSideStack()"), "the side frames start where the 03 table frame starts");
assert(css.includes("transform: translateY(var(--a10-input-shift, 0px))") && script.includes('"--a10-input-shift"'), "01 starts at the same height as 02");
assert(script.includes('corner.dataset.column = "inverse"') && app.includes("const columnModeOf = () => handle.dataset.column"), "corners on the divider resize in the drag direction");
assert(script.includes('outputTitle.innerHTML = "03. 行修正・変換後 <span>/ ROW EDIT</span>"'), "the joined frame is numbered 03 like the other frames");
assert(css.includes("html.row-edit-a10 .output-card > .output-settings-mobile { container-type: inline-size; }"), "04 settings wrap by the right column width, not the whole card");
assert(app.includes("function leftColumnWidth()") && !app.includes("elements.correctionCard.getBoundingClientRect().width"), "the page column width is read from 02, not from the narrow 03");

// 2026-12-18: quieter screen. The switch shows only on the current row or on
// hover, empty filter kinds hide, and the 04 settings start closed.
assert(/\.a10-switch \{ display: none;/.test(css) && css.includes(".correction-mode-row.a10-current .a10-switch"), "the switch shows only on the current row or on hover");
assert(app.includes('a10-current'), "app marks the current row for the switch");
assert(script.includes("filterGroup.hidden = !counts.own && !counts.check"), "the filter hides while every row follows 自動");
assert(!script.includes("a10-filter-label") && !script.includes("03＋04"), "no extra labels in the shared heading");
assert(!script.includes("settingsToggle?.click()") && css.includes("html.row-edit-a10 #output-settings-toggle,") && css.includes("html.row-edit-a10 .output-card > .output-settings-mobile { display: none; }"), "on PC the 04 settings toggle hides because the settings live in その他▼");
// Tags (2026-12-19): at the right edge of 03, all one width, switch to their left.
assert(css.includes("justify-content: flex-end") && css.includes(".a10-tag { order: 1; box-sizing: border-box; display: inline-block; width: 4.6em;"), "tags sit at the right edge with one width");
// 2026-12-19: the switch takes the tag's place, headings get a filled band, and the rebuild actions share one 更新▼ menu.
assert(css.includes("--correction-mode-width: calc(var(--editor-font-size) * 2.45 + 6px);") && css.includes(".correction-mode-row.a10-current .a10-tag"), "the switch takes the tag's place on the current row");
assert(css.includes(".correction-card .editor-highlight { padding-left: 8px; padding-right: calc(var(--correction-mode-width) + 4px); }") && script.includes("measure.getBoundingClientRect().width"), "the value column is measured in the textarea font and keeps only the tag column on the right");
assert(css.includes("html.row-edit-a10 .output-column-headings { color: var(--text); background: color-mix("), "the column headings have a filled band");
assert(script.includes('updateMenu.className = "a10-update-menu"') && script.includes("その他▼") && script.includes("updateMenu.remove()"), "その他▼ exists on PC and goes away on narrow screens");
// 2026-12-19 (方針3): 「↻ この行を更新」 stays in the heading; 復元 and the 04 display settings go into その他▼.
assert(script.includes("if (refreshButton) historyActions.append(refreshButton);") && script.includes("updateItems.insertBefore(node, settingsSection)"), "この行を更新 stays outside, 復元 goes inside その他▼");
assert(script.includes('<div class="a10-menu-section">表示設定</div>') && script.includes("[settingsRow, editGuidance].filter(Boolean).forEach((node) => updateItems.append(node))"), "the display settings and the edit hint move into その他▼");
assert(script.includes("const menuHome = [refreshButton, rebuildButton, historyHelp, settingsRow, removalControls, editGuidance]") && script.includes("hyphenMenu.remove()"), "every moved node goes back on narrow screens");
// 2026-12-19: the sample's plain list. その他▼ sits right of the counts; the hyphen line shows its choice and opens the full controls.
assert(script.includes("outputTools.insertBefore(updateMenu, copyButton") && script.includes('<summary>歌詞行のハイフン：<span class="a10-hyphen-value"></span></summary>') && script.includes("function showHyphenChoice()"), "その他▼ after the counts and a one-line hyphen setting that opens");
assert(css.includes(".a10-hyphen-panel .removal-controls { display: contents; }") && css.includes(".a10-hyphen-panel .removal-label-with-help > label { display: none; }"), "the opened hyphen controls drop the repeated label but keep ?");
// 2026-12-19: hyphen choices read 拍子合わせ (指定数だけ省略 + 初期設定値を使う) and カスタム (typed count); only カスタム shows the count box.
assert(script.includes('<option value="meter">拍子合わせ（おすすめ）</option><option value="custom">カスタム</option>') && script.includes('hyphenMode?.value === "target" ? (hyphenLinked?.checked ? "meter" : "custom")'), "拍子合わせ and カスタム map onto the app's own mode and checkbox");
assert(css.includes('.a10-hyphen-menu:not([data-choice="custom"]) .removal-controls > input[type="text"] { display: none; }') && script.includes("今の拍子では"), "the count box shows for カスタム only and 拍子合わせ explains what it removes");
assert(script.includes("hyphenHelp.innerHTML = a10HyphenHelp") && script.includes("hyphenHelp.innerHTML = originalHyphenHelp") && script.includes("「拍子合わせ」：") && script.includes("「カスタム」："), "the 「?」 help speaks of 拍子合わせ and カスタム on PC and keeps the app's text on narrow screens");
assert(css.includes("html.row-edit-a10 .a10-hyphen-panel .context-help-popover { right: 0; left: auto;"), "the hyphen help opens to the left inside the screen");
assert(script.includes('undoButton.textContent = "↶"') && script.includes("originalUndoText"), "undo and redo become icon buttons on PC only");
// Width (2026-12-19): 03 fits the longest value plus the tag column, capped at 45% of the page.
assert(script.includes("function fitCorrectionWidth()") && script.includes('workspace.style.setProperty("--a10-correction-width"'), "03 width follows the longest value");
assert(script.includes("correctionText.placeholder") && script.includes("workspace.clientWidth * 0.45"), "an empty 03 fits the placeholder and a long value cannot take over the page");

console.log("PASS: ROW-042 A-10 one-table row editing prototype");
