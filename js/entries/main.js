// index.html（新表示）と old.html（旧表示・スマホ幅）で共通の入口。読み込む順番はこの並びのとおりで、1つにまとめて配信する。
// 入口を2つに分けると、ビルド後に app.js が依存より先に動くことがあるので分けない。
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
import "../formatter/mobile-inline-proto.js";
import "../formatter/row-edit-test.js";
import { startNewScreen } from "../new/index.js";
import { addUiSwitch } from "../new/ui-switch.js";
import { setUpThemeToggle } from "../ui/theme-toggle.js";

if (document.documentElement.dataset.cbfView === "new") {
  startNewScreen(window);
  // 画面の準備が終わったので表示する（css/boot.css）
  document.documentElement.classList.add("cbf-ready");
} else if (window.innerWidth >= 700) {
  // PC幅で旧表示を選んでいる時だけ、全体の表示設定に「新表示へ戻す」を置く
  addUiSwitch(window);
}

setUpThemeToggle(window);
