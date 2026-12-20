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
  if (v === 33) { tidySection2(w); tidySection3(w); tidySupportRow(w); tidyHyphenSetting(w); }
  if (v === 33) {
    const hs = d.createElement('style');
    hs.id = 'lab-heading-style';
    hs.textContent = `
      html body .ui .ui-row h2{white-space:nowrap!important;word-break:keep-all!important}
      html body .workspace>.ui:not(.lab-under){border-left-width:1px!important;border-left-color:#cbd3df!important}
    `;
    d.head.append(hs);
    darkSection(d);
    rowLabelsAndTabs(d);
    keepCorrectionLayers(d);
    keepScrollOnRowSwitch(d);
    keepPageScrolling(d);
    typeWithoutIme(d);
    const gutter = d.createElement('style');
    gutter.id = 'lab-gutter-style';
    // 閉じたときだけスクロールバー用の幅が確保され、開くと2・3番が数pxずれるのを防ぐ
    gutter.textContent = 'html body .ui-settings.s2-tidy.s2-aligned #settings-body{scrollbar-gutter:auto!important;overflow:visible!important}';
    d.head.append(gutter);
  }
  w.dispatchEvent(new w.Event('resize'));
};

// ダークモード（v33）：試作の各案が白を固定指定しているので、data-theme=dark のときだけ上書きする。ライトの表示は変えない。
function darkSection(d) {
  const style = d.createElement('style');
  style.id = 'lab-dark-style';
  const D = 'html[data-theme="dark"] body';
  style.textContent = `
    html[data-theme="dark"]{--ui-line:var(--line-strong,#62695c);--ui-ink:var(--text);--ui-sub:var(--muted);--ui-soft:#2a2f26;color-scheme:dark}
    ${D} .workspace>.ui.ui:not(.lab-under),${D} section.ui.ui:not(.lab-under),${D} .ui .lab-score-panel,${D} .ui-over,${D} .lab-drawer.ui-pop,${D} .ui .lab-rows,${D} .ui .lab-body{background:var(--panel)!important;color:var(--text)!important;border-color:var(--ui-line)!important}
    ${D} .ui.ui.ui :is(button,summary,select,input:not([type=checkbox]):not([type=radio])){background-color:var(--panel)!important;color:var(--text)!important;border-color:var(--ui-line)!important}
    ${D} .ui.ui.ui :is(button,summary):not(:disabled):hover{background-color:var(--ui-soft)!important}
    ${D} .ui.ui.ui .lab-bar .ui-tabs button{background-color:var(--ui-soft)!important;color:var(--muted)!important}
    ${D} .ui.ui.ui a.realtime-editor-open{background-color:var(--panel)!important;color:var(--text)!important;border-color:var(--ui-line)!important}
    ${D} .ui.ui.ui.ui button.ui-primary{background-color:var(--text)!important;color:var(--bg)!important;border-color:var(--text)!important}
    ${D} .ui .ui-row h2,${D} .ui label,${D} .ui .preview-control>span,${D} .ui .final-bar-setting>span{color:var(--text)!important}
  `;
  d.head.append(style);
}

