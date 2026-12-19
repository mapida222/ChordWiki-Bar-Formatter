// ROW-042: 全ての試作案（?v=19〜31）に共通する表示の不具合を、適用後に上書きして直す。
// 製品コードと各案のファイルは変更しない。lab.html の frame.onload から1回だけ呼ぶ。
//  1. ② 詳細設定の選択欄が、高さ27pxの枠(.setting-value-stepper)の中で36pxになり下が切れる
//  2. ③ 修正値の列の枠が196px固定なのに、製品はプレビューの左余白を「最長の修正値の幅」で決める
//     （--a10-correction-width）。長い修正値を入れると列の右とプレビューの間に隙間ができる
//  3. 「ひとことサポート」見出しの負のmargin(-12px)が打ち消されず、本文と4px重なる
//  4. 幅801〜999pxで「譜面の表示設定」パネルが画面の左外へ切れる
window.labFixes = function labFixes(w, v) {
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
  if (v >= 27 && v <= 30) { tidySection2(w); tidySection3(w); tidySupportRow(w); }
  if (v >= 27 && v <= 30) {
    const hs = d.createElement('style');
    hs.id = 'lab-heading-style';
    hs.textContent = 'html body .ui .ui-row h2{white-space:nowrap!important;word-break:keep-all!important}';
    d.head.append(hs);
  }
  w.dispatchEvent(new w.Event('resize'));
};

