// 読み込む順番はこの並びのとおり。全部を1つにまとめて配信する（順番待ちの分割読み込みをしない）。
import "../formatter/layout-choice.js";
import "../formatter/analytics.js";
import "../core/settings.js";
import "../core/numeric-entry.js";
import "../core/converter.js";
import "../core/input-brackets.js";
import "../core/correction-input.js";
import "../core/transposer.js";
import "../core/history.js";
import "../core/backup-data.js";
import "../formatter/issue-report.js";
import "../core/output-overrides.js";
import "../core/score-window-state.js";
import "../core/parser/formatter-notation.js";
import "../core/parser/chordwiki-adapter.js";
import "../core/renderer/old-chordwiki-renderer.js";
import "../preview/chordwiki-preview.js";
import "../formatter/update-history.js";
import "./configure-parser.js";
import "../formatter/app.js";
import "../formatter/mobile-correction-focus.js";
import "../formatter/row-edit-test.js";
import "../formatter/row-edit-a10.js";
import "../new/index.js";

// 画面の組み立てが終わったので表示する（css/boot.css）
document.documentElement.classList.add("cbf-ready");
