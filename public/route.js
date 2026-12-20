// 開いたページと、画面の幅・保存した表示の選択が合わない時は、描く前に合うページへ移る。
// index.html＝新表示（幅700px以上）、old.html＝旧表示とスマホ幅。
(() => {
  "use strict";
  let saved = "";
  try { saved = localStorage.getItem("chordWikiBarFormatter.screenDesign.v1") || ""; } catch { /* 保存できない環境では新表示 */ }
  const wantOld = saved === "old" || window.innerWidth < 700;
  const onNew = document.documentElement.dataset.cbfView === "new";
  if (wantOld === onNew) location.replace((wantOld ? "./old.html" : "./") + location.search + location.hash);
})();
