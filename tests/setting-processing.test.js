"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const app = fs.readFileSync(path.join(__dirname, "..", "js", "formatter", "app.js"), "utf8");

// 変換設定は変換を行うが、hyphenSpacingは補正値を全再生成する必要がない。
assert(app.includes('"setting-hyphenSpacing", "setting-shortFractionPrepose"'));
assert(app.includes("schedulePrioritySettingConversion();"));

// 選択フォント単体で日本語・記号の代替字形を失わない共通フォールバックを維持する。
[
  'stack: \'sans-serif, "Yu Gothic UI", Meiryo, "MS Gothic"\'',
  'stack: \'"MS Gothic", "Yu Gothic UI", Meiryo, sans-serif\'',
  'stack: \'Consolas, "MS Gothic", "Yu Gothic UI", Meiryo, monospace\''
].forEach((stack) => assert(app.includes(stack), `フォントフォールバックが不足しています: ${stack}`));

// 太字コードは、文字幅を変えずにコードだけを太く見せる。
const css = fs.readFileSync(path.join(__dirname, "..", "css", "style.css"), "utf8");
assert(css.includes(".bold-chords .editor-text-layer .editor-highlight { visibility: visible; }"));
assert(css.includes(".bold-chords .editor-text-layer textarea { color: transparent; caret-color: var(--text); background: transparent; }"));
assert(css.includes(".bold-chords .editor-highlight .syntax-chord { font-weight: 400; text-shadow: 0 0 .35px currentColor; -webkit-text-stroke: 0; }"));
assert(css.includes(".editor-text-layer .editor-highlight { visibility: hidden; }"));
assert(css.includes(".colorized-editors .editor-text-layer .editor-highlight,") && css.includes(".editor-text-layer.diff-visible .editor-highlight,"));
assert(css.includes("html:not(.colorized-editors) .editor-highlight .syntax-key"), "色付けOFFでは{key:}も通常文字色へ戻す");
assert(css.includes("--syntax-key: #d7193f"), "{key:}は赤系の構文色を使う");
assert(app.includes('else if (/^\\{\\s*key\\s*:/i.test(token)) className = "syntax-key";'), "{key:}を専用の構文色へ分類する");

// 表示設定は変換イベントへ接続せず、必要な表示・保存処理だけを行う。
[
  'elements.theme.addEventListener("change", () => { applyTheme(elements.theme.value); publishScoreWindow(); markActivity(); });',
  'elements.fontSelect.addEventListener("change", () => { applyEditorFont(elements.fontSelect.value); updateFontCycleButtons(); publishScoreWindow(); markActivity(); });',
  'elements.plainEditBars.addEventListener("change", () => { persistFeatureSettings(); updateRenderedOutputs(); markActivity(); });',
  'elements.finalBarsThrough.addEventListener("change", () => { persistFeatureSettings(); renderFinalPreview(); markActivity(); });',
  'elements.previewTranspose.addEventListener("change", () => { syncPreviewControlMirrors(); updatePreviewTransposeButtons(); refreshGlobalKeySettings(); });',
  'elements.previewSpelling.addEventListener("change", () => { syncPreviewControlMirrors(); refreshGlobalKeySettings(); });'
].forEach((handler) => assert(app.includes(handler), `表示設定の処理経路が変わっています: ${handler}`));

// 手動出力がある場合も、設定変更でoverride層を消さない既存経路を維持する。
assert(app.includes("if (outputManuallyEdited && !force)"));
assert(app.includes("const layeredOutput = CBFOutputOverrides.apply(nextOutput, sourceLineIds, outputOverrides);"));

console.log("PASS: settings are separated into conversion, display, and persistence paths");
