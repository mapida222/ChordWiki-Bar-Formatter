// ROW-042: GPT案(v=26)をそのまま土台にして、次の4点だけ直した比較用の案（v=27）。
// 製品コード・lab.html の既存の案・lab-gpt.js は変更しない。
//  1. ② 設定：選択欄が27pxの枠で下が切れる／7項目の並びがそろわない／ボタンが離れる
//  2. ③ 修正値の列とプレビューの間の空白（長い修正値で製品が列幅を広げるのに、試作は196px固定だった）
//  3. 「ひとことサポート」の見出しと本文が4px重なる（製品CSSの負のmarginを打ち消していなかった）
//  4. 幅801〜999pxで「譜面の表示設定」パネルが画面の左外へ切れる
window.layoutClaude = function layoutClaude(w) {
  window.layoutGPT(w);
  const d = w.document;
  const q = (s) => d.querySelector(s);

  // --- ② 設定：「詳細設定」「初期値に戻す」を、1〜3番の右隣（4つ目のマス）へ移す ---
  // 要素は作り直さず移すだけなので、元のクリック処理はそのまま働く。
  const grid = q('#settings-grid');
  const toggle = q('.ui-settings button.ui-fixed');
  const reset = q('#settings-reset');
  if (grid && toggle && reset) {
    const actions = d.createElement('div');
    actions.className = 'cl-actions';
    actions.append(toggle, reset);
    grid.append(actions);
  }

  const style = d.createElement('style');
  style.id = 'claude-layout-style';
  style.textContent = `
    /* ② 見出しと設定欄の2列。幅が狭いときは縦に積む */
    .claude-layout .ui-settings>.ui-row{display:grid!important;grid-template-columns:auto minmax(0,1fr);gap:6px 16px;align-items:start}
    .claude-layout .ui-settings #settings-panel{flex:none!important;order:0!important;min-width:0}
    .claude-layout .ui-settings .ui-row h2{min-width:0!important;white-space:nowrap}
    /* 7項目を同じ4列にそろえる（1〜3＋操作 / 4〜7） */
    .claude-layout .ui-settings #settings-grid,
    .claude-layout .ui-settings #settings-advanced-grid{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:10px 18px!important;align-items:start}
    .claude-layout .ui-settings #settings-shell{display:block!important;grid-template-columns:none!important}
    .claude-layout .ui-settings .setting-field{min-width:0;padding:0!important;border:0!important;background:none!important}
    .claude-layout .ui-settings #settings-advanced{margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)}
    .claude-layout .ui-settings #settings-advanced-grid>:first-child{grid-column-start:auto!important}
    /* 項目名は上、選択欄は幅いっぱい、?は右 */
    .claude-layout .ui-settings .setting-core{display:grid!important;grid-template-columns:minmax(0,1fr) 24px!important;grid-template-rows:auto!important;gap:4px 6px!important;align-items:center}
    .claude-layout .ui-settings .setting-core>label{grid-column:1/-1!important;grid-row:1!important;white-space:normal;overflow:visible;margin:0}
    .claude-layout .ui-settings .setting-core>select,
    .claude-layout .ui-settings .setting-core>.setting-value-stepper{grid-column:1!important;grid-row:2!important;width:100%!important;min-width:0!important}
    .claude-layout .ui-settings .setting-core>.setting-help{grid-column:2!important;grid-row:2!important}
    /* 選択欄の切れを直す：枠(27px)より選択欄(36px)が高く、下が隠れていた */
    .claude-layout .ui-settings .setting-value-stepper{height:36px!important;min-height:36px!important;overflow:visible!important;display:block!important;line-height:0}
    .claude-layout .ui-settings .setting-value-stepper select,
    .claude-layout .ui-settings .setting-core>select{height:36px!important;min-height:36px!important;box-sizing:border-box;width:100%!important;padding:2px 24px 2px 8px!important;font-size:14px!important}
    /* 操作ボタン：1〜3の右、選択欄の高さにそろえて縦に並べる */
    .claude-layout .ui-settings .cl-actions{display:flex;flex-direction:column;gap:6px;align-self:end;min-width:0}
    .claude-layout .ui-settings .cl-actions>button{width:100%!important;min-width:0!important;margin:0!important;white-space:nowrap}
    /* ③ 修正値の列と、右のプレビューの間の空白：製品が決める列幅に枠もそろえる */
    @media(min-width:801px){
      .claude-layout .lab-pair .correction-card{width:calc(var(--a10-correction-width,199px) - 3px)!important}
      .claude-layout .ui button.lab-refresh,.claude-layout .gpt-editor .lab-bar .gpt-edit-actions #correction-refresh-line{width:auto!important}
      .claude-layout .gpt-editor .lab-bar .ui-tabs{margin-left:calc(var(--a10-correction-width,199px) - 3px)}
    }
    /* 「ひとことサポート」：製品CSSの負のmargin(-12px)を打ち消す */
    .claude-layout .gpt-editor-help .status-support-panel .auxiliary-panel-heading{margin:0!important}
    /* 譜面の表示設定：幅999px以下は左そろえで画面内に収める */
    @media(max-width:999px){
      .claude-layout .gpt-layout .lab-score-panel,.claude-layout .lab-score-panel{right:auto!important;left:0!important;max-width:calc(100vw - 40px)!important}
    }
    @media(max-width:999px){
      .claude-layout .ui-settings #settings-grid,
      .claude-layout .ui-settings #settings-advanced-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}
    }
    @media(max-width:800px){
      .claude-layout .ui-settings>.ui-row{grid-template-columns:minmax(0,1fr)}
    }
    @media(max-width:560px){
      .claude-layout .ui-settings #settings-grid,
      .claude-layout .ui-settings #settings-advanced-grid{grid-template-columns:minmax(0,1fr)!important}
    }
    @media(max-width:1250px){
      .claude-layout .ui-settings #settings-panel{flex-basis:auto!important}
    }
  `;
  d.head.append(style);
  q('.workspace').classList.add('claude-layout');
  w.dispatchEvent(new w.Event('resize'));
};
