import * as chordWikiParser from "@chordwiki/chordpro-parser";
import "../core/transposer.js";
import "../core/parser/formatter-notation.js";
import "../core/parser/chordwiki-adapter.js";
import "../core/renderer/old-chordwiki-renderer.js";
import "../preview/chordwiki-preview.js";

globalThis.ChordWikiPreview.configureParser(chordWikiParser);
await import("../preview/preview-window.js");