// 行のラベルを全行に出し、プレビュー／テキストのタブと見出しの帯をテーマごとの淡い色にそろえる
function rowLabelsAndTabs(d) {
  const style = d.createElement('style');
  style.id = 'lab-rows-tabs-style';
  const row = 'html.row-edit-a10 body .correction-mode-row';
  const head = 'html body :is(.output-column-headings,.correction-column-headings)';
  const tab = 'html body .ui.ui.ui .lab-bar .ui-tabs button[aria-pressed="true"]';
  style.textContent = `
    /* 行として認識していない行（切り替えの対象がない行）には状態を出さない */
    ${row}[data-a10-tag="auto"]:not(:has(.a10-switch))::after,${row}[data-lab-state=""]::after{display:none!important}
    /* 全行に状態を出す（自動／修正／原文／直接編集／要確認）。切り替えボタンは触れた時と選択行だけ（今までどおり） */
    ${row}[data-a10-tag="auto"]::after{content:attr(data-lab-state);order:1;box-sizing:border-box;width:42px;font-size:10px;line-height:14px;text-align:center;border-radius:4px;color:var(--muted)}
    ${row}[data-lab-state="修正"][data-a10-tag="auto"]::after{color:#2f6fb0;background:#eaf2fa}
    html[data-theme="dark"].row-edit-a10 body .correction-mode-row[data-lab-state="修正"][data-a10-tag="auto"]::after{color:#9cc7ee;background:#22303a}
    /* 選択中の行も状態を出したままにする。切り替えボタン（原文へ／自動へ）はマウスを乗せた時だけ */
    /* ボタンはラベルと同じ位置にいつも置き、普段は透明にする（出し入れすると最初のクリックが外れる） */
    ${row}{position:relative}
    ${row} .a10-tag.a10-tag{display:inline-block!important}
    ${row}:hover:has(.a10-switch)::after,${row}:has(.a10-switch:focus-visible)::after{visibility:hidden}
    ${row}:hover:has(.a10-switch) .a10-tag,${row}:has(.a10-switch:focus-visible) .a10-tag{visibility:hidden}
    ${row} .a10-switch.a10-switch.a10-switch{font-size:0!important}
    ${row} .a10-switch::after{content:"原文へ";font-size:10px}
    ${row} .a10-switch[data-a10-switch="auto"]::after{content:"自動へ"}
    /* ボタンと札を同じ大きさにし、文字を縦横中央にする */
    ${row} .a10-switch.a10-switch.a10-switch{display:inline-flex!important;align-items:center;justify-content:center;gap:0;position:absolute;right:2px;top:calc(50% - 9px);opacity:0;cursor:pointer}
    ${row}:hover .a10-switch.a10-switch.a10-switch,${row} .a10-switch.a10-switch.a10-switch:focus-visible{opacity:1}
    ${row} .a10-switch.a10-switch.a10-switch{height:18px!important;line-height:1!important;padding:0!important;box-sizing:border-box}
    ${row} .a10-switch::after{line-height:1;display:block}
    /* 状態ごとの色：自動=灰、修正=青、原文=紫、直接編集=緑、要確認=黄 */
    ${row}[data-a10-tag="auto"]::after{color:#5b6270!important;background:#eef0f3!important}
    ${row}[data-lab-state="修正"][data-a10-tag="auto"]::after{color:#1d5fa8!important;background:#dcecfb!important}
    ${row}[data-a10-tag="source"] .a10-tag{color:#6b3fa0!important;background:#efe5fa!important}
    ${row}[data-a10-tag="direct"] .a10-tag{color:#1f7a45!important;background:#ddf3e4!important}
    ${row}[data-a10-tag="check"] .a10-tag{color:#8a5a00!important;background:#fbf0d0!important}
    html[data-theme="dark"].row-edit-a10 body .correction-mode-row[data-a10-tag="auto"]::after{color:#b6bcc6!important;background:#2b2e33!important}
    html[data-theme="dark"].row-edit-a10 body .correction-mode-row[data-lab-state="修正"][data-a10-tag="auto"]::after{color:#a8d0f5!important;background:#1e3a52!important}
    html[data-theme="dark"].row-edit-a10 body .correction-mode-row[data-a10-tag="source"] .a10-tag{color:#d3b8f0!important;background:#372a4a!important}
    html[data-theme="dark"].row-edit-a10 body .correction-mode-row[data-a10-tag="direct"] .a10-tag{color:#a6e3bb!important;background:#1f3d2b!important}
    html[data-theme="dark"].row-edit-a10 body .correction-mode-row[data-a10-tag="check"] .a10-tag{color:#f2c66d!important;background:#3a2e12!important}
    /* ラベルの列は札とボタンが欠けない最小の幅にする */
    html.row-edit-a10 body .correction-card .editor-shell{--correction-mode-width:46px}
    ${row} :is(.a10-tag,.a10-switch){width:42px!important;padding:1px 0!important;font-size:10px!important;letter-spacing:0!important;line-height:14px!important;height:auto!important;min-height:0!important;text-align:center;white-space:nowrap;overflow:hidden}
    ${row} .a10-switch{color:#2f6fb0!important;background:#eaf2fa!important;border-color:#c5daee!important}
    html[data-theme="dark"].row-edit-a10 body .correction-mode-row .a10-switch{color:#9cc7ee!important;background:#22303a!important;border-color:#3b5468!important}
    html.row-edit-a10 body .correction-modes{padding-left:0!important;padding-right:2px!important}
    /* 選択行は塗らずに下線で示す */
    /* 移調・音名・キー詳細・小節線は右に寄せ、譜面の表示設定の隣に置く */
    html body .ui.ui .lab-top{justify-content:flex-end!important}
    html body .ui.ui .lab-top>h2{margin-right:auto!important}
    html body .ui.ui .lab-top .preview-controls{margin-left:0!important;justify-content:flex-end!important}
    html body .ui.ui .lab-top .lab-group.ui-right{margin-left:0!important}
    html body .ui.ui .lab-top .final-bar-setting{order:-1}
    /* 記号の一覧は左の色線を付けない */
    html body details.guide-item,html[data-theme="dark"] body .ui.ui details.guide-item{border-left:0!important}
    html.row-edit-a10 body .lab-body .compare-active{background:transparent!important;box-shadow:none!important}
    html body .lab-body.lab-current,html[data-theme="dark"] body .ui.ui .lab-body.lab-current{background:transparent!important;box-shadow:inset 0 -2px 0 #2f6fb0!important}
    html[data-theme="dark"] body .ui.ui .lab-body.lab-current{box-shadow:inset 0 -2px 0 #9cc7ee!important}
    html{--lab-head-bg:#d6e4f0;--lab-head-fg:#17324d}
    html[data-theme="dark"]{--lab-head-bg:#343c30;--lab-head-fg:#f2f0e8}
    ${head},${head} *{background-color:var(--lab-head-bg)!important;color:var(--lab-head-fg)!important}
    ${tab}{background:var(--lab-head-bg)!important;color:var(--lab-head-fg)!important;border:1px solid var(--line-strong,#c8d3df)!important;border-bottom:0!important;box-shadow:none!important}
  `;
  d.head.append(style);
  // 修正値が入っている行は「修正」、入っていない行は「自動」
  const w = d.defaultView;
  const input = d.querySelector('#correction-text');
  const list = d.querySelector('#correction-modes');
  if (!input || !list) return;
  // 自動の値は入力から計算し直す（製品は再読み込み後に保持せず、修正値が空のままになる）
  let cache = { key: '', lines: [] };
  const automatic = () => {
    const source = d.querySelector('#input-text')?.value || '';
    const settings = w.CBFSettings?.load?.();
    const key = source + JSON.stringify(settings);
    if (key !== cache.key && settings && w.CBFConverter) {
      const result = w.CBFConverter.convertChordText(source, settings, []);
      cache = { key, lines: String(result.automaticCorrections || result.corrections).split('\n') };
    }
    return cache.lines;
  };
  // 自動の行で修正値が空なら、使っている自動の値を表示する（入力中は書き換えない）
  const mark = () => {
    const auto = automatic();
    const values = input.value.split('\n');
    const rows = [...list.querySelectorAll('.correction-mode-row')];
    if (d.activeElement !== input) {
      let filled = false;
      rows.forEach((r, i) => {
        if (r.dataset.a10Tag !== 'auto' || (values[i] || '').trim() || !auto[i] || i >= values.length) return;
        values[i] = auto[i];
        filled = true;
      });
      if (filled) {
        const top = input.scrollTop;
        input.value = values.join('\n');
        input.scrollTop = top;
        w.localStorage.setItem('chordWikiBarFormatter.correctionText.v1', input.value);
        const layer = d.querySelector('#correction-highlight');
        if (layer) layer.textContent = input.value;
      }
    }
    rows.forEach((r, i) => {
      const value = (values[i] || '').trim();
      const state = !value && !auto[i] ? '' : value && values[i] !== auto[i] ? '修正' : '自動';
      if (r.dataset.labState !== state) r.dataset.labState = state;
    });
  };
  input.addEventListener('blur', () => w.setTimeout(mark, 0));
  d.addEventListener('click', () => w.setTimeout(mark, 0), true);
  input.addEventListener('input', () => w.setTimeout(mark, 0));
  new w.MutationObserver(mark).observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-a10-tag', 'data-mode', 'title'] });
  mark();
}