// ② 設定（案27〜30）：見出しの右隣に「詳細設定」、右端に「初期値に戻す」、1〜3番を1段目、4〜7番を2段目（案24の並び）。要素は作り直さず移すだけなので、元のクリック処理はそのまま働く。
function tidySection2(w) {
  const d = w.document;
  const q = (s) => d.querySelector(s);
  const section = q('.ui-settings');
  const grid = q('#settings-grid');
  const reset = q('#settings-reset');
  const advanced = q('#settings-advanced');
  if (!section || !grid || !reset || !advanced) return;
  let toggle = section.querySelector('.ui-row button.ui-fixed');
  if (!toggle) {
    // 案29：製品の「詳細設定」見出し(summary)は使わず、ほかの案と同じ外付けのボタンにする
    toggle = Object.assign(d.createElement('button'), { type: 'button', className: 'ui-fixed s2-toggle', onclick: () => { advanced.open = !advanced.open; } });
    toggle.setAttribute('aria-controls', 'settings-advanced-grid');
    const sync = () => {
      toggle.textContent = advanced.open ? '詳細設定を閉じる ▲' : '詳細設定 ▼';
      toggle.setAttribute('aria-expanded', String(advanced.open));
    };
    advanced.addEventListener('toggle', sync);
    sync();
  }
  // 開閉ボタンの文字は全案で「詳細設定▼」「詳細設定▲」にそろえる（元の処理が書き換えても戻す）
  const wantLabel = () => (advanced.open ? '詳細設定▲' : '詳細設定▼');
  const fixLabel = () => { if (toggle.textContent !== wantLabel()) toggle.textContent = wantLabel(); toggle.setAttribute('aria-expanded', String(advanced.open)); };
  new w.MutationObserver(fixLabel).observe(toggle, { childList: true, characterData: true, subtree: true });
  advanced.addEventListener('toggle', fixLabel);
  fixLabel();
  // 見出しの右隣に「詳細設定」、行の右端に「初期値に戻す」を置く（案24の並び）
  const row = section.querySelector(':scope > .ui-row');
  const panel = q('#settings-panel');
  if (!row || !panel) return;
  toggle.classList.add('s2-toggle');
  reset.classList.add('s2-reset');
  row.insertBefore(toggle, panel);
  row.append(reset);
  section.classList.add('s2-tidy');
  // 左の太い縦線（アクセントのボーダー）は消し、ほかの3辺と同じ細い線にそろえる
  const topBorder = w.getComputedStyle(section);
  const sideBorder = `${topBorder.borderTopWidth} solid ${topBorder.borderTopColor}`;
  const style = d.createElement('style');
  style.id = 'lab-section2-style';
  style.textContent = `
    .workspace>.ui.ui-settings.s2-tidy{border-left:${sideBorder}!important}
    .ui-settings.s2-tidy #settings-advanced>summary{display:none!important}
    .ui-settings.s2-tidy #settings-advanced:not([open]){display:none!important}
    .ui-settings.s2-tidy>.ui-row{display:grid!important;grid-template-columns:auto auto minmax(0,1fr) auto;gap:8px 16px;align-items:start}
    .ui-settings.s2-tidy .kai-stack,.ui-settings.s2-tidy .kai-stack>h2{min-width:0!important;width:auto!important;margin:0}
    .ui-settings.s2-tidy .kai-stack{grid-column:1;grid-row:1;align-self:start}
    .ui-settings.s2-tidy>.ui-row>h2{grid-column:1;grid-row:1;min-width:0!important;white-space:nowrap;margin:0;align-self:start;display:flex;align-items:center;height:36px}
    .ui-settings.s2-tidy>.ui-row>.s2-toggle{grid-column:2;grid-row:1;width:auto!important;min-width:0!important;max-width:none!important;margin:0!important;white-space:nowrap;align-self:start}
    .ui-settings.s2-tidy #settings-panel{grid-column:3;grid-row:1;flex:none!important;order:0!important;min-width:0;width:auto!important}
    .ui-settings.s2-tidy>.ui-row>.s2-reset{grid-column:4;grid-row:1;width:auto!important;min-width:0!important;max-width:none!important;margin:0!important;white-space:nowrap;align-self:start}
    .ui-settings.s2-tidy #settings-shell{display:block!important;grid-template-columns:none!important}
    .ui-settings.s2-tidy #settings-body{display:block!important}
    .ui-settings.s2-tidy #settings-grid,.ui-settings.s2-tidy #settings-advanced-grid{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:10px 18px!important;align-items:start}
    .ui-settings.s2-tidy #settings-advanced-grid>:first-child{grid-column-start:auto!important}
    .ui-settings.s2-tidy #settings-advanced{display:block;margin:0!important}
    .ui-settings.s2-tidy #settings-advanced-grid{margin-top:14px!important}
    .ui-settings.s2-tidy .setting-field{min-width:0;padding:0!important;border:0!important;background:none!important}
    .ui-settings.s2-tidy .setting-core{display:grid!important;grid-template-columns:minmax(0,1fr) 24px!important;grid-template-rows:auto!important;gap:4px 6px!important;align-items:center}
    .ui-settings.s2-tidy .setting-core>label{grid-column:1/-1!important;grid-row:1!important;white-space:normal;overflow:visible;margin:0}
    .ui-settings.s2-tidy .setting-core>select,.ui-settings.s2-tidy .setting-core>.setting-value-stepper{grid-column:1!important;grid-row:2!important;width:100%!important;min-width:0!important}
    .ui-settings.s2-tidy .setting-core>.setting-help{grid-column:2!important;grid-row:2!important}
    .ui-settings.s2-tidy .setting-value-stepper select,.ui-settings.s2-tidy .setting-core>select{height:36px!important;min-height:36px!important;box-sizing:border-box;width:100%!important;padding:2px 24px 2px 8px!important;font-size:14px!important}
    @media(max-width:999px){
      .ui-settings.s2-tidy>.ui-row{grid-template-columns:auto auto minmax(0,1fr) auto}
      .ui-settings.s2-tidy #settings-panel{grid-column:1/-1;grid-row:2}
      .ui-settings.s2-tidy>.ui-row>.s2-reset{grid-column:4;grid-row:1}
      .ui-settings.s2-tidy>.ui-row>.s2-toggle{grid-column:2}
      .ui-settings.s2-tidy #settings-grid,.ui-settings.s2-tidy #settings-advanced-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}
    }
    @media(max-width:560px){
      .ui-settings.s2-tidy>.ui-row{grid-template-columns:minmax(0,1fr) auto}
      .ui-settings.s2-tidy>.ui-row>h2{grid-column:1/-1;grid-row:1}
      .ui-settings.s2-tidy>.ui-row>.s2-toggle{grid-column:1;grid-row:2}
      .ui-settings.s2-tidy>.ui-row>.s2-reset{grid-column:2;grid-row:2}
      .ui-settings.s2-tidy #settings-panel{grid-row:3}
      .ui-settings.s2-tidy #settings-grid,.ui-settings.s2-tidy #settings-advanced-grid{grid-template-columns:minmax(0,1fr)!important}
    }
  `;
  d.head.append(style);
}

