"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
const app = fs.readFileSync(path.join(root, "js", "app.js"), "utf8");
const entry = fs.readFileSync(path.join(root, "js", "entries", "main.js"), "utf8");

assert(html.includes('<span>小節線[|]にカッコをつけない</span>'));
assert.strictEqual((html.match(/id="added-background"/g) || []).length, 1);
assert(html.includes('<label class="output-diff-setting"><input id="added-background" type="checkbox" checked> <span>差分背景</span></label>'));
const resultSettingOrder = [
  html.indexOf('<label class="output-diff-setting">'),
  html.indexOf('<label class="output-bar-setting">'),
  html.indexOf('<span class="diff-legend"')
];
assert(resultSettingOrder.every((position, index) => position >= 0 && (index === 0 || position > resultSettingOrder[index - 1])), "04. 変換後設定 must order diff, bar bracket, then auto-added legend");
assert(!html.includes("自動追加の背景に色付ける"));
const diffBackgroundHandler = app.match(/elements\.addedBackground\.addEventListener\("change", \(\) => \{([\s\S]*?)\n  \}\);/);
assert(diffBackgroundHandler);
assert(diffBackgroundHandler[1].includes("updateEditorHighlight(elements.output)"));
assert(!/scheduleConversion|positionSettingsPanel|syncResultRowAlignment/.test(diffBackgroundHandler[1]));
assert(html.includes('<button id="correction-refresh-line" type="button"'));
assert(html.includes("↻ この行を更新"));
assert(html.includes('<button id="correction-rebuild-all" class="correction-rebuild-button" type="button"'));
assert(html.includes("↻ 変換後から行修正を復元"));
assert(html.includes("「?」は自動変換できなかった位置です。手動で変換・調整をしてください。"));
assert(html.includes('aria-label="この行を更新と行修正を復元の説明"'));
assert(html.includes("<b>変換後から行修正を復元</b>：変換後の全行から行修正値を推論し直します。"));
assert(html.includes('id="correction-position" class="correction-position" aria-live="polite" hidden'));
assert.strictEqual((html.match(/class="correction-action-divider"/g) || []).length, 0, "the restored support frame must use button spacing instead of pipe separators");
assert(!html.includes('id="correction-support-toggle"'), "row-edit support must stay visible without a redundant collapse button");
assert(css.includes(".correction-position[hidden] { display: none !important; }"));
assert.deepStrictEqual([...html.matchAll(/data-correction-symbol="([^"]+)"/g)].map(match => match[1]), ["*", "^", "@", "s", "|", "x", "/", ..."abcdefghi"], "native numeric entry must retain access to every supplementary symbol and long duration");
assert(css.includes(".correction-rebuild-button {"));
assert(!css.includes(".correction-refresh-help { position: absolute;"));
assert(app.includes('correctionRefreshLine: $("#correction-refresh-line")'));
assert(app.includes('correctionRebuildAll: $("#correction-rebuild-all")'));
assert(app.includes("function rebuildCorrectionsFromOutput()"));
assert(app.includes('elements.correctionRefreshLine.addEventListener("click"'));
assert(app.includes("keepOutputAndRefreshCorrection(lineIndex)"));
assert(css.includes(".correction-context-bar { position: relative; margin-bottom: 4px;"));
assert(css.includes(".correction-history-actions { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr));"));
assert(css.includes(".correction-history-actions .correction-rebuild-button { grid-column: 1 / 3; }"));
assert(css.includes("border: 1px solid var(--line); border-radius: 4px;"), "row-edit actions must remain bordered buttons");
assert(html.includes('aria-label="この行を更新と行修正を復元の説明"'));
assert(html.includes('<strong class="context-help-title">03. 行修正の操作</strong>'));
assert(html.includes('<b>この行を更新</b>') && html.includes('<b>変換後から行修正を復元</b>'));
assert(css.includes(".correction-card { z-index: 10; grid-column: 1; grid-row: 2; transform: translateY(var(--correction-controls-offset, 0px)); }"), "row-edit help must be above the result column");
assert(css.includes(".correction-history-actions > .context-help { display: grid; place-items: center; align-self: center; justify-self: center; }"));
assert(css.includes(".correction-history-actions .context-help-button { flex: 0 0 18px; width: 18px; height: 18px; min-height: 18px; padding: 0; border-radius: 50%; place-items: center; }"), "row-edit help must remain a centered circular question button");
assert(css.includes(".app-header { flex-direction: column; align-items: stretch; gap: 10px; padding-block: 14px 12px; }"), "narrow headers must stack the logo block above the action groups");
assert(css.includes(".header-realtime-row { display: flex; flex-wrap: wrap; justify-content: flex-end; }") && css.includes(".header-realtime-row .header-notice { flex: 0 1 auto; width: max-content; max-width: min(100%, 280px); min-width: 0; }"), "narrow headers must keep update history compact and right-aligned beside the realtime editor");
assert(css.includes(".app-header .header-secondary-actions { flex-wrap: wrap; justify-content: flex-start; }"), "narrow headers must wrap history and utility actions below the realtime row");
assert(css.includes("@media (max-width: 520px)") && css.includes(".app-header, main { width: calc(100% - 18px);"), "phone layout must keep usable side margins without shrinking the whole app into a tiny column");
assert(css.includes(".app-logo { width: min(420px, 48vw);"), "the logo must retain a readable phone-sized width");
assert(css.includes(".app-header .eyebrow { font-size: .84rem; line-height: 1.35;"), "the narrowest header must keep its subtitle readable");
assert(css.includes(".editor-heading { align-items: flex-start;"), "narrow editor headings must align wrapped controls from the top");
assert(css.includes(".editor-tools { flex-wrap: wrap;"), "narrow editor actions must wrap instead of compressing their labels");
// #122: phone editors follow the editor font size setting (no fixed 14px), and phones start smaller.
assert(!css.includes(".editor-shell textarea, .editor-shell .editor-highlight { font-size: 14px;"), "phone editors must follow the editor font size setting");
assert(css.includes("html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }"), "iOS must not inflate the text on its own");
assert(app.includes('window.matchMedia("(max-width: 699px)").matches') && app.includes("const PHONE_DEFAULT_EDITOR_FONT_SIZE = 12;") && app.includes("const DEFAULT_EDITOR_FONT_SIZE = 14;"), "phones must start from a smaller editor font size");
assert(app.includes('const FONT_SIZE_STORAGE_KEY = "chordWikiBarFormatter.editorFontSize.v2";'), "only a size the user chose is stored");
assert(app.includes("return legacy !== null && Number(legacy) !== DEFAULT_EDITOR_FONT_SIZE ? legacy : null;"), "the auto-saved legacy 14 must not pin phones to the PC default");
assert(app.includes("applyEditorFontSize(initialEditorFontSize ?? defaultEditorFontSize(), { persist: initialEditorFontSize !== null });"), "opening the page must not save the device default");
assert(app.includes("applyEditorFontSize(defaultEditorFontSize(), { persist: false });"), "resetting the layout must return to the device default");
assert(html.includes('class="column-resize-edge guide-column-resize-edge"'));
assert(!html.includes('data-panel="guide"'));
assert(css.includes(".correction-input-guide { position: relative; min-width: 0; min-height: 72px; height: auto;"));
assert(css.includes("overflow: visible;"));
assert(css.includes(".guide-column-resize-edge { top: 0; bottom: 0; }"));
assert(!app.includes("guideHeight:"));
assert(!app.includes("layout.guideHeight"));
assert(!html.includes('id="correction-append"'));
assert(!html.includes("＋ 末尾に追加"));
assert(!html.includes("編集時の小節線[|]にカッコをつけない"));
assert(html.includes('id="add-input-brackets" class="sample-header-button bracket-header-button"'));
assert(html.includes('<span>コードに[]を追加</span></button>'));
assert(css.includes(".bracket-header-button { justify-content: center; padding-inline: 7px; white-space: nowrap; }"));
// #122: the sample and paste buttons stay distinguishable on phones (different icons, short labels).
assert(html.includes('id="insert-input-sample"') && html.includes('<span class="sample-icon" aria-hidden="true"></span>'));
assert(html.includes('<span class="sample-label-prefix">入力</span>サンプル'));
assert(html.includes('id="paste-input" class="icon-button paste-input-button"') && html.includes('<span class="paste-input-label" aria-hidden="true">貼り付け</span>'));
assert(!css.includes(".sample-header-button:not(.bracket-header-button) > span:last-child { display: none; }"), "phones must keep the sample label");
assert(css.includes("  .sample-label-prefix { display: none; }") && css.includes("  .paste-input-label { display: inline;"), "phones must show short labels for both buttons");
assert(app.includes("初期設定も4/4の推奨値に戻ります"), "the sample confirmation must say that settings are reset");
// #122: the history score preview keeps chords off the lyrics and avoids a nested vertical scroll on phones.
assert(css.includes(".history-score-preview .cw-chord, .history-score-preview .cw-boundary-upper { top: -1.35em; }"));
assert(css.includes(".history-score-preview.bars-through .cw-bar-token::after { bottom: -1.35em; }"));
assert(css.includes(".history-score-preview, .history-text-preview { height: auto; min-height: 200px; overflow-x: auto; overflow-y: visible;"));
assert(html.includes('id="hyphen-removal-linked" type="checkbox" checked'));
assert(html.includes("初期設定値を使う"));
assert(!html.includes("コード直後のハイフン数と連動"));
assert(app.includes('elements.removalLinked.addEventListener("change"'));
assert(app.includes("elements.removalLinked.checked = false"));
assert(app.includes("function defaultRemovalTargets(values = {})"));
assert(app.includes('if (profile === "sixEight") return "3,6";'));
assert(app.includes('if (profile === "fourFour") return "4,8";'));
assert(app.includes("elements.removalTargets.value = defaultRemovalTargets(values)"));
assert(html.includes('id="lyric-hyphen-mode"'));
assert(html.indexOf('id="removal-summary"') > html.indexOf('id="output-shell"'));
assert(css.includes("#removal-summary { z-index: 1; grid-column: 2; grid-row: 1;"));
assert(!css.includes("#removal-summary { grid-column: 1 / -1;"));
const showOption = html.indexOf('<option value="show">省略しない</option>');
const targetOption = html.indexOf('<option value="target" selected>指定数だけ省略（カスタム・おすすめ）</option>');
const minimizeOption = html.indexOf('<option value="minimize">できるだけ省略</option>');
const allOption = html.indexOf('<option value="all">すべて省略</option>');
assert(showOption >= 0 && showOption < targetOption && targetOption < minimizeOption && minimizeOption < allOption);
assert.strictEqual((html.match(/class="context-help-button"/g) || []).length, 6);
assert.strictEqual((html.match(/class="context-help-title"/g) || []).length, 6);
[
  "02. 初期設定",
  "03. 行修正",
  "03. 行修正の操作",
  "04. 変換後：歌詞行のハイフン",
  "05. 譜面プレビュー",
  "使用履歴の使い方"
].forEach((title) => assert(html.includes(`class="context-help-title">${title}</strong>`), `${title} help title`));
assert(css.includes(".context-help-title { display: block;"));
assert(html.includes("表示方法を選びます。<br>「省略しない」：すべてのハイフンを表示します。"));
assert(html.includes("複数指定はカンマ区切りで入力します（例：4,8）。"));
assert(html.includes("「できるだけ省略」：コードチェンジの位置が必要な箇所を残して省略します。"));
assert(html.includes("小節位置を調整します。<br>入力例と記号の意味"));
assert(html.includes("譜面に近い形で確認します。<br>移調、音名表記"));
[
  'id="preview-spelling-main"',
  'id="preview-spelling"'
].forEach((id) => {
  const selectStart = html.indexOf(id);
  const sharp = html.indexOf('<option value="sharp">#表記</option>', selectStart);
  const preserve = html.indexOf('<option value="preserve">元表記</option>', selectStart);
  const flat = html.indexOf('<option value="flat">♭表記</option>', selectStart);
  assert(selectStart >= 0 && sharp > selectStart && sharp < preserve && preserve < flat, `${id} must use #表記, 元表記, ♭表記 order`);
});
assert(html.includes("初期設定値を使う"));
assert(app.includes("LYRIC_HYPHEN_MODE_STORAGE_KEY"));
assert(app.includes('elements.lyricHyphenMode.addEventListener("change"'));
assert(app.includes('elements.finalPreview.classList.remove("omit-long-rhythm");'), "譜面プレビューは最終出力の省略結果をそのまま表示する");
assert(app.includes("updateLyricHyphenControls"));
assert(!html.includes('id="hide-lyric-hyphens"'));
assert(css.includes("gap: 0 10px; align-items: start;"));
assert(css.includes(".input-card { grid-column: 2; grid-row: 1; align-self: end; }"));
assert(html.includes('<h2 id="settings-title" class="compact-editor-title">02. 初期設定'));
assert(html.includes('<label for="input-text">01. 変換前'));
assert(html.includes('id="header-realtime-editor" class="help-open-button" href="committed-preview.html" target="_blank"'));
assert(html.includes('>リアルタイムエディター</a>'));
assert(html.includes('<div class="header-realtime-row">'));
assert(html.includes('<div class="header-secondary-actions">'));
assert(html.includes('<details class="header-notice">'));
assert(html.includes('<summary class="header-notice-summary">'));
assert(html.includes('<span class="header-notice-label">更新履歴</span>'));
assert(html.includes('class="header-notice-latest"'));
assert(html.includes('class="header-notice-history" aria-label="更新履歴"'));
const historyMarkup = html.slice(html.indexOf('class="header-notice-history"'), html.indexOf('id="header-notice-status"'));
assert.equal((historyMarkup.match(/datetime="2026-11-24"/g) || []).length, 1, 'a date must appear once in the history HTML even when scripts do not run');
assert.equal((historyMarkup.match(/class="header-notice-group"/g) || []).length, 11, 'each date must have its own structural group');
assert.equal((historyMarkup.match(/class="header-notice-entry"/g) || []).length, 22, 'grouping must retain every published historical entry');
assert(html.includes('aria-label="更新履歴" role="region" tabindex="0"'), 'scroll-only history must remain reachable by keyboard');
assert(html.includes('id="header-notice-status" class="header-notice-status" role="status"'));
assert(!html.includes('id="header-notice-more"'), 'history must load on scroll instead of requiring a more button');
assert(html.includes('datetime="2026-08-02"') && html.includes('v1.0.0を公開'), "update history must reach the first public release");
assert(entry.includes('import "../update-history.js";'), "update history must progressively reveal older entries");
assert(html.includes('datetime="2026-09-30">2026/09/30</time>'));
assert(html.includes('class="header-notice-category">変換ツール</span>'));
assert(html.includes('MusicXML変換ページを新設'));
assert(app.includes('if (headerNotice?.open && !headerNotice.contains(event.target)) headerNotice.open = false;'), "update history must close when the user clicks outside it");
assert(html.includes('class="header-notice-category">Editor</span>'));
assert(html.includes('class="header-notice-category">Formatter・Editor</span>'));
assert(html.includes('class="header-notice-category">Formatter</span>'));
assert(html.includes('更新履歴を設置'));
assert(html.includes('太字表示の不具合・カーソル位置ずれを修正'));
assert(html.includes('小節チェック機能を追加'));
assert(html.includes('コード位置調整モードを追加'));
assert(!html.includes('小節チェックパネルの開閉表示を改善'));
assert(!html.includes('小節の拍数チェックを追加'));
assert(css.includes(".header-actions { position: relative;") && css.includes("flex-direction: column;"));
assert(css.includes(".header-realtime-row, .header-secondary-actions { display: flex;"));
assert(css.includes("max-width: 100%; flex: 1 1 0; flex-direction: column;"), "header actions must shrink inside the viewport before overflowing");
assert(css.includes("width: 100%; min-width: 0;"), "header action rows must use the available header width");
assert(css.includes(".editor-heading > .compact-editor-title, .editor-heading > .heading-with-help { min-width: 0; flex: 1 1 auto; overflow: hidden; }"), "editor headings must let the title shrink before controls overflow");
assert(css.includes(".editor-tools { display: flex; align-items: center; gap: 8px; min-width: 0; max-width: 100%; flex: 0 1 auto; flex-wrap: wrap;"), "editor controls must wrap within the card width");
assert(css.includes(".header-realtime-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(150px, max-content) minmax(190px, max-content);"));
assert(css.includes(".header-notice-summary { display: grid;"));
assert(css.includes(".header-notice-label { display: inline-flex; align-items: center;") && css.includes(".header-notice-label::before { content: \"\";"), "update history must use a compact status pill");
assert(css.includes(".header-notice-latest { display: flex; align-items: baseline;") && css.includes(".header-notice-latest time { flex: 0 0 auto;"), "update history must keep date and message in a readable hierarchy");
assert(css.includes(".header-notice-category { display: inline-block; flex: 0 0 auto; padding: 2px 5px;") && css.includes("border-radius: 999px;"), "update history categories must read as subtle metadata");
assert(css.includes('grid-template-columns: var(--history-category-width) minmax(0, 1fr);'), 'history must align all category and content columns');
assert(css.includes(".header-notice[open] .header-notice-caret"));
assert(css.includes(".header-notice-history { position: absolute; z-index: 80;"), "the open history should overlay the lower header actions");
assert(css.includes('.header-notice-status'), 'history must show a quiet completion status');
assert(css.includes('max-height: min(60dvh, 360px);') && css.includes('overflow-y: auto;'), 'long update histories should scroll within the bounded panel');
assert(css.includes("@media (max-width: 699px)") && css.includes(".header-notice { width: max-content; max-width: 100%; }") && css.includes(".header-notice-summary { grid-template-columns: max-content max-content; }") && css.includes(".header-notice-latest { display: none; }"), "the settings mobile breakpoint should show only the compact two-column update-history trigger");
assert(!css.includes("  .header-realtime-row { grid-template-columns: 1fr; }"), "the compact trigger should keep the realtime editor beside it instead of creating a third header row");
assert(css.includes(".header-realtime-row #header-realtime-editor { display: inline-flex;"), "the realtime editor link should have a distinct primary-link treatment");
assert(css.includes("background: color-mix(in srgb, var(--panel) 93%, var(--accent));") && css.includes("font-size: .78rem;") && css.includes("font-weight: 800;"));
assert(css.includes('.header-realtime-row #header-realtime-editor::after { content: "↗";'), "the realtime editor link should show an external-page cue");
assert(css.includes(".header-realtime-row .help-open-button { min-width: 150px; text-align: center; text-decoration: none; background: color-mix(in srgb, var(--panel) 96%, var(--accent)); }"));
assert(html.includes('id="display-settings-toggle" class="help-open-button display-settings-trigger"'));
assert(html.includes('aria-controls="display-settings-shell">表示設定▼</button>'));
assert(html.indexOf('id="display-settings-toggle"') > html.indexOf('id="help-open"'));
assert(app.includes('elements.displaySettingsToggle.insertAdjacentElement("afterend", elements.fontPanel);'));
assert(app.includes('!event.target.closest(".font-panel") && !event.target.closest("#display-settings-toggle")'));
assert(app.includes('if (!elements.displaySettingsShell.classList.contains("display-collapsed")) setDisplaySettingsOpen(false);'));
assert(html.indexOf('id="reset-layout"') > html.indexOf('id="display-settings-body"'));
assert(css.includes(".settings-panel { position: relative; z-index: 30; grid-column: 1; grid-row: 1;"));
assert(css.includes(".font-panel { position: absolute; z-index: 60; top: calc(100% + 7px); right: 0;"));
assert(css.includes(".display-settings-shell.display-collapsed { display: none; }"));
assert(css.includes(".display-settings-trigger { min-height: 34px;") && css.includes("font-size: inherit;"), "top-right display settings text must match its sibling header buttons");
assert(css.includes(".settings-panel { position: relative; z-index: 30; grid-column: 1; grid-row: 1; align-self: start; overflow: visible; min-width: 0; height: 78px;"));
assert(html.includes('id="output-settings-toggle" class="mobile-heading-toggle" type="button" aria-expanded="true"'));
assert(css.includes(".mobile-heading-toggle { display: inline-flex;"));
assert(html.includes('class="output-settings-row"'));
assert(html.includes('<p class="output-edit-guidance">改行・ふりがな・コードの編集は、変換前で行うことをおすすめします。</p>'));
assert(css.includes(".output-edit-guidance { margin: 0 2px 4px;"));
assert(html.includes('class="output-quick-settings"'));
assert(css.includes(".output-settings-row { display: grid; grid-template-columns: max-content minmax(0, 1fr);"));
assert(css.includes(".output-settings-mobile:not([open]) { display: none; }"), "closed result settings must hide the complete settings frame");
assert(css.includes("@container (max-width: 720px)"), "result settings must respond to the resized result frame width");
assert(css.includes(".output-settings-row { grid-template-columns: minmax(0, 1fr); }"), "narrow result settings must stack without horizontal overflow");
assert(css.includes(".auxiliary-panel-heading { margin: -9px -12px 9px -10px;"));
assert(html.includes('<div class="output-column-headings" aria-hidden="true"><span>No.</span><span>変換後テキスト</span></div>'));
assert(css.includes(".output-column-headings { grid-column: 1 / -1; grid-row: 1; display: grid; grid-template-columns: subgrid;"));
assert(css.includes(".output-column-headings span:last-child { justify-items: start; padding-left: 1em; border-left: 1px solid var(--line); }"));
assert(html.includes('<div class="left-lower-stack">'));
assert(css.includes(".left-lower-stack { grid-column: 1; grid-row: 3; align-self: start; display: grid; gap: 12px;"));
assert(html.includes('<div class="right-lower-stack">'));
assert(css.includes(".right-lower-stack { grid-column: 2; grid-row: 3; align-self: start; display: grid; gap: 12px;"));
assert(css.includes(".final-card, .committed-card { min-width: 0; margin-top: 0; }"));
assert(css.includes(".status-support-panel { min-width: 0; margin: 0;"));
assert(css.includes(".correction-card { z-index: 10; grid-column: 1; grid-row: 2; transform: translateY(var(--correction-controls-offset, 0px)); }"));
assert(css.includes(".output-card .editor-shell { grid-template-rows: 1.45em minmax(0, 1fr); height: var(--result-editor-height); border-color: var(--result-line); }"));
assert(css.includes(".output-card { container-type: inline-size; grid-column: 2; grid-row: 2; }"));
assert(!css.includes(".committed-card { grid-column: 2; grid-row: 4;"));
assert(!app.includes("--settings-clearance"));

console.log("PASS: header wording and bracket-button text layout");

assert(css.includes('.header-notice-history [hidden] { display: none !important; }'), "pagination must stay hidden even when history rows use display:grid");
const noticeSummaryRule = css.match(/\.header-notice-summary \{([^}]+)\}/)[1];
assert(noticeSummaryRule.includes('border-radius: 999px;'), 'hover and pressed backgrounds must follow the rounded update-history trigger');
assert(css.includes('.header-notice-summary:focus-visible { outline: 2px solid var(--focus);'), 'keyboard focus must remain visible around the rounded trigger');
const desktopNoticeCss = css.slice(css.indexOf('@media (min-width: 700px)'));
assert(desktopNoticeCss.includes('width: min(640px, 100%);'), 'desktop history must use a readable panel width bounded by the header');
assert(desktopNoticeCss.includes('.header-notice-history { left: 0; right: auto;'), 'desktop history must start below the bar instead of the right-hand controls');
const historyPanelRule = css.match(/\.header-notice-history \{([^}]+)\}/)[1];
assert(historyPanelRule.includes('top: calc(var(--header-notice-bar-height) + 6px);'), 'CSS must anchor below the bar even before the module executes');
assert(!historyPanelRule.includes('top: calc(100%'), 'the fallback must not include the secondary button row height');
assert(css.includes('.header-notice-history .header-notice-content { grid-column: 2;'), 'history text must stay beside the fixed category column');
assert(css.includes('max-height: min(60dvh, 360px);'), 'history must stay bounded by the screen and a compact maximum height');
assert(css.includes('overflow-anchor: none;') && css.includes('overscroll-behavior: contain;'), 'appending history must not move the viewport or chain scrolling to the score');
const mobileNoticeCss = css.slice(css.indexOf('@media (max-width: 699px)'));
assert(mobileNoticeCss.includes('.header-notice { position: static;'), "mobile history must anchor to the full-width header, not the small trigger");
assert(css.includes('--history-category-width: 104px;'), 'category columns must remain compact across screen widths');