// 修正値の欄は入力欄と色付けの層が重なっている。層だけがスクロール位置を引きずると数字が二重に見えるので、毎回そろえる
function keepCorrectionLayers(d) {
  const w = d.defaultView;
  const input = d.querySelector('#correction-text');
  const layer = d.querySelector('#correction-highlight');
  if (!input || !layer) return;
  let queued = false;
  const sync = () => {
    queued = false;
    // 「自動へ」は入力欄の値だけを書き換え、層を描き直さない。中身が違うと数字が重なって見える
    const trim = (text) => text.replace(/[\r\n]+$/, '');
    if (trim(layer.textContent) !== trim(input.value)) layer.textContent = input.value;
    const want = `translate(${-input.scrollLeft}px, ${-input.scrollTop}px)`;
    if (layer.style.transform !== want) layer.style.transform = want;
  };
  const queue = () => { if (!queued) { queued = true; w.requestAnimationFrame(sync); } };
  for (const ev of ['scroll', 'input', 'focus', 'click', 'keyup']) input.addEventListener(ev, queue, { passive: true });
  d.addEventListener('click', queue, true);
  new w.MutationObserver(queue).observe(layer, { attributes: true, attributeFilter: ['style'], childList: true, subtree: true, characterData: true });
  queue();
}

// 行のラベル（原文へ／自動へ）を押すと、製品は隠れたテキスト欄へカーソルを移してその行までスクロールする。
// 試作ではプレビューを見ているので位置が飛ぶ。押した処理の間だけ、テキスト欄のフォーカスとスクロールを止める
function keepScrollOnRowSwitch(d) {
  const w = d.defaultView;
  const output = d.querySelector('#output-text');
  if (!output) return;
  const scrollTop = Object.getOwnPropertyDescriptor(w.Element.prototype, 'scrollTop');
  d.addEventListener('click', (event) => {
    if (!event.target.closest?.('.a10-switch')) return;
    output.focus = () => {};
    output.setSelectionRange = () => {};
    Object.defineProperty(output, 'scrollTop', { configurable: true, get: () => scrollTop.get.call(output), set: () => {} });
    w.setTimeout(() => { delete output.focus; delete output.setSelectionRange; delete output.scrollTop; }, 0);
  }, true);
}

