// app.js より先に、ChordWikiプレビューへ解析器を渡す
import * as chordWikiParser from "@chordwiki/chordpro-parser";

globalThis.ChordWikiPreview.configureParser(chordWikiParser);
