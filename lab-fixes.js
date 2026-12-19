// ROW-042: 全ての試作案（?v=19〜31）に共通する表示の不具合を、適用後に上書きして直す。
// 製品コードと各案のファイルは変更しない。lab.html の frame.onload から1回だけ呼ぶ。
//  1. ② 詳細設定の選択欄が、高さ27pxの枠(.setting-value-stepper)の中で36pxになり下が切れる
//  2. ③ 修正値の列の枠が196px固定なのに、製品はプレビューの左余白を「最長の修正値の幅」で決める
//     （--a10-correction-width）。長い修正値を入れると列の右とプレビューの間に隙間ができる
//  3. 「ひとことサポート」見出しの負のmargin(-12px)が打ち消されず、本文と4px重なる
//  4. 幅801〜999pxで「譜面の表示設定」パネルが画面の左外へ切れる
window.labFixes = function labFixes(w) {
  const d = w.document;
  if (d.getElementById('lab-fixes-style')) return;
  const style = d.createElement('style');
  style.id = 'lab-fixes-style';
  const col = 'calc(var(--a10-correction-width,199px) - 3px)';
  style.textContent = `
    .ui-settings .setting-value-stepper{height:auto!important;min-height:0!important;overflow:visible!important}
    @media(min-width:801px){
      .lab-pair .correction-card{width:${col}!important}
      .ui button.lab-refresh,.gpt-editor .lab-bar button.lab-refresh{width:${col}!important}
      .gpt-editor .lab-bar .ui-tabs{margin-left:${col}!important}
      .ui .lab-tools{padding-left:${col}!important}
    }
    .gpt-editor-help .status-support-panel .auxiliary-panel-heading{margin:0!important}
    @media(max-width:999px){
      .gpt-layout .lab-score-panel{right:auto!important;left:0!important;max-width:calc(100vw - 40px)!important}
    }
  `;
  d.head.append(style);
  w.dispatchEvent(new w.Event('resize'));
};