// 全角（IME）で打つと、製品が変換の途中で値とカーソルを動かすため、移動がずれ、改行が消えて以降の行がずれることがある。
// 修正値の欄では IME を使わせない（読み取り専用にすると IME が働かない）。押したキーは半角の入力として製品へ渡す
function typeWithoutIme(d) {
  const w = d.defaultView;
  const input = d.querySelector('#correction-text');
  if (!input || !w.matchMedia('(pointer: fine)').matches) return;
  input.readOnly = true;
  input.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    let key = event.key;
    // IME がキーを先に受け取った場合は、キーの位置から数字を読む
    if (key === 'Process') key = /^(?:Digit|Numpad)([0-9])$/.exec(event.code)?.[1] || '';
    if ([...key].length !== 1) return;
    event.preventDefault();
    input.dispatchEvent(new w.InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertText', data: key }));
  });
}

// ページを送っている途中でプレビューや入力欄にマウスが乗っても、そのままページを送り続ける。
// 一度手を止めてから回した時は、乗っている欄を送る
function keepPageScrolling(d) {
  const w = d.defaultView;
  let pageAt = -Infinity;
  const inside = (node) => {
    for (let e = node; e && e !== d.body && e !== d.documentElement; e = e.parentElement) {
      if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(w.getComputedStyle(e).overflowY)) return true;
    }
    return false;
  };
  d.addEventListener('wheel', (event) => {
    if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const now = w.performance.now();
    if (!inside(event.target)) { pageAt = now; return; }
    if (now - pageAt > 400) return;
    // ページがもう動かない向きなら、欄に任せる
    const room = event.deltaY > 0 ? d.documentElement.scrollHeight - w.innerHeight - w.scrollY : w.scrollY;
    if (room < 1) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? w.innerHeight : 1;
    w.scrollBy({ top: event.deltaY * unit, behavior: 'instant' });
    pageAt = now;
  }, { capture: true, passive: false });
}

