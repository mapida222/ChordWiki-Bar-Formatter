// ROW-042：新表示（PC幅の行修正レイアウト）と旧表示の選択。app.js より先に読み込む。
(() => {
  "use strict";
  const KEY = "chordWikiBarFormatter.screenDesign.v1";
  let saved = "";
  try { saved = localStorage.getItem(KEY) || ""; } catch { /* 保存できない環境では新表示 */ }
  const old = saved === "old";
  globalThis.CBFLayoutChoice = {
    old,
    // 700px未満はスマホ表示のまま
    enabled: !old && globalThis.innerWidth >= 700,
    save(value) { try { localStorage.setItem(KEY, value); } catch { /* 保存できなければ切り替えない */ } }
  };
})();
