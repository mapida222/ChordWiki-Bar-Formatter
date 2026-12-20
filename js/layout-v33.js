// ROW-042：PC幅（700px以上）の新表示。製品の画面部品を並べ替えて、行ごとの修正と譜面を左右で見比べる。
// 変換・保存・行修正の処理は app.js が持ち、ここは配置と見た目、表示の操作だけを受け持つ。
// 全体の表示設定の「旧表示へ戻す」で従来の配置に戻せる（選択は js/layout-choice.js が読む）。
(() => {
"use strict";

const BASE = `
  .app-header{padding-block:0!important;min-height:0!important}
  .app-header .eyebrow{display:none!important}
  .app-logo img{height:34px!important;width:auto!important}
  main,.workspace{max-width:none!important;width:auto!important}
  .workspace{display:grid!important;gap:12px!important;align-content:start!important;min-height:0!important;grid-template-rows:none!important;align-items:start!important;position:static!important;grid-template-areas:none!important}
  .left-lower-stack,.right-lower-stack{display:contents!important}
  .lab-col{display:flex;flex-direction:column;gap:12px;min-width:0}
  .lab-m{position:relative!important;inset:auto!important;width:auto!important;margin:0!important;min-width:0!important;transform:none!important;grid-area:auto!important}
  .frame-resize-edge,.frame-resize-corner,.column-resize-edge{display:none!important}
  .lab-col>*{flex-shrink:0;max-width:none!important;align-self:stretch!important;justify-self:stretch!important}
  #settings-panel{height:auto!important;min-height:0!important}
  .input-card{left:0!important;width:100%!important;box-sizing:border-box}
  .lab-pair{position:relative;min-width:0}
  .lab-pair .correction-card{position:absolute!important;left:0!important;top:39px!important;width:196px!important;height:var(--h-out)!important;margin:0!important;transform:none!important;z-index:3}
  .lab-pair .correction-card #correction-shell{height:100%!important;min-height:0!important}
  .lab-pair .output-card{height:auto!important}
  #output-shell{height:var(--h-out)!important;min-height:0!important}
  #input-shell{height:var(--h-in)!important;min-height:0!important}
  #final-output-shell{height:var(--h-fin)!important;min-height:0!important;overflow:auto}
  .lab-wide #settings-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}
`;

const addStyle = (d, css) => {
  const s = d.createElement('style');
  s.textContent = css;
  d.head.append(s);
};

// 4案に共通の改良：記号一覧を③の中で開く、①を閉じたら曲名と行数、960pxの折れ
function common(w) {
  const d = w.document;
  const q = (s) => d.querySelector(s);
  const bar = q('.lab-bar');
  const s3 = bar.closest('.ui');
  const top = s3.querySelector('.lab-top');

  let guideButton = q('.gpt-guide>summary') ? null : d.createElement('button');
  if (guideButton) {
    const guide = q('.correction-input-guide');
    const box = Object.assign(d.createElement('div'), { className: 'kai-guide', hidden: true });
    box.append(guide);
    s3.insertBefore(box, bar);
    Object.assign(guideButton, { type: 'button', className: 'kai-guide-button', textContent: '記号一覧 ▼' });
    guideButton.setAttribute('aria-expanded', 'false');
    guideButton.onclick = () => {
      box.hidden = !box.hidden;
      guideButton.textContent = box.hidden ? '記号一覧 ▼' : '記号一覧 ▲';
      guideButton.setAttribute('aria-expanded', String(!box.hidden));
      w.dispatchEvent(new w.Event('resize'));
    };
    (top.querySelector('.lab-group') || top).prepend(guideButton);
    d.querySelectorAll('.ui-bottom>.ui').forEach((el) => { if (!el.children.length) el.remove(); });
  }

  const input = q('.input-card');
  const s1 = input.closest('.ui');
  if (!s1.querySelector('.gpt-source-summary')) {
    const toggle = s1.querySelector('.ui-fixed');
    const source = q('#input-text');
    const summary = Object.assign(d.createElement('span'), { className: 'kai-summary' });
    toggle.after(summary);
    const sync = () => {
      const v = source.value;
      const title = v.match(/^\{title:\s*([^}\r\n]+)\}/mi)?.[1];
      summary.hidden = !input.classList.contains('ui-off');
      summary.textContent = v.trim() ? `${title || '入力済み'} ・ ${v.split(/\r?\n/).length}行` : '未入力';
    };
    source.addEventListener('input', sync);
    new w.MutationObserver(sync).observe(input, { attributes: true, attributeFilter: ['class'] });
    sync();
  }

  addStyle(d, `
    .app-header .header-actions button,.app-header .header-actions summary{white-space:nowrap!important}
    .kai-summary{font-size:13px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
    .kai-summary[hidden],.kai-guide[hidden]{display:none!important}
    .kai-guide .guide-quick-list{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px!important;max-height:none!important}
    .kai-guide .guide-item>summary{width:100%!important;justify-content:flex-start}
    .kai-guide .correction-input-guide{margin:0!important}
    .lab-bar{flex-wrap:wrap}
    @media (max-width:999px){
      .ui-settings>.ui-row{flex-wrap:wrap!important}
      .ui-settings #settings-panel{order:3;flex:1 1 100%!important}
      .ui-settings #settings-reset{margin-left:auto}
      .ui-settings .ui-row #settings-shell{grid-template-columns:repeat(3,minmax(0,1fr))!important}
    }
    @media (max-width:1100px){
      .lab-bar{column-gap:4px!important}
      .ui .lab-bar button{padding-left:8px!important;padding-right:8px!important;min-width:0!important;font-size:13px!important}
      .ui .lab-bar button.lab-refresh{width:auto!important;margin-right:0!important}
      .ui .lab-bar .ui-tabs button{min-width:84px!important}
      .lab-top{flex-wrap:wrap;row-gap:6px}
      .lab-top .preview-controls{gap:4px 6px;min-width:0}
    }
  `);
}

function switchFrame(w) {
  const d = w.document;
  const card = d.querySelector('.output-card');
  const out = d.querySelector('#output-text');
  const corr = d.querySelector('#correction-text');
  const preview = d.querySelector('#final-score-preview');
  const ROW = 44;
  const style = d.createElement('style');
  style.textContent = `
    #correction-text,#correction-highlight,#correction-lines,#correction-lines>span,#correction-modes,#output-text,#output-highlight,#output-lines,#output-lines>span{line-height:${ROW}px!important}
    #correction-modes>.correction-mode-row,#correction-grid>.correction-grid-row,.a10-output-rows>span,#correction-lines>span,#output-lines>span{height:${ROW}px!important}
    .lab-rows{position:absolute;z-index:30;overflow:auto;background:#fff;box-sizing:border-box;padding-top:14px}
    .lab-rows.lab-hide{display:none}
    .lab-body{height:${ROW}px!important;min-height:0!important;max-height:none!important;overflow:visible!important;white-space:nowrap;width:max-content;min-width:100%;box-sizing:border-box;padding:0 2em!important;border:0!important;background:transparent!important;border-bottom:1px solid #edf1f6!important;display:flex;flex-direction:column;justify-content:flex-end}
    .lab-body.lab-current{background:#fff6c2!important}
    .lab-body>*{min-width:0!important;margin:0!important}
    .lab-rows.lab-measure .lab-body>*{width:max-content!important}
    .lab-switch-button{border:0;border-radius:6px;padding:5px 0;width:190px;background:#17324d;color:#fff;cursor:pointer;white-space:nowrap}
  `;
  d.head.append(style);
  const list = d.createElement('div');
  list.className = 'lab-rows';
  const tail = d.createElement('div');
  card.append(list);
  let current = -1;
  // 一番長い行の幅を測る（曲名などの中央ぞろえに使う）
  const center = () => {
    list.classList.add('lab-measure');
    const lines = [...list.querySelectorAll('.lab-body>*')];
    const widths = lines.map((line) => line.offsetWidth);
    list.classList.remove('lab-measure');
    const width = Math.max(0, ...widths);
    if (!width) return;
    const margin = 2 * parseFloat(w.getComputedStyle(list.querySelector('.lab-body')).paddingLeft);
    // 文字の大きさは変えない。曲名などは見えている幅の中で中央ぞろえにし、入りきらない行は横に送って読む
    const room = list.clientWidth - margin;
    lines.forEach((line, i) => {
      line.style.width = `${room > 0 && widths[i] > room ? widths[i] : Math.min(width, room > 0 ? room : width)}px`;
    });
  };
  const place = () => {
    const c = card.getBoundingClientRect();
    const r = out.getBoundingClientRect();
    Object.assign(list.style, { left: `${r.left - c.left - card.clientLeft}px`, top: `${r.top - c.top - card.clientTop}px`, width: `${r.width}px`, height: `${r.height}px` });
    center();
    // テキスト側と同じ量までスクロールできるようにする
    // 末尾に余白を1行足し、最後の行まで余裕を持って送れるようにする
    tail.style.height = `${Math.max(0, out.scrollHeight - 14 - preview.children.length * ROW) + ROW}px`;
    // 修正値の欄の送れる量をプレビューと同じにする（違うと下へ行くほど行がずれる）
    const base = parseFloat(w.getComputedStyle(corr).paddingBottom) - (corr.labExtra || 0);
    const extra = Math.max(0, (list.scrollHeight - list.clientHeight) - (corr.scrollHeight - (corr.labExtra || 0) - corr.clientHeight));
    if (extra !== (corr.labExtra || 0)) { corr.labExtra = extra; corr.style.setProperty('padding-bottom', `${base + extra}px`, 'important'); }
    follow();
  };
  const draw = () => {
    const lines = [...preview.children].map((line, i) => {
      const row = d.createElement('div');
      row.className = 'lab-body chordwiki-preview' + (i === current ? ' lab-current' : '');
      row.append(line.cloneNode(true));
      return row;
    });
    list.replaceChildren(...lines, tail);
    place();
  };
  // 修正値の欄を基準にして、同じ量だけ送る
  const follow = () => { if (Math.abs(list.scrollTop - corr.scrollTop) > 1) list.scrollTop = corr.scrollTop; };
  out.addEventListener('scroll', follow);
  corr.addEventListener('scroll', () => w.requestAnimationFrame(follow));
  list.addEventListener('scroll', () => {
    if (Math.abs(corr.scrollTop - list.scrollTop) <= 1) return;
    corr.scrollTop = list.scrollTop;
    corr.dispatchEvent(new w.Event('scroll'));
  });
  const mark = () => {
    current = corr.value.slice(0, corr.selectionStart).split('\n').length - 1;
    [...list.children].forEach((row, i) => row.classList.toggle('lab-current', i === current));
  };
  for (const ev of ['click', 'keyup', 'input']) corr.addEventListener(ev, mark);
  // キー入力で下の端の行へ移った時は、その下の1行も見えるところまで送る（クリックでは動かさない）
  const keepRowBelow = () => w.requestAnimationFrame(() => {
    if (d.activeElement !== corr) return;
    const line = corr.value.slice(0, corr.selectionStart).split('\n').length - 1;
    const need = 14 + (line + 2) * ROW - corr.clientHeight;
    if (corr.scrollTop >= need - 1) return;
    corr.scrollTop = need;
    corr.dispatchEvent(new w.Event('scroll'));
  });
  for (const ev of ['keyup', 'input', 'compositionend']) corr.addEventListener(ev, keepRowBelow);
  // 入力で次の行へ自動で移った時も下線が追いかけるようにする
  d.addEventListener('selectionchange', () => { if (d.activeElement === corr) mark(); });
  const button = d.createElement('button');
  button.type = 'button';
  button.className = 'lab-switch-button';
  const label = () => { button.textContent = list.classList.contains('lab-hide') ? 'プレビュー表示に切替' : 'テキスト表示に切替'; };
  button.onclick = () => { list.classList.toggle('lab-hide'); label(); draw(); };
  (card.querySelector('.editor-heading .editor-tools') || card.querySelector('.editor-heading')).prepend(button);
  new w.MutationObserver(draw).observe(preview, { childList: true });
  w.addEventListener('resize', () => w.requestAnimationFrame(place));
  new w.ResizeObserver(place).observe(card);
  label();
  w.dispatchEvent(new w.Event('resize'));
  w.requestAnimationFrame(draw);
}

// 案17：05をなくして03を全幅に。設定は上の帯、記号は右の引き出し、05の操作は03の上へ移す

function layout19(w, keepHeader = false) {
  const d = w.document;
  const q = (x) => d.querySelector(x);
  const make = (tag, cls, ...kids) => { const e = d.createElement(tag); e.className = cls; e.append(...kids.filter(Boolean)); return e; };
  const text = (tag, t, cls = '') => Object.assign(d.createElement(tag), { textContent: t, className: cls });
  const button = (label, fn, cls = '') => Object.assign(d.createElement('button'), { type: 'button', textContent: label, onclick: fn, className: cls });
  const resize = () => w.dispatchEvent(new w.Event('resize'));
  const style = d.createElement('style');
  style.textContent = BASE + `
    :root{--ui-line:#e4e4e7;--ui-ink:#18181b;--ui-sub:#71717a;--ui-soft:#f4f4f5}
    .app-header{flex-wrap:wrap!important;gap:8px 12px!important;height:auto!important;align-items:center!important}
    .app-header .header-actions{display:flex!important;flex-direction:row!important;flex-wrap:wrap!important;gap:8px!important;justify-content:flex-end;width:auto!important;flex:1 1 320px!important;margin-left:auto}
    .header-notice{width:250px!important;max-width:100%}
    .workspace{grid-template-columns:minmax(0,1fr)!important;gap:10px!important;--h-in:170px;--h-out:max(380px,calc(100vh - 330px))}
    .app-header button,.app-header summary.help-open-button,.ui button,.ui summary,.ui select,.ui a.realtime-editor-open{
      height:36px!important;min-height:36px!important;box-sizing:border-box;border:1px solid var(--ui-line)!important;border-radius:6px!important;background:#fff!important;color:var(--ui-ink)!important;font:500 14px/1 system-ui,sans-serif!important;padding:0 12px!important;width:auto!important;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;cursor:pointer;flex:none}
    .ui button:hover,.ui summary:hover{background:var(--ui-soft)!important}
    .ui button:focus-visible,.ui select:focus-visible{outline:2px solid #a1a1aa!important;outline-offset:2px}
    .ui{border:1px solid var(--ui-line);border-radius:10px;background:#fff;padding:8px 10px;display:flex;flex-direction:column;gap:8px;min-width:0;position:relative}
    .ui-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0}
    .ui-row h2{margin:0;font:700 16px system-ui,sans-serif;color:var(--ui-ink);min-width:9.5em}
    .ui-right{margin-left:auto!important}
    .ui button.ui-fixed{min-width:150px!important}
    .ui button.ui-primary{background:var(--ui-ink)!important;color:#fff!important}
    .ui .context-help-button{width:24px!important;height:24px!important;min-height:24px!important;border-radius:50%!important;padding:0!important}
    .ui .input-card>.editor-heading,.ui .output-card>.editor-heading,.ui #settings-panel>:not(#settings-shell),.ui-off{display:none!important}
    .ui .input-card::before,.ui .input-card::after,.ui .output-card::before,.ui .output-card::after{display:none!important}
    .ui .lab-pair .correction-card{top:0!important}
    .ui .preview-controls{display:flex!important;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0!important}
    .ui #preview-key-settings{display:none!important}
    .ui-settings #settings-panel{flex:1 1 420px;border:0!important;box-shadow:none!important;background:transparent!important;padding:0!important;margin:0!important;min-height:0!important;height:auto!important}
    .ui-settings #settings-shell{display:flex!important;flex-direction:row!important;flex-wrap:wrap;align-items:center;gap:6px 16px;margin:0!important;padding:0!important;height:auto!important;max-height:none!important}
    .ui-settings #settings-advanced-grid{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr))!important;gap:6px 16px!important;width:100%}
    .ui-settings #settings-panel{max-height:none!important}
    .ui-settings #settings-shell>:not(#settings-body){display:none!important}
    .ui-settings #settings-body,.ui-settings #settings-body>div{display:contents!important}
    .ui-settings #settings-grid{display:flex!important;flex-wrap:wrap;gap:4px 16px;width:auto!important}
    .ui-settings #settings-advanced{border:0!important;padding:0!important;margin:0!important}
    .ui-settings #settings-advanced[open]{display:contents!important}
    .ui-settings #settings-advanced[open]::details-content{display:contents}
    .ui-settings #settings-advanced-grid{flex:0 0 100%}
    .ui-tabs{display:inline-flex;background:var(--ui-soft);border-radius:10px;padding:4px;gap:4px}
    .ui .ui-tabs button{height:44px!important;min-width:150px!important;font-size:16px!important;font-weight:700!important;border:0!important;background:transparent!important;color:var(--ui-sub)!important}
    .ui .ui-tabs button[aria-pressed=true]{background:#fff!important;color:var(--ui-ink)!important;box-shadow:0 1px 4px #0003!important}
    .ui .correction-history-actions{display:flex!important;flex-wrap:wrap;gap:6px!important;width:auto!important;position:static!important}
    .lab-switch-button{display:none!important}
    .ui-over{position:absolute;left:0;right:0;z-index:70;background:#fff;border:1px solid var(--ui-line);border-radius:10px;box-shadow:0 12px 32px #0003;padding:14px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:12px;max-height:65vh;overflow:auto}
    .ui-over section{border:1px solid var(--ui-line);border-radius:8px;padding:10px;display:flex;flex-direction:column;gap:8px;align-items:flex-start;min-width:0}
    .ui-over h3{margin:0;font:700 14px system-ui,sans-serif}
    .ui-over p{margin:0;font:12px system-ui,sans-serif;color:var(--ui-sub)}
    .ui-over details{width:100%;position:static!important}
    .ui-over section>details>summary{display:none!important}
    .ui-over section>details>*{position:static!important;width:auto!important;box-shadow:none!important;border:0!important;padding:0!important}
    .ui-over .a10-filter{display:flex!important;flex-wrap:wrap;gap:6px;position:static!important}
    #copy-output::after{content:'移調前をコピー';margin-left:6px}
    #paste-input::after{content:'貼り付け';margin-left:6px}
    .ui-bottom{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:10px;align-items:start}
    .ui-bottom .guide-quick-list{max-height:none!important}
    .ui-bottom .guide-item>summary{width:100%!important;height:auto!important;min-height:32px!important;justify-content:flex-start;gap:8px;white-space:normal}
  `;
  // 案20：上部は現在のまま（見出しと2段のボタン）。ロゴだけ少し小さくする
  if (keepHeader) {
    style.textContent = style.textContent
      .replace('.app-header button,.app-header summary.help-open-button,', '')
      .replace(/^ *\.(app-header|app-logo|header-notice)\b.*\n/gm, '')
      .replace('calc(100vh - 330px)', 'calc(100vh - 380px)')
      + '.app-logo{width:min(360px,42vw)!important}.app-header .eyebrow{font-size:clamp(.78rem,1.15vw,1.08rem)!important;white-space:normal!important}';
  }
  d.head.append(style);

  const input = q('.input-card');
  const panel = q('#settings-panel');
  const output = q('.output-card');
  const correction = q('.correction-card');
  const final = q('.final-card');
  const guide = q('.correction-input-guide');
  const support = q('.status-support-panel');
  const community = q('.community-panel');
  [input, panel, output, correction, final, guide, support, community].forEach((e) => e.classList.add('lab-m'));
  const pair = make('div', 'lab-pair', output, correction);
  const ws = q('.workspace');

  // ① 貼り付け
  const inputTools = input.querySelector('.editor-heading .editor-tools');
  const toggle = button('入力を閉じる ▲', () => {
    const off = input.classList.toggle('ui-off');
    toggle.textContent = off ? '入力を開く ▼' : '入力を閉じる ▲';
    inputTools.classList.toggle('ui-off', off);
    resize();
  }, 'ui-fixed');
  inputTools.classList.add('ui-row', 'ui-right');
  const s1 = make('section', 'ui', make('div', 'ui-row', text('h2', '① 貼り付け'), toggle, inputTools), input);

  // ② 設定
  const s2 = make('section', 'ui ui-settings', make('div', 'ui-row', text('h2', '② 設定'), panel));

  // ③ リズムを直す
  const controls = final.querySelector('.preview-controls');
  const copy = final.querySelector('#copy-final-output');
  copy.textContent = '完成テキストをコピー';
  copy.classList.add('ui-primary', 'ui-right');
  const open = q('#open-realtime-editor');
  const headRow = make('div', 'ui-row', text('h2', '③ リズムを直す'), controls, copy, open);
  const tabs = make('div', 'ui-tabs');
  const toolRow = make('div', 'ui-row', tabs);
  const s3 = make('section', 'ui', headRow, toolRow, pair);

  const bottom = make('div', 'ui-bottom', ...[guide, support, community].map((e) => make('section', 'ui', e)));
  final.classList.add('ui-off');
  ws.replaceChildren(s1, s2, s3, bottom, final);
  q('.lab-drawer')?.remove();

  switchFrame(w);
  const hidden = q('.lab-switch-button');
  const list = q('.lab-rows');
  hidden.remove();
  const sync = () => [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === (list.classList.contains('lab-hide') ? 1 : 0))));
  ['プレビュー', 'テキスト'].forEach((label, i) => tabs.append(button(label, () => { if (list.classList.contains('lab-hide') !== (i === 1)) hidden.onclick(); sync(); })));
  sync();

  // プレビューだけを別のウィンドウに出す。修正値を直すと別窓も書き換わる
  const preview = final.querySelector('#final-score-preview');
  let popup = null;
  const paint = () => {
    if (!popup || popup.closed) return;
    const y = popup.scrollY;
    popup.document.body.replaceChildren(popup.document.importNode(preview, true));
    pd.documentElement.dataset.theme = d.documentElement.dataset.theme;
    popup.scrollTo(0, y);
  };
  const popButton = button('別窓で表示 ⧉', () => {
    popup = w.open('', 'cbf-preview', 'width=760,height=900');
    if (!popup) { popButton.textContent = '別窓が開けませんでした'; return; }
    const pd = popup.document;
    pd.title = '譜面プレビュー';
    pd.documentElement.lang = 'ja';
    pd.head.replaceChildren(...[...d.querySelectorAll('link[rel="stylesheet"],style')].filter((n) => n !== style).map((n) => {
      const copy = pd.importNode(n, true);
      if (n.href) copy.href = n.href;
      return copy;
    }));
    const own = pd.createElement('style');
    own.textContent = 'html,body{height:auto!important;overflow:auto!important;background:#fff!important;margin:0}body{padding:16px!important}#final-score-preview{display:block!important;height:auto!important;max-height:none!important;overflow:visible!important;border:0!important}';
    pd.head.append(own);
    paint();
    popup.focus();
  });
  new w.MutationObserver(paint).observe(preview, { childList: true });
  toolRow.append(popButton);

  // この行を更新・戻る・進むはタブの行へ
  const history = d.querySelector('.correction-history-actions') || d.querySelector('#correction-undo')?.parentElement;
  const more = history?.querySelector('details') || output.querySelector('.editor-heading .editor-tools details');
  if (history) toolRow.append(history);
  else ['#correction-undo', '#correction-redo', '#correction-refresh-line'].forEach((id) => q(id) && toolRow.append(q(id)));

  // 「その他」は残りの機能を一覧で出す
  const over = make('div', 'ui-over ui-off');
  const card = (title, note, ...nodes) => make('section', '', text('h3', title), text('p', note), ...nodes);
  const reset = panel.querySelector('#settings-reset');
  if (reset) { reset.hidden = false; reset.style.display = 'inline-flex'; }
  if (more) more.open = true;
  over.append(...[
    more && card('行修正の詳しい操作', '変換後の文章から行修正を作り直す、歌詞行のハイフンの扱いを変える', more),
    card('コピー', '移調する前の変換結果をコピーします', q('#copy-output')),
    q('.a10-filter') && card('表示の絞り込み', '全部の行か、直接直した行・確認が必要な行だけを見る', q('.a10-filter')),
    reset && card('設定', '②の数字を最初の値に戻します', reset),
    card('使い方', '画面の説明を開きます', button('ヘルプ・使い方を開く', () => q('#help-open').click())),
  ].filter(Boolean));
  const moreButton = button('その他 ▼', () => {
    const off = over.classList.toggle('ui-off');
    moreButton.textContent = off ? 'その他 ▼' : 'その他を閉じる ▲';
    if (more) more.open = true;
    over.style.top = `${toolRow.offsetTop + toolRow.offsetHeight + 4}px`;
    if (more) w.setTimeout(() => { more.open = true; }, 0);
  }, 'ui-fixed ui-right');
  toolRow.append(moreButton);
  s3.append(over);
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !over.classList.contains('ui-off')) moreButton.click(); });
  resize();
}

