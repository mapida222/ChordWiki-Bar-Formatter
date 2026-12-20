"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const app = fs.readFileSync(path.join(root, "js", "formatter", "app.js"), "utf8");
const css = fs.readFileSync(path.join(root, "css", "style.css"), "utf8");

assert(!html.includes('id="settings-profile-picker"'), "拍子プロファイルの選択UIは設定欄から削除する");
assert(html.includes('id="settings-advanced-grid"'), "詳細設定用の表示領域が必要");
assert(html.includes("説明・使用例"), "説明・使用例の折りたたみボタンを表示する");
assert(!html.includes('data-panel="settings" data-column="direct"'), "設定欄の右下リサイズ枠を表示しない");
assert(app.includes('const basicKeys = new Set(["measureCapacity", "hyphenUnit", "hyphenSpacing"])'));
assert(app.includes('const settingOrder = ["measureCapacity", "hyphenUnit", "hyphenSpacing", "shortFractionPrepose", "longBeatLyricPlacement", "showContinuationChord", "singleCharacterHyphens"]'), "visible settings order must follow conversion priority");
assert(app.includes('renderSettings(loadedSettings);') && app.indexOf('renderSettings(loadedSettings);') < app.lastIndexOf('showScorePreview();'), "settings must render before the preview can initialize");
assert(app.includes('elements.settingsBody.addEventListener("input"'));
assert(app.includes('class="setting-help context-help"'));
assert(app.includes('<span class="setting-number">${index + 1}.</span>&nbsp;${definition.label}'), "設定番号と項目名の間に見やすい空白を入れる");
assert(app.includes('${guideMarkup}</span></span>'), "設定項目の？ヘルプも文ごとの改行済み説明を使う");
assert(app.includes('replace(/。(?![\\r\\n]|$)/gu, "。<br>").replace(/\\r?\\n/gu, "<br>")'), "設定項目の？ヘルプは指定した改行も表示する");
assert(app.includes('　前の拍に寄せる：歌詞を1文字前へ移動（デフォルト）\\n　そのまま：歌詞位置を変えない。'), "選択肢の説明は行ごとに字下げして表示する");
assert(app.includes('行修正で長い拍を指定したときの、歌詞の置き方を選びます。\\n通常：歌詞を小節内で均等に配置します。'), "長い拍の歌詞配置には選択内容を示す導入文を表示する");
assert(app.includes('例）前に寄せる：[C][----]あ[B][---]い[|]'), "端数の歌詞位置には結果例を表示する");
assert(app.includes('例）表示する：[A]----|[A]----|'), "コードなし小節の表示には結果例を表示する");
assert(app.includes('例）追記あり：[C][----]あ[----][|]'), "1文字小節のハイフンには結果例を表示する");
assert(app.includes('positionSettingHelpPopover') && app.includes('popover.style.position = "fixed"'), "初期設定のヘルプは画面前面に固定表示する");
assert(app.includes('popover.style.width = "max-content"') && app.includes('const width = Math.min(popover.scrollWidth, window.innerWidth - (margin * 2));'), "設定の？ヘルプは内容に合わせて幅を決める");
assert(app.includes('document.addEventListener("pointerdown", (event) => {') && app.includes('if (!event.target.closest(".context-help")) closeContextHelp();') && app.includes('}, true);'), "ヘルプは設定枠内でイベントが止められても別の場所をクリックすると閉じる");
assert(app.includes('const keepPinned = pinned || (openContextHelpButton === button && button.dataset.pinned === "true");'), "ホバータイマーはクリック固定状態を解除しない");
assert(app.includes('if (button.dataset.pinned !== "true") showContextHelp(button);'), "固定中のヘルプをホバー処理で開き直さない");
assert(html.includes('help-tip-settings">') && html.includes('曲の拍子に合わせて、<br>自動で補うハイフン数'), "初期設定の？ヘルプを読みやすく改行する");
assert(html.includes('行修正値を更新します。<br><b>変換後から行修正を復元</b>'), "行修正操作の？ヘルプを読みやすく改行する");
assert(app.includes('function toggleContextHelp(button)') && app.includes('if (button.dataset.pinned === "true") closeContextHelp(button);'), "同じヘルプボタンの再クリックで閉じる");
assert.strictEqual((app.match(/toggleContextHelp\(button\);/g) || []).length, 2, "固定HTMLと動的な初期設定のヘルプで同じ切替処理を使う");
assert(app.includes('Array.from({ length: definition.max - definition.min + 1 }'));
assert(app.includes('const standardValues = new Set([...RECOMMENDED_VALUES.fourFour, ...RECOMMENDED_VALUES.sixEight])'));
assert(app.includes('setting-option-common') && app.includes('setting-option-rare'), "numeric settings must distinguish recommended and less-used options visually");
assert(css.includes(".settings-panel.settings-compact { height: auto; }"));
assert(css.includes("width: max-content;") && css.includes("max-width: calc(100vw - 16px);") && css.includes(".setting-help .context-help-popover { white-space: nowrap; }") && css.includes("overflow-wrap: normal;") && css.includes("word-break: keep-all;"), "設定の？ヘルプは幅を広く使い、文中で不自然に改行しない");
assert(css.includes("overflow: visible; max-height: var(--settings-available-height, 260px)"), "設定本体は高さを制限し、fixedヘルプは枠の外へ表示できる");
assert(css.includes(".settings-panel.settings-closed { height: auto; min-height: 0; overflow: visible; }"), "closed settings must keep its heading and open button visible");
assert(css.includes(".settings-panel.settings-compact .settings-advanced > summary"));
assert(css.includes("@media (min-width: 700px)") && css.includes(".settings-panel { position: absolute; top: 0; left: 0; width: var(--left-column-width); }"), "desktop settings must stay in the left column above row edit");

console.log("PASS: compact settings layout keeps existing setting keys and removes profile/corner UI");