// ③ リズムを直す（案27〜30）：「プレビュー／テキスト」タブの左端を、下の「変換後プレビュー」列の左端にそろえ、
// 「この行を更新」は下の「修正値」列と同じ幅の中で文字を中央にそろえる。
// 修正値列の幅（--a10-correction-width）に追従するので、修正値が長くなっても崩れない。
function tidySection3(w) {
  const d = w.document;
  if (!d.querySelector('.lab-bar button.lab-refresh')) return;
  const col = 'calc(var(--a10-correction-width,199px) - 3px)';
  const style = d.createElement('style');
  style.id = 'lab-section3-style';
  style.textContent = `
    html body .ui .lab-bar{--s3g:8px;column-gap:var(--s3g)!important}
    html body .ui .lab-bar button.lab-refresh{
      flex:0 0 ${col}!important;width:${col}!important;min-width:0!important;max-width:none!important;
      margin:0 calc(3px - var(--s3g)) 0 0!important;padding-left:0!important;padding-right:0!important;
      display:inline-flex!important;align-items:center;justify-content:center;text-align:center;box-sizing:border-box}
    html body .ui .lab-bar .ui-tabs{margin-left:0!important}
  `;
  d.head.append(style);
}

// 「記号一覧 ▼」を「ひとことサポート」の左隣へまとめる（案27〜30）。
// ボタンは作り直さず移すだけ。案27〜29は開いた一覧の箱もボタンのすぐ下へ移す（離れた場所で開かないように）。
function tidySupportRow(w) {
  const d = w.document;
  const panel = d.querySelector('aside.status-support-panel');
  const btn = d.querySelector('button.kai-guide-button') || d.querySelector('details.gpt-guide');
  if (!panel || !btn) return;
  const row = d.createElement('div');
  row.className = 's4-support-row';
  panel.before(row);
  row.append(btn, panel);
  const box = d.querySelector('.kai-guide');
  const wrap = d.querySelector('.gpt-editor-help');
  const bottom = d.querySelector('.ui-bottom');
  if (btn.tagName === 'DETAILS' && bottom && wrap) {
    // 案30（GPT改）：③の上の1行から、案27〜29と同じ「ページ下段の左」へ移す
    const card = d.createElement('section');
    card.className = 'ui s4-support-card';
    card.append(row);
    if (box) card.append(box);
    bottom.prepend(card);
    bottom.classList.add('s4-bottom-2col');
    if (!wrap.children.length) wrap.remove();
  } else if (box && btn.tagName === 'BUTTON') {
    row.after(box);
  }
  const style = d.createElement('style');
  style.id = 'lab-support-row-style';
  style.textContent = `
    html body .s4-support-row{display:flex;flex-wrap:wrap;align-items:flex-start;gap:8px 10px;width:100%;box-sizing:border-box}
    html body .s4-support-row>button.kai-guide-button,html body .s4-support-row>details.gpt-guide{flex:none;margin:0!important;white-space:nowrap}
    html body .s4-support-row>.status-support-panel{flex:1 1 260px;min-width:0;margin:0!important}
    html body .s4-support-row+.kai-guide,html body .s4-support-card>.kai-guide{margin-top:8px}
    html body .s4-support-card #status-detail{max-height:none!important}
    html body .s4-support-card .status-support-panel .auxiliary-panel-heading{margin:0!important}
    @media(min-width:1000px){html body .ui-bottom.s4-bottom-2col{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important;align-items:start}}
  `;
  d.head.append(style);
}