// 案21：見出しは上ぞろえ、③は指定の2段、切り替えは下の枠につながるタブ、別窓は画面に出ていない側
function layout21(w) {
  layout19(w, true);
  const d = w.document;
  const q = (x) => d.querySelector(x);
  const style = d.createElement('style');
  style.textContent = `
    .app-header .eyebrow{padding-left:0!important}
    .ui-row h2{align-self:flex-start;line-height:36px}
    .ui-settings>.ui-row{flex-wrap:nowrap;align-items:flex-start}
    .ui .lab-top{align-items:center}
    .lab-group{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}
    .ui .lab-bar{flex-wrap:wrap-reverse;gap:0 8px;align-items:flex-start;margin-bottom:-8px;position:relative;z-index:40}
    .ui .lab-bar>*{margin-bottom:6px}
    .ui button.lab-refresh{width:196px!important;margin-right:-8px}
    .ui .lab-bar .ui-tabs{margin-bottom:0;background:none;padding:0;border-radius:0;gap:2px}
    .ui .lab-bar .ui-tabs button{height:44px!important;border:1px solid var(--line-strong,#c8d3df)!important;border-bottom:0!important;border-radius:10px 10px 0 0!important;background:var(--ui-soft)!important;box-shadow:none!important}
    .ui .lab-bar .ui-tabs button[aria-pressed=true]{background:var(--lab-head)!important;color:var(--ui-ink)!important}
    .ui button.lab-pop{min-width:190px!important}
    .app-header .header-actions{position:relative}
    .app-header .header-actions>.font-panel{top:calc(100% + 6px)!important;right:0!important;z-index:80}
    .app-header .header-actions>.font-panel button{height:30px!important;min-height:30px!important}
    #display-settings-toggle::before{content:'全体の'}
    .lab-score{position:relative;display:inline-flex}
    .lab-score-panel{position:absolute;top:calc(100% + 6px);right:0;z-index:80;width:320px;max-width:90vw;background:#fff;border:1px solid var(--ui-line);border-radius:10px;box-shadow:0 12px 32px #0003;padding:12px;display:flex;flex-direction:column;gap:10px;align-items:flex-start}
    .lab-score-panel[hidden]{display:none}
    .ui .lab-score-panel label,.ui .lab-score-panel .diff-legend{display:flex;align-items:center;gap:8px;margin:0;font:14px system-ui,sans-serif}
    .ui .lab-score-panel .a10-hyphen-menu{width:100%;position:static}
    .ui .lab-score-panel .a10-hyphen-menu>summary{width:100%!important;justify-content:flex-start}
    .ui .lab-score-panel .a10-hyphen-panel{position:static!important;width:auto!important;box-shadow:none!important;border:0!important;padding:8px 0 0!important}
  `;
  d.head.append(style);

  const s3 = q('#correction-undo').closest('section.ui');
  const [top, bar] = s3.querySelectorAll(':scope > .ui-row');
  top.classList.add('lab-top');
  bar.classList.add('lab-bar');
  const tabs = bar.querySelector('.ui-tabs');
  const buttons = [...bar.querySelectorAll('button')];
  const more = buttons.find((b) => b.textContent.startsWith('その他'));
  buttons.find((b) => b.textContent.startsWith('別窓')).remove();

  // 上の段：移調・貫通 … その他・譜面の表示設定・リアルタイムエディター
  // 全体の表示設定は右上に残し、譜面の表示設定（差分背景・小節線のカッコ・自動追加・歌詞行のハイフン）は③にまとめる
  const copy = q('#copy-final-output');
  const open = q('#open-realtime-editor');
  q('.header-actions').append(q('.font-panel'));
  const score = d.createElement('span');
  score.className = 'lab-score';
  const scorePanel = d.createElement('div');
  scorePanel.className = 'lab-score-panel';
  scorePanel.hidden = true;
  scorePanel.append(...['.output-diff-setting', '.output-bar-setting', '.diff-legend', '.a10-hyphen-menu'].map(q).filter(Boolean));
  const legend = scorePanel.querySelector('.diff-legend');
  if (legend) legend.hidden = false;
  d.querySelector('.a10-update-items .a10-menu-section')?.remove();
  const rebuild = [...d.querySelectorAll('.ui-over section')].find((x) => x.querySelector('.a10-update-menu'));
  if (rebuild) rebuild.querySelector('p').textContent = '変換後の文章から行修正を作り直す';
  // 製品側は外をクリックするとこのメニューを閉じるので、一覧の中では開いたままにする
  const menu = d.querySelector('.ui-over .a10-update-menu');
  menu?.addEventListener('toggle', () => { if (!menu.open) menu.open = true; });
  const keys = d.createElement('section');
  keys.append(Object.assign(d.createElement('h3'), { textContent: 'キー' }), Object.assign(d.createElement('p'), { textContent: '移調で使う音名を細かく決めます' }), q('#preview-key-settings'));
  q('.ui-over').append(keys);
  const scoreButton = Object.assign(d.createElement('button'), { type: 'button', textContent: '譜面の表示設定▼' });
  const setScore = (on) => { scorePanel.hidden = !on; scoreButton.textContent = `譜面の表示設定${on ? '▲' : '▼'}`; scoreButton.setAttribute('aria-expanded', String(on)); };
  setScore(false);
  scoreButton.onclick = () => setScore(scorePanel.hidden);
  d.addEventListener('click', (e) => { if (!score.contains(e.target)) setScore(false); });
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape') setScore(false); });
  score.append(scoreButton, scorePanel);
  more.classList.remove('ui-right');
  const group = d.createElement('span');
  group.className = 'lab-group ui-right';
  group.append(more, score, open);
  top.append(group);

  // 下の段：この行を更新｜タブ｜戻る・進む … 別窓・コピー
  const refresh = q('#correction-refresh-line');
  refresh.classList.add('lab-refresh');
  copy.classList.remove('ui-right');
  copy.title = '完成テキストをコピー';
  copy.textContent = 'コピー';

  const list = q('.lab-rows');
  const preview = q('#final-score-preview');
  const code = q('#output-highlight');
  const headLabel = q('.output-column-headings span:last-child');
  s3.style.setProperty('--lab-head', w.getComputedStyle(headLabel.parentElement).backgroundColor);
  const textShown = () => list.classList.contains('lab-hide');

  let popup = null;
  let kind = '';
  const paint = () => {
    if (!popup || popup.closed) return;
    const pd = popup.document;
    const y = popup.scrollY;
    if (kind === 'preview') pd.body.replaceChildren(pd.importNode(preview, true));
    else {
      const pre = pd.createElement('pre');
      pre.className = 'editor-highlight lab-code';
      if (code.textContent) pre.innerHTML = code.innerHTML;
      else pre.textContent = q('#output-text').value;
      pd.body.replaceChildren(pre);
    }
    pd.documentElement.dataset.theme = d.documentElement.dataset.theme;
    popup.scrollTo(0, y);
  };
  const pop = Object.assign(d.createElement('button'), { type: 'button', className: 'lab-pop ui-right' });
  pop.onclick = () => {
    kind = textShown() ? 'preview' : 'text';
    popup = w.open('', 'cbf-other', 'width=760,height=900');
    if (!popup) { pop.textContent = '別窓が開けませんでした'; return; }
    const pd = popup.document;
    pd.documentElement.lang = 'ja';
    pd.documentElement.className = d.documentElement.className;
    pd.head.replaceChildren(...[...d.querySelectorAll('link[rel="stylesheet"]')].map((n) => Object.assign(pd.createElement('link'), { rel: 'stylesheet', href: n.href })));
    const own = pd.createElement('style');
    own.textContent = 'html,body{height:auto!important;overflow:auto!important;background:#fff!important;margin:0}body{padding:16px!important}#final-score-preview{display:block!important;height:auto!important;max-height:none!important;overflow:visible!important;border:0!important}pre.lab-code{position:static!important;display:block!important;visibility:visible!important;width:auto!important;height:auto!important;overflow:visible!important;margin:0;padding:0!important;line-height:1.9!important;font-size:14px}html[data-theme=dark],html[data-theme=dark] body{background:#1b1e18!important;color:#f2f0e8!important;color-scheme:dark}';
    pd.head.append(own);
    pd.title = kind === 'preview' ? '譜面プレビュー' : '変換後テキスト';
    paint();
    popup.focus();
  };
  const label = () => {
    pop.textContent = textShown() ? 'プレビューを別窓 ⧉' : 'テキストを別窓 ⧉';
    headLabel.textContent = textShown() ? '変換後テキスト' : '変換後プレビュー';
  };
  new w.MutationObserver(() => { if (popup && !popup.closed) popup.document.documentElement.dataset.theme = d.documentElement.dataset.theme; }).observe(d.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new w.MutationObserver(label).observe(list, { attributes: true, attributeFilter: ['class'] });
  new w.MutationObserver(paint).observe(preview, { childList: true });
  new w.MutationObserver(paint).observe(code, { childList: true, subtree: true });
  label();

  const history = bar.querySelector('.correction-history-actions');
  bar.replaceChildren(refresh, tabs, history, pop, copy);

  // 詳細設定の長い項目名は短くする（全文はマウスを乗せると出る）
  const short = { '端数があるときの歌詞位置': '端数の歌詞', '長い拍の歌詞配置': '長い拍の歌詞' };
  d.querySelectorAll('#settings-advanced-grid label').forEach((l) => {
    const t = l.lastChild;
    const full = t.textContent.trim();
    const next = short[full] || (full.startsWith('コードなし小節') ? '無コード小節' : full.startsWith('1文字小節') ? '1文字小節' : '');
    if (!next) return;
    l.title = `${full}：${l.title}`;
    t.textContent = next;
  });
  w.dispatchEvent(new w.Event('resize'));
}

// 案22：「その他」をやめて、中身を③の見出しから枠までの間に役割ごとに並べる
function layout22(w) {
  layout21(w);
  const d = w.document;
  const q = (x) => d.querySelector(x);
  const style = d.createElement('style');
  style.textContent = `
    .ui .lab-tools{padding-left:196px}
    .ui .lab-tools>b{font:600 13px system-ui,sans-serif;color:var(--ui-sub)}
    .ui .lab-tools .a10-filter{display:flex!important;gap:6px;position:static!important;margin:0!important}
    .ui .a10-filter button[aria-pressed=true]{border-color:var(--ui-ink)!important;background:var(--ui-soft)!important}
    .ui #copy-output .copy-icon{display:none}
    .ui #copy-output::after{margin:0}
    @media (max-width:899px){.ui .lab-tools{padding-left:0}}
  `;
  d.head.append(style);

  const s3 = q('.lab-bar').closest('section');
  const bar = q('.lab-bar');
  const pop = q('.lab-pop');

  // 行を直す操作は「この行を更新」の段へ
  const rebuild = q('.correction-rebuild-button');
  rebuild.title = q('.output-edit-guidance')?.textContent.trim() || '';
  bar.insertBefore(rebuild, pop);
  // コピーは右端にまとめる
  bar.insertBefore(q('#copy-output'), q('#copy-final-output'));
  // キー詳細は移調・音名の隣
  const controls = q('.preview-controls');
  controls.insertBefore(q('#preview-key-settings'), controls.querySelector('.final-bar-setting'));

  const reset = q('#settings-reset');
  reset.textContent = '②を初期値に戻す';
  reset.classList.add('ui-right');
  const help = Object.assign(d.createElement('button'), { type: 'button', textContent: 'ヘルプ・使い方', onclick: (e) => { e.stopPropagation(); q('#help-open').click(); } });
  const tools = d.createElement('div');
  tools.className = 'ui-row lab-tools';
  tools.append(Object.assign(d.createElement('b'), { textContent: '表示する行' }), q('.a10-filter'), reset, help);
  s3.insertBefore(tools, bar);

  [...s3.querySelectorAll('.lab-group button')].find((b) => b.textContent.startsWith('その他')).remove();
  q('.ui-over').remove();
  addIcons(w, pop);
  w.dispatchEvent(new w.Event('resize'));
}

// shadcn/ui と同じ lucide の線アイコン。CSSで描くので、製品側が文字を書き換えても消えない
function addIcons(w, pop) {
  const d = w.document;
  const icons = {
    '#correction-refresh-line': '<path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M8 16H3v5"/>',
    '.correction-rebuild-button': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.7 2.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    '#correction-undo': '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    '#correction-redo': '<path d="m15 14 5-5-5-5"/><path d="M20 9H9.500a5.5 5.5 0 0 0 0 11H13"/>',
    '.lab-pop': '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    '#copy-output': '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.100 0-2-.9-2-2V4c0-1.100.9-2 2-2h10c1.100 0 2 .9 2 2"/>',
    '#copy-final-output': '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.100 0-2-.9-2-2V4c0-1.100.9-2 2-2h10c1.100 0 2 .9 2 2"/>',
    '#paste-input': '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    '#preview-key-settings': '<circle cx="8" cy="18" r="4"/><path d="M12 18V2l7 4"/>',
    '.lab-score>button': '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
    '#settings-reset': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.7 2.7L3 8"/><path d="M3 3v5h5"/>',
    '.lab-tools>button:last-child': '<circle cx="12" cy="12" r="10"/><path d="M9.100 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    '#open-realtime-editor': '<path d="M12 20h9"/><path d="M16.500 3.500a2.100 2.100 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  };
  const url = (p) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`)}")`;
  const style = d.createElement('style');
  style.textContent = Object.entries(icons).map(([sel, p]) => `.ui ${sel}::before{content:''!important;display:inline-block!important;position:static!important;flex:none;width:16px!important;height:16px!important;margin:0 6px 0 0;border:0!important;background:currentColor!important;-webkit-mask:${url(p)} center/contain no-repeat;mask:${url(p)} center/contain no-repeat}`).join('')
    + '.ui #correction-undo,.ui #correction-redo{font-size:0!important;min-width:40px!important}.ui #correction-undo::before,.ui #correction-redo::before{margin:0}'
    + '.ui #copy-output .copy-icon,.ui #copy-final-output .copy-icon,.ui #paste-input span,.ui #paste-input svg{display:none!important}.ui #paste-input::after{margin:0!important}';
  d.head.append(style);
  // 文字の記号（↻や⧉）はアイコンと重なるので取る
  const strip = (e) => {
    if (!e) return;
    const clean = () => { const t = e.textContent.replace(/^[↻↶↷]\s*|\s*⧉$/g, ''); if (t !== e.textContent) e.textContent = t; };
    clean();
    new w.MutationObserver(clean).observe(e, { childList: true, characterData: true, subtree: true });
  };
  ['#correction-refresh-line', '.correction-rebuild-button'].forEach((x) => strip(d.querySelector(x)));
  strip(pop);
}

// 案23：初期値に戻すは②へ。絞り込みと重複ヘルプは外し、大事な2つは③の枠の下に左右で置く
function layout23(w) {
  layout22(w);
  const d = w.document;
  const q = (x) => d.querySelector(x);
  const style = d.createElement('style');
  style.textContent = `
    .lab-under{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px}
    .lab-under.ui{border:0;background:none;padding:0;flex-direction:row}
    .ui.lab-under button,.ui.lab-under a.realtime-editor-open{height:44px!important;min-height:44px!important;font-size:15px!important;font-weight:700!important;padding:0 18px!important}
    .ui-settings #settings-reset{align-self:flex-start;margin-left:auto}
  `;
  d.head.append(style);

  const s3 = q('.lab-bar').closest('section');
  const reset = q('#settings-reset');
  reset.textContent = '初期値に戻す';
  reset.classList.remove('ui-right');
  q('.ui-settings>.ui-row').append(reset);

  const rebuild = q('.correction-rebuild-button');
  rebuild.textContent = 'テキストから修正値を読み直す';
  rebuild.title = '「テキスト」タブの内容を読み取って、全部の行の修正値を入れ直します';
  const under = d.createElement('div');
  under.className = 'ui lab-under';
  under.append(rebuild, q('#open-realtime-editor'));
  s3.after(under);
  q('.lab-tools').remove();
  w.dispatchEvent(new w.Event('resize'));
}

// 案24：②は項目名を上に置いた4列の表、各段の枠をはっきり、下の3つは見出し付きの1つの枠

function fixes(w) {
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
  tidySection2(w); tidySection3(w); tidySupportRow(w); tidyHyphenSetting(w);
  {
    const hs = d.createElement('style');
    hs.id = 'lab-heading-style';
    hs.textContent = `
      html body .ui .ui-row h2{white-space:nowrap!important;word-break:keep-all!important}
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
}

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
    /* 半分幅（おおよそ900px以下）：②と③の見出し行とボタンを1段に収める */
    @media(min-width:701px) and (max-width:900px){
      html body .ui .lab-bar{--s3g:4px}
      html body .ui .lab-bar .ui-tabs button{min-width:68px!important;padding-left:6px!important;padding-right:6px!important}
      html body .ui .lab-bar .correction-history-actions{gap:2px!important}
      html body .ui.ui.ui.ui .lab-bar.lab-bar button.lab-pop.lab-pop:not(#x):not(#y){flex:0 0 34px!important;min-width:0!important;width:34px!important;padding:0!important;font-size:0!important;gap:0!important;justify-content:center;overflow:hidden}
      html body .ui.ui.ui .lab-bar button.lab-pop>:not(svg){font-size:0!important}
      html body .ui.ui.ui .lab-top .preview-controls input[type=checkbox]{flex:none!important;width:15px!important;height:15px!important}
      html body .ui.ui.ui .lab-top .preview-controls select{min-width:82px!important;padding-left:4px!important}
      html body .ui .lab-bar button.icon-button{padding-left:6px!important;padding-right:6px!important;font-size:12px!important}
      html body .ui .lab-top{flex-wrap:nowrap!important;column-gap:6px!important}
      html body .ui .lab-top h2{font-size:15px!important;white-space:nowrap}
      html body .ui .lab-top .preview-controls{flex-wrap:nowrap!important;gap:3px!important;font-size:12px!important}
      html body .ui .lab-top .preview-controls :is(label,span,select){font-size:12px!important}
      html body .ui .lab-top .lab-group button{font-size:12px!important;padding-left:6px!important;padding-right:6px!important;min-width:0!important;white-space:nowrap}
      html body .ui-settings>.ui-row{flex-wrap:nowrap!important;column-gap:6px!important}
      html body .ui-settings #settings-panel{order:0;flex:1 1 0!important;min-width:0!important}
    }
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

function arrange(w) {
  layout23(w);
  common(w);
  addStyle(w.document, `
        .workspace{gap:16px!important}
        .workspace>.ui:not(.lab-under){border:1px solid #cbd3df!important;border-radius:8px!important;padding:8px 10px}
        .ui-row h2{font-size:17px!important}
        .ui-settings #settings-panel{border:0!important;box-shadow:none!important;background:none!important}
        .ui-settings #settings-panel::before,.ui-settings #settings-panel::after,.ui-settings #settings-shell::before,.ui-settings #settings-shell::after{display:none!important}
        .ui-settings #settings-shell{border:0!important;background:none!important;box-shadow:none!important}
  `);
  fixes(w);
  tidyHelp(w);
  addFrameGrips(w);
  // ボタンと選択欄は旧表示と同じくらいの高さにする。プレビュー／テキストのタブ（44px）はそのまま
  addStyle(w.document, `
    html body .ui.ui button:not(.context-help-button):not(.a10-switch):not(.ui-tabs>button):not(.ui.lab-under>button),html body .ui.ui summary:not(.guide-item>summary),html body .ui.ui select,html body .ui.ui a.realtime-editor-open:not(.ui.lab-under>a),html body .ui.ui-settings.s2-tidy .setting-value-stepper select,html body .ui.ui-settings.s2-tidy .setting-core>select{height:30px!important;min-height:30px!important;font-size:13px!important}
    html body .ui.ui .ui-tabs button{height:44px!important;min-height:44px!important;font-size:16px!important}
    html body .ui.ui.lab-under button,html body .ui.ui.lab-under a.realtime-editor-open{height:32px!important;min-height:32px!important;font-size:13px!important;padding:0 14px!important}
    html body .ui.ui h2{line-height:30px!important}
    html body .ui.ui:has(>.input-card) .ui-row h2{min-width:0!important}
  `);
}

// ヘルプ・使い方は構成と例をそのまま使い、欄の名前と操作だけを新表示に合わせる
function tidyHelp(w) {
  const d = w.document;
  const help = d.querySelector('#help-dialog');
  if (!help) return;
  const words = [
    ['03. 行修正／04. 変換後', '③ リズムを直す'],
    ['05. 譜面プレビュー／リアルタイムエディター', '③ のプレビュー／リアルタイムエディター'],
    ['対象枠：02. 初期設定、04. 変換後', '対象：② 設定、③ のプレビュー'],
    ['対象枠：03. 行修正、04. 変換後', '対象：③ の修正値とプレビュー'],
    ['対象枠：05. 譜面プレビュー、確定譜面テキスト', '対象：③ の移調、リアルタイムエディター'],
    ['対象枠：01. 変換前', '対象：① 貼り付け'],
    ['対象枠：03. 行修正', '対象：③ の修正値'],
    ['対象枠：05. 譜面プレビュー', '対象：③ のプレビュー'],
    ['01. 変換前', '① 貼り付け'],
    ['02. 初期設定', '② 設定'],
    ['「05. 譜面プレビュー」', '「③ リズムを直す」のプレビュー'],
    ['譜面プレビューで移調を確認し、「譜面プレビューを確定」で07へ保存します。', '③ の「移調」で確認し、「コピー」するか、下の「リアルタイムエディターで開く」で仕上げます。'],
    ['「変換後から行修正を復元」', '「テキストから修正値を読み直す」'],
  ];
  const walk = d.createTreeWalker(help, 4);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    words.forEach(([from, to]) => { if (node.nodeValue.includes(from)) node.nodeValue = node.nodeValue.replace(from, to); });
  }
  d.querySelectorAll('.context-help-title').forEach((title) => {
    title.textContent = title.textContent.replace(/^04\. 変換後：/, '③ 変換後：');
  });
  // 行の状態は新表示の札の名前にそろえる
  const list = help.querySelector('.help-state-list');
  if (!list) return;
  list.innerHTML = '<li class="help-state-auto"><strong>自動</strong><span><b>いつもの状態。</b><br>自動変換の結果を使います。</span></li>'
    + '<li class="help-state-edit"><strong>修正</strong><span><b>数字で直した行。</b><br>左の修正値を使います。</span></li>'
    + '<li class="help-state-lock"><strong>原文</strong><span><b>貼り付けた行のまま。</b><br>自動の行を「原文へ」で切り替えます。</span></li>'
    + '<li class="help-state-lock"><strong>直接編集</strong><span><b>「テキスト」で直した行。</b><br>自動で書き換えません。</span></li>';
  const card = list.closest('.help-task-card');
  card.querySelector('h4').textContent = '行の状態と切り替え';
  card.querySelector('.help-mini-note').textContent = '※ 行の札にマウスを乗せると「原文へ」「自動へ」が出ます。押すと状態が切り替わります。「要確認」は修正値を確認してほしい行です。';
}

// ①と③の枠は、下端（高さ）・右端（幅）・右下（両方）をつまんで広げられる。ダブルクリックで元に戻す
function addFrameGrips(w) {
  const d = w.document;
  const KEY = 'chordWikiBarFormatter.screenDesignSize.v1';
  const root = d.querySelector('.workspace');
  const frames = [
    { name: 'input', section: d.querySelector('.input-card').closest('.ui'), shell: d.querySelector('#input-shell'), prop: '--h-in', min: 100, label: '貼り付け枠' },
    { name: 'output', section: d.querySelector('.lab-bar').closest('.ui'), shell: d.querySelector('#output-shell'), prop: '--h-out', min: 200, label: 'リズムを直す枠' },
  ];
  let size = {};
  try { size = JSON.parse(w.localStorage.getItem(KEY) || '{}') || {}; } catch { size = {}; }
  const clamp = (value, min, max) => Math.round(Math.min(max, Math.max(min, value)));
  // ③の段が画面に収まる行数（1行44px）。160pxは見出し・タブと下のボタン、39pxは列の見出しと上の余白
  const fitHeight = () => 39 + 44 * Math.max(6, Math.floor((w.innerHeight - 199) / 44));
  w.addEventListener('resize', () => {
    if (Number.isFinite(size.output)) return;
    const next = `${fitHeight()}px`;
    if (root.style.getPropertyValue('--h-out') === next) return;
    root.style.setProperty('--h-out', next);
    w.requestAnimationFrame(() => w.dispatchEvent(new w.Event('resize')));
  });
  // 左右の余白は窓の大きさで変えず、本体の幅が窓に合わせて変わる（右端のつまみは余白を変える）
  delete size.width;
  const apply = () => {
    frames.forEach((frame) => {
      if (Number.isFinite(size[frame.name])) root.style.setProperty(frame.prop, `${clamp(size[frame.name], frame.min, 4000)}px`);
      else if (frame.name === 'output') root.style.setProperty(frame.prop, `${fitHeight()}px`);
      else root.style.removeProperty(frame.prop);
    });
    if (Number.isFinite(size.side)) d.documentElement.style.setProperty('--lab-side', `${clamp(size.side, 24, 600)}px`);
    else d.documentElement.style.removeProperty('--lab-side');
    w.dispatchEvent(new w.Event('resize'));
  };
  const save = () => {
    try { w.localStorage.setItem(KEY, JSON.stringify(size)); } catch { /* 保存できなければ今の画面だけで使う */ }
  };
  addStyle(d, `
    html body .app-header,html body main,html body footer{padding-left:clamp(24px,var(--lab-side,32px),max(24px,calc((100vw - 760px) / 2)))!important;padding-right:clamp(24px,var(--lab-side,32px),max(24px,calc((100vw - 760px) / 2)))!important;box-sizing:border-box}
    html body #correction-text,html body .lab-pair .correction-card .editor-shell{overflow-x:hidden!important}
    .lab-grip{position:absolute;z-index:60;touch-action:none;outline:none}
    .lab-grip::before,.lab-grip::after{content:"";position:absolute;opacity:0;transition:opacity .12s}
    .lab-grip:hover::before,.lab-grip:hover::after,.lab-grip:focus-visible::before,.lab-grip:focus-visible::after,.lab-grip.dragging::before,.lab-grip.dragging::after{opacity:1}
    .lab-grip-bottom{left:10px;right:18px;bottom:-4px;height:9px;cursor:row-resize}
    .lab-grip-bottom::before{left:0;right:0;top:4px;height:1px;background:#a1a1aa}
    .lab-grip-bottom::after{left:50%;top:2px;width:28px;height:5px;margin-left:-14px;border-radius:3px;background:#a1a1aa}
    .lab-grip-right{top:10px;bottom:18px;right:0;width:7px;cursor:col-resize}
    .lab-grip-right::before{top:0;bottom:0;right:0;width:1px;background:#a1a1aa}
    .lab-grip-right::after{top:50%;right:0;width:4px;height:28px;margin-top:-14px;border-radius:3px;background:#a1a1aa}
    .lab-grip-corner{right:0;bottom:0;width:16px;height:16px;cursor:nwse-resize}
    .lab-grip.lab-grip-corner::after{right:2px;bottom:2px;width:12px;height:12px;opacity:1;background:linear-gradient(135deg,transparent calc(50% - .7px),#8b8b93 50%,transparent calc(50% + .7px),transparent calc(75% - .7px),#8b8b93 75%,transparent calc(75% + .7px))}
    .lab-grip.lab-grip-corner:hover::after,.lab-grip.lab-grip-corner:focus-visible::after,.lab-grip.lab-grip-corner.dragging::after{background:linear-gradient(135deg,transparent calc(50% - .7px),#2f6fb0 50%,transparent calc(50% + .7px),transparent calc(75% - .7px),#2f6fb0 75%,transparent calc(75% + .7px))}
  `);
  frames.forEach((frame) => {
    [['bottom', false, true, 'の高さを調整'], ['right', true, false, 'の幅を調整'], ['corner', true, true, 'の幅と高さを調整']].forEach(([edge, x, y, text]) => {
      const grip = d.createElement('div');
      grip.className = `lab-grip lab-grip-${edge}`;
      grip.tabIndex = 0;
      grip.setAttribute('role', 'separator');
      grip.setAttribute('aria-label', frame.label + text);
      grip.title = `${frame.label}${text}（ドラッグ。ダブルクリックで元に戻す）`;
      const current = () => ({ side: parseFloat(w.getComputedStyle(root.closest('main')).paddingRight), height: frame.shell.getBoundingClientRect().height });
      const resize = (from, dx, dy) => {
        if (x) size.side = clamp(from.side - dx, 24, 600);
        if (y) size[frame.name] = clamp(from.height + dy, frame.min, 4000);
        apply();
      };
      grip.addEventListener('pointerdown', (event) => {
        if (event.button) return;
        event.preventDefault();
        grip.setPointerCapture(event.pointerId);
        grip.classList.add('dragging');
        const from = current();
        const start = { x: event.pageX, y: event.pageY };
        const move = (e) => resize(from, e.pageX - start.x, e.pageY - start.y);
        const end = () => {
          grip.classList.remove('dragging');
          grip.removeEventListener('pointermove', move);
          save();
        };
        grip.addEventListener('pointermove', move);
        grip.addEventListener('lostpointercapture', end, { once: true });
      });
      grip.addEventListener('keydown', (event) => {
        const step = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[event.key];
        if (!step) return;
        event.preventDefault();
        resize(current(), step[0], step[1]);
        save();
      });
      grip.addEventListener('dblclick', () => {
        if (x) delete size.side;
        if (y) delete size[frame.name];
        apply();
        save();
      });
      frame.section.append(grip);
    });
  });
  // 「レイアウトと表示を初期化」では大きさも戻す
  w.CBFLayoutSizeReset = () => { size = {}; apply(); save(); };
  apply();
}

// 表示の切り替えは全体の表示設定の中に置く
function addUiSwitch(w) {
  const d = w.document;
  const host = d.querySelector('#display-settings-body');
  if (!host || d.getElementById('layout-switch')) return;
  const choice = w.CBFLayoutChoice;
  const b = Object.assign(d.createElement('button'), { type: 'button', id: 'layout-switch', className: 'text-button', textContent: choice.old ? '新表示へ戻す' : '旧表示へ戻す' });
  b.style.cssText = 'display:block;margin:8px 0 0 auto';
  b.onclick = () => { choice.save(choice.old ? 'new' : 'old'); w.location.reload(); };
  host.append(b);
}

const choice = window.CBFLayoutChoice;
if (!choice || window.innerWidth < 700) return;
if (!choice.old) arrange(window);
addUiSwitch(window);
})();
