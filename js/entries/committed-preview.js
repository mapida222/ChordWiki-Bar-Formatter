import * as chordWikiParser from "@chordwiki/chordpro-parser";
import "../core/settings.js";
import "../core/history.js";
import "../core/parser/formatter-notation.js";
import "../core/parser/chordwiki-adapter.js";
import "../core/renderer/old-chordwiki-renderer.js";
import "../preview/chordwiki-preview.js";
import "../core/transposer.js";
import "../preview/measure-check.js?v=20261111-001";
import "../preview/committed-measure-check-panel.js?v=20260919-001";

globalThis.ChordWikiPreview.configureParser(chordWikiParser);
await import("../preview/committed-preview-window.js");

// 保存された表示設定を読んだ後で、全ページ共通のテーマに合わせる
const { setUpThemeToggle } = await import("../ui/theme-toggle.js");
setUpThemeToggle(window);
