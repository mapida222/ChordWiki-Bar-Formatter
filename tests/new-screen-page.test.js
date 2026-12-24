"use strict";

// 新表示（index.html）と旧表示（old.html）は別のHTML。片方にだけ部品が足りない、という崩れ方を防ぐ
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const page = read("index.html");
const old = read("old.html");

const ids = (html) => [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const inPage = ids(page);
const missing = ids(old).filter((id) => !inPage.includes(id));
assert.deepStrictEqual(missing, [], "every part the shared scripts look up must exist on the new page");
assert.strictEqual(new Set(inPage).size, inPage.length, "ids must be unique");

const csp = (html) => html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
assert.strictEqual(csp(page), csp(old), "both pages keep the same security policy");

assert(page.includes('data-cbf-view="new"') && !old.includes("data-cbf-view"));
for (const html of [page, old]) assert(html.indexOf('src="./route.js"') > 0 && html.indexOf('src="./route.js"') < html.indexOf("<link rel=\"stylesheet\""), "the page check runs before anything is drawn");
assert(page.includes('src="/js/entries/main.js"') && old.includes('src="/js/entries/main.js"'));
for (const n of ["01-structure", "02-toolbar", "03-frame", "04-settings", "05-panels", "06-theme-rows", "07-size"]) {
  assert(page.includes(`href="css/new/${n}.css"`), `${n} must be linked from the new page`);
  assert(!old.includes(`css/new/${n}.css`), "the old page must not load the new styles");
}
for (const text of ["① 貼り付け", "② 設定", "③ リズムを直す", "譜面の表示設定", "テキストから修正値を読み直す", "旧表示へ戻す"]) assert(page.includes(text), `${text} is written in the HTML itself`);

// 入力欄の操作ボタンは見出しの段に書いてあるので、入力欄の中を探さない
assert(!read("js/new/screen.js").includes("input.querySelector('.editor-heading"), "the input tools live in the heading row of the new page");

// LAYOUT-041：設定欄の透明な余白が「初期値に戻す」の上に重なり、クリックを横取りしていた
const settingsCss = read("css/new/04-settings.css");
assert(/\.s2-aligned :is\(#settings-panel,#settings-shell,#settings-body\)\{pointer-events:none\}/.test(settingsCss), "the empty part of the settings row must not swallow clicks on the reset button");
assert(/\.s2-aligned #settings-body \.setting-field\{pointer-events:auto\}/.test(settingsCss), "the setting fields themselves must stay clickable");

// SETTINGS-009：設定欄は「初期値に戻す」やサンプル、履歴の復元で作り直される。そのたびに短い項目名へそろえる
assert(/new w\.MutationObserver\(shortenSettingNames\)/.test(read("js/new/screen.js")), "the short setting names must survive a redraw of the settings");
// HELP-009：「?」の説明は、下の「プレビュー」「この行を更新」などの操作ボタン（重なり順40・60）より手前に出す
assert(/#settings-panel:has\(\.context-help-button\[aria-expanded="true"\]\)\{z-index:65!important\}/.test(settingsCss), "an open setting help must cover the buttons below it");

console.log("PASS: the new screen is its own page and keeps every shared part");