{
  const vm = require('node:vm');
  const source = fs.readFileSync(path.join(root, 'js', 'update-history.js'), 'utf8');
  const dates = ['2026-11-24', '2026-11-24', '2026-11-24', '2026-09-30', '2026-09-22', '2026-09-20', '2026-09-20', '2026-09-19', '2026-09-19', '2026-09-19', '2026-09-19', '2026-09-07'];
  const entries = dates.map(() => ({ hidden: false }));
  const groups = [
    { date: '2026-11-24', entries: entries.slice(0, 3) },
    { date: '2026-09-30', entries: entries.slice(3, 4) },
    { date: '2026-09-22', entries: entries.slice(4, 5) },
    { date: '2026-09-20', entries: entries.slice(5, 7) },
    { date: '2026-09-19', entries: entries.slice(7, 11) },
    { date: '2026-09-07', entries: entries.slice(11) },
  ].map(group => ({ ...group, hidden: false, querySelectorAll: () => group.entries }));
  const handlers = {};
  const frames = [];
  let height = 0;
  let barBottom = 200;
  let parentTop = 100;
  const details = { open: false, querySelector: () => ({ getBoundingClientRect: () => ({ bottom: barBottom }) }), addEventListener(type, callback) { handlers[type] = callback; } };
  const history = {
    scrollTop: 0, get clientHeight() { return height; },
    style: {}, get offsetParent() { return height ? { getBoundingClientRect: () => ({ top: parentTop }) } : null; },
    get scrollHeight() { return entries.filter(entry => !entry.hidden).length * 50; },
    querySelectorAll: selector => selector === '.header-notice-entry' ? entries : groups, closest: () => details,
    addEventListener(type, callback) { handlers[type] = callback; },
  };
  const status = { textContent: '' };
  vm.runInNewContext(source, {
    document: { querySelector: selector => selector === '.header-notice-history' ? history : status },
    window: { addEventListener(type, callback) { handlers[type] = callback; } },
    requestAnimationFrame: callback => frames.push(callback),
  });
  const flush = () => {
    let attempts = 0;
    while (frames.length) {
      assert(++attempts < 20, 'auto-loading must stop when the panel is filled or all entries are shown');
      frames.shift()();
    }
  };
  flush();
  assert.equal(entries.filter(entry => !entry.hidden).length, 5);
  assert.deepStrictEqual(groups.filter(group => !group.hidden).map(group => group.date), ['2026-11-24', '2026-09-30', '2026-09-22']);
  assert.equal(status.textContent, '');
  height = 200;
  details.open = true;
  handlers.toggle();
  flush();
  assert.equal(entries.filter(entry => !entry.hidden).length, 10);
  assert.equal(history.style.top, '106px', 'the panel must sit six pixels below the update bar, ignoring the lower action row');
  history.scrollTop = 80;
  handlers.scroll();
  flush();
  assert.equal(entries.filter(entry => !entry.hidden).length, 10, 'scrolling away from the bottom must not load everything');
  history.scrollTop = 250;
  handlers.scroll();
  flush();
  assert.equal(entries.filter(entry => !entry.hidden).length, 12);
  assert.equal(history.scrollTop, 250, 'appending the last batch must preserve the scroll position');
  assert.deepStrictEqual(groups.filter(group => !group.hidden).map(group => group.date), ['2026-11-24', '2026-09-30', '2026-09-22', '2026-09-20', '2026-09-19', '2026-09-07']);
  assert.equal(groups.filter(group => group.date === '2026-09-19' && !group.hidden).length, 1, 'a batch boundary in the middle of a date must not duplicate that group');
  assert.equal(status.textContent, 'すべての更新履歴を表示しました');
  handlers.scroll();
  flush();
  assert.equal(entries.filter(entry => !entry.hidden).length, 12, 'end-of-list scrolls must not duplicate entries');
  barBottom = 244;
  parentTop = 120;
  handlers.resize();
  flush();
  assert.equal(history.style.top, '130px', 'resizing must update the anchor even when all entries are already loaded');
  assert.equal(history.scrollTop, 250, 'repositioning the panel must preserve its scroll position');

  entries.forEach((entry, index) => { entry.hidden = index >= 5; });
  // A fresh instance must also fill a tall panel without requiring a scroll event.
  height = 900;
  status.textContent = '';
  frames.length = 0;
  vm.runInNewContext(source, {
    document: { querySelector: selector => selector === '.header-notice-history' ? history : status },
    window: { addEventListener(type, callback) { handlers[type] = callback; } },
    requestAnimationFrame: callback => frames.push(callback),
  });
  flush();
  assert.equal(entries.filter(entry => !entry.hidden).length, 12, 'a tall visible panel must fill itself until the final entry');
}