// ② 設定（案33＝案23改の整理版）：見出しの右隣に「詳細設定」、右端に「初期値に戻す」、1〜3番を1段目、4〜7番を2段目（案24の並び）。要素は作り直さず移すだけなので、元のクリック処理はそのまま働く。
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
  // 項目名を短くして、閉じている間は見出し・設定・ボタンが1行に収まるようにする（詳しい意味は「?」と、項目名へのマウスオーバーで見える）
  const shortNames = { '1小節の合計ハイフン数': '1小節の合計', 'コード直後のハイフン数': 'コード直後', 'ハイフンを空白で区切る間隔': '空白の区切り間隔' };
  section.querySelectorAll('.setting-core>label').forEach((label) => {
    const text = [...label.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    const short = text && shortNames[text.textContent.trim()];
    if (short) { label.title = text.textContent.trim(); text.textContent = short; }
  });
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
    .ui-settings.s2-tidy #settings-panel{grid-column:3!important;grid-row:1!important;flex:none!important;order:0!important;min-width:0;width:auto!important}
    .ui-settings.s2-tidy>.ui-row>.s2-reset{grid-column:4;grid-row:1;width:auto!important;min-width:0!important;max-width:none!important;margin:0!important;white-space:nowrap;align-self:start}
    .ui-settings.s2-tidy #settings-shell{display:block!important;grid-template-columns:none!important}
    .ui-settings.s2-tidy #settings-body{display:grid!important;grid-template-columns:repeat(4,max-content);justify-content:start;gap:10px 24px;align-items:start}
    @media(min-width:1180px){
      .ui-settings.s2-tidy #settings-body{grid-template-columns:minmax(var(--s2-c1,0px),max-content) minmax(var(--s2-c2,0px),max-content) minmax(var(--s2-c3,0px),max-content) max-content}
    }
    .ui-settings.s2-tidy #settings-grid,.ui-settings.s2-tidy #settings-advanced-grid,.ui-settings.s2-tidy #settings-advanced[open]{display:contents!important}
    .ui-settings.s2-tidy #settings-advanced[open]::details-content{display:contents}
    .ui-settings.s2-tidy #settings-advanced-grid>:first-child{grid-column-start:1!important}
    .ui-settings.s2-tidy #settings-advanced{display:block;margin:0!important}
    .ui-settings.s2-tidy #settings-advanced-grid{margin-top:14px!important}
    .ui-settings.s2-tidy .setting-field{min-width:0;padding:0!important;border:0!important;background:none!important}
    .ui-settings.s2-tidy .setting-core{display:grid!important;grid-template-columns:minmax(0,1fr) 24px!important;grid-template-rows:auto!important;gap:4px 6px!important;align-items:center}
    .ui-settings.s2-tidy .setting-core>label{grid-column:1/-1!important;grid-row:1!important;white-space:nowrap!important;overflow:visible;margin:0}
    .ui-settings.s2-tidy .setting-core>select,.ui-settings.s2-tidy .setting-core>.setting-value-stepper{grid-column:1!important;grid-row:2!important;width:100%!important;min-width:0!important}
    .ui-settings.s2-tidy .setting-core>.setting-help{grid-column:2!important;grid-row:2!important}
    .ui-settings.s2-tidy .setting-value-stepper select,.ui-settings.s2-tidy .setting-core>select{height:36px!important;min-height:36px!important;box-sizing:border-box;width:100%!important;padding:2px 24px 2px 8px!important;font-size:14px!important}
    /* 閉じている間は、幅780pxくらいまで見出し・設定3つ・ボタンを1行に保つ。開いたときだけ、幅が足りない画面（1180px未満）で設定の欄を下の段に回す */
    /* 開いたときは2行：1〜3番は見出しの横のまま、4〜7番だけを段の左端から全幅に並べる */
    @media(max-width:820px){
      .ui-settings.s2-tidy:has(#settings-advanced[open]) #settings-panel{grid-column:1/-1!important;grid-row:2!important}
    }
    @media(min-width:821px) and (max-width:1179px){
      .ui-settings.s2-tidy:has(#settings-advanced[open]) :is(#settings-panel,#settings-shell,#settings-body,#settings-advanced){overflow:visible!important;contain:none!important;clip-path:none!important}
      .ui-settings.s2-tidy #settings-advanced[open] #settings-advanced-grid{display:flex!important;flex-wrap:wrap;gap:10px 16px;grid-column:1/-1!important;justify-self:start;margin-left:calc(-1 * var(--s2-shift,0px))!important;width:var(--s2-full,100%)!important;min-width:0}
    }
    @media(max-width:779px){
      .ui-settings.s2-tidy #settings-panel{grid-column:1/-1!important;grid-row:2!important}
    }
    @media(max-width:820px){
      .ui-settings.s2-tidy:has(#settings-advanced[open]) #settings-body{grid-template-columns:repeat(2,max-content)}
    }
    @media(max-width:779px){
      .ui-settings.s2-tidy #settings-body{grid-template-columns:repeat(2,max-content)}
    }
    @media(max-width:560px){
      .ui-settings.s2-tidy #settings-body{grid-template-columns:minmax(0,1fr)}
      .ui-settings.s2-tidy>.ui-row{grid-template-columns:minmax(0,1fr) auto}
      .ui-settings.s2-tidy>.ui-row>h2{grid-column:1/-1;grid-row:1}
      .ui-settings.s2-tidy>.ui-row>.s2-toggle{grid-column:1;grid-row:2}
      .ui-settings.s2-tidy>.ui-row>.s2-reset{grid-column:2;grid-row:2}
      .ui-settings.s2-tidy #settings-panel{grid-row:3!important}
    }
  `;
  d.head.append(style);

  // 理想の形：4〜7番は1〜3番の真下の列にそろえ、「初期値に戻す」は4列目（7番の列）の上に置く。
  // 4列が段の中に入る幅ではこの形にし、入らない幅では上の狭い幅向けの並びのままにする。
  // 開閉で1〜3番とボタンが動かないように、開いたときの列幅と4列目の位置を測って閉じている間も使う。
  d.head.append(Object.assign(d.createElement('style'), { textContent: `
    html body .ui-settings.s2-tidy.s2-aligned>.ui-row #settings-panel{grid-column:3/-1!important;grid-row:1!important}
    html body .ui-settings.s2-tidy.s2-aligned #settings-body{grid-template-columns:minmax(var(--s2-c1,0px),max-content) minmax(var(--s2-c2,0px),max-content) minmax(var(--s2-c3,0px),max-content) max-content!important}
    html body .ui-settings.s2-tidy.s2-aligned #settings-advanced[open] #settings-advanced-grid{display:contents!important}
    html body .ui-settings.s2-tidy.s2-aligned>.ui-row>.s2-reset{grid-column:3/-1!important;grid-row:1!important;justify-self:start;margin-left:var(--s2-x4,0px)!important;position:relative;z-index:2}
    /* 狭い幅（829px以下）：詳細設定を見出しの下に重ねて幅を空け、同じ4列を詰めて並べる */
    @media(max-width:829px){
      html body .ui-settings.s2-tidy.s2-aligned:has(#settings-advanced)>.ui-row{grid-template-columns:auto minmax(0,1fr)!important;column-gap:10px!important}
      html body .ui-settings.s2-tidy.s2-aligned:has(#settings-advanced)>.ui-row>.s2-toggle{grid-column:1!important;grid-row:1!important;margin-top:42px!important}
      html body .ui-settings.s2-tidy.s2-aligned:has(#settings-advanced)>.ui-row #settings-panel{grid-column:2/-1!important;grid-row:1!important}
      html body .ui-settings.s2-tidy.s2-aligned:has(#settings-advanced)>.ui-row>.s2-reset{grid-column:2/-1!important}
      html body .ui-settings.s2-tidy.s2-aligned:has(#settings-advanced) #settings-body{grid-template-columns:repeat(4,minmax(0,1fr))!important;justify-content:stretch!important;width:100%!important;gap:10px 8px!important}
      html body .ui-settings.s2-tidy.s2-aligned:has(#settings-advanced) #settings-body .setting-core{grid-template-columns:minmax(0,1fr) 20px!important;column-gap:2px!important}
      html body .ui-settings.s2-tidy.s2-aligned:has(#settings-advanced) #settings-body .setting-core>label{font-size:12px!important}
      html body .ui-settings.s2-tidy.s2-aligned:has(#settings-advanced) #settings-body .setting-core select{font-size:12px!important;padding:2px 14px 2px 4px!important}
      html body .ui-settings.s2-tidy.s2-aligned:has(#settings-advanced) #settings-body .setting-help{width:20px!important;min-width:0!important;padding:0!important}
      html body .ui-settings.s2-tidy.s2-aligned:has(#settings-advanced) #settings-body .setting-core>.setting-help{grid-column:2!important;grid-row:1!important;height:18px!important;min-height:0!important}
      html body .ui-settings.s2-tidy.s2-aligned:has(#settings-advanced) #settings-body .setting-core>:is(select,.setting-value-stepper){grid-column:1/-1!important}
      html body .ui-settings.s2-tidy.s2-aligned:has(#settings-advanced) #settings-body .setting-core>label{grid-column:1!important;font-size:11px!important;min-width:0;overflow:hidden;text-overflow:ellipsis}
    }
  ` }));
  const body = q('#settings-body');
  const reserve = () => {
    const wasOpen = advanced.open;
    ['c1', 'c2', 'c3', 'x4'].forEach((n) => body.style.removeProperty('--s2-' + n));
    reset.style.removeProperty('--s2-x4');
    section.classList.add('s2-aligned');
    advanced.open = true;
    const rects = [...body.querySelectorAll('.setting-field')].map((f) => f.getBoundingClientRect());
    const fits = rects.length >= 7 && rects[6].width > 0 && rects[6].right <= row.getBoundingClientRect().right + 0.5;
    if (fits) {
      [0, 1, 2].forEach((i) => body.style.setProperty('--s2-c' + (i + 1), Math.ceil(rects[i].width) + 'px'));
      reset.style.setProperty('--s2-x4', (rects[6].left - panel.getBoundingClientRect().left) + 'px');
    }
    advanced.open = wasOpen;
    section.classList.toggle('s2-aligned', fits);
  };
  reserve();
  w.addEventListener('resize', reserve);
  if (w.document.fonts && w.document.fonts.ready) w.document.fonts.ready.then(reserve);
}

// ③ リズムを直す（案33）：「プレビュー／テキスト」タブの左端を、下の「変換後プレビュー」列の左端にそろえ、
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

// 「記号一覧」を、「ひとことサポート」と同じ常時表示のパネルにして、その左隣（ページ下段の左）に置く（案27〜30）。
// 開閉ボタンは使わない（元のボタンは隠すだけで、作り直さない）。
function tidySupportRow(w) {
  const d = w.document;
  const panel = d.querySelector('aside.status-support-panel');
  const btn = d.querySelector('button.kai-guide-button') || d.querySelector('details.gpt-guide');
  const box = d.querySelector('.kai-guide');
  if (!panel || !btn || !box) return;
  const row = d.createElement('div');
  row.className = 's4-support-row';
  panel.before(row);
  box.hidden = false;
  btn.hidden = true;
  row.append(box, panel);
  const wrap = d.querySelector('.gpt-editor-help');
  const bottom = d.querySelector('.ui-bottom');
  // 下段は「左：記号一覧＋ひとことサポート（広く）／右：関連ツール（狭く）」にする
  if (bottom) bottom.classList.add('s4-bottom-2col');
  if (btn.tagName === 'DETAILS' && bottom && wrap) {
    // 案30（GPT改）：③の上の1行から、案27〜29と同じ「ページ下段の左」へ移す
    const card = d.createElement('section');
    card.className = 'ui s4-support-card';
    card.append(row);
    bottom.prepend(card);
    if (!wrap.children.length) wrap.remove();
  }
  const style = d.createElement('style');
  style.id = 'lab-support-row-style';
  style.textContent = `
    html body .kai-guide-button[hidden],html body details.gpt-guide[hidden]{display:none!important}
    html body .s4-support-row{display:flex;flex-wrap:wrap;align-items:flex-start;gap:10px;width:100%;box-sizing:border-box}
    html body .s4-support-row>.kai-guide{flex:1.2 1 320px;min-width:0;margin:0!important}
    html body .s4-support-row>.status-support-panel{flex:1 1 260px;min-width:0;margin:0!important}
    html body .s4-support-card #status-detail{max-height:none!important}
    html body .s4-support-card .status-support-panel .auxiliary-panel-heading{margin:0!important}
    @media(min-width:1000px){html body .ui-bottom.s4-bottom-2col{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(280px,360px)!important;gap:10px!important;align-items:start}}
  `;
  d.head.append(style);
  w.dispatchEvent(new w.Event('resize'));
}

// 「歌詞行のハイフン」（譜面の表示設定の中）：折りたたみの灰色の帯をやめ、ほかの選択欄と同じ「ラベル＋選択欄＋?」にそろえる。
// あわせて、見出し・ラベル・「?」はクリックや二重クリックで文字が選択されないようにする。
function tidyHyphenSetting(w) {
  const d = w.document;
  const menu = d.querySelector('.lab-score-panel .a10-hyphen-menu');
  if (!menu) return;
  menu.open = true;
  menu.addEventListener('toggle', () => { if (!menu.open) menu.open = true; });
  if (!menu.querySelector('.s6-hyphen-label')) {
    const label = d.createElement('div');
    label.className = 's6-hyphen-label';
    label.textContent = '歌詞行のハイフン';
    menu.prepend(label);
  }
  const style = d.createElement('style');
  style.id = 'lab-hyphen-style';
  style.textContent = `
    html body .lab-score-panel .a10-hyphen-menu{margin:8px 0 0!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important}
    html body .lab-score-panel .a10-hyphen-menu>summary{display:none!important}
    html body .lab-score-panel .s6-hyphen-label{font-weight:700;font-size:13px;margin:0 0 4px;white-space:nowrap}
    html body .lab-score-panel .a10-hyphen-panel{display:grid!important;grid-template-columns:minmax(0,1fr) 24px!important;align-items:center;gap:4px 6px!important;margin:0!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important}
    html body .lab-score-panel .a10-hyphen-choice{height:36px!important;font:400 14px system-ui,sans-serif!important;padding:2px 24px 2px 8px!important;border:1px solid var(--line,#ccc)!important;border-radius:4px!important;box-sizing:border-box}
    html body .lab-score-panel summary,html body .lab-score-panel label,html body .lab-score-panel .s6-hyphen-label,html body .lab-score-panel .a10-hyphen-hint,html body .lab-score-panel .context-help-button{-webkit-user-select:none!important;user-select:none!important}
  `;
  d.head.append(style);
}
