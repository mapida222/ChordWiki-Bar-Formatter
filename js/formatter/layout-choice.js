// ROW-042：新表示と旧表示の選択の保存。app.js より先に読み込む。
(() => {
  "use strict";
  const KEY = "chordWikiBarFormatter.screenDesign.v1";
  let saved = "";
  try { saved = localStorage.getItem(KEY) || ""; } catch { /* 保存できない環境では新表示 */ }
  const old = saved === "old";
  globalThis.CBFLayoutChoice = {
    old,
    // 新表示の部品を持つページ（index.html）かどうか。どのページを開くかは public/route.js が決める
    enabled: globalThis.document?.documentElement?.dataset?.cbfView === "new",
    save(value) { try { localStorage.setItem(KEY, value); } catch { /* 保存できなければ切り替えない */ } }
  };
})();
