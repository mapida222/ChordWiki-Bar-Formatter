// 新表示の画面を組み立てる。変換・保存・行修正の処理は app.js が持つので、ここは製品の部品の配置だけを受け持つ。
//
//   ① 貼り付け      ：入力欄
//   ② 設定          ：詳細設定、初期値に戻す
//   ③ リズムを直す  ：移調など／この行を更新・タブ・戻る進む・別窓・コピー／修正値とプレビュー
//   （③の下）       ：テキストから修正値を読み直す、リアルタイムエディター
//   下段            ：記号一覧とひとことサポート、関連ツール
import { createPreviewRows } from "./preview-rows.js";
import { createPopupButton } from "./popup.js";

export function buildScreen(w) {
  const d = w.document;
  const q = (x) => d.querySelector(x);
  const make = (tag, cls, ...kids) => {
    const e = d.createElement(tag);
    if (cls) e.className = cls;
    e.append(...kids.filter(Boolean));
    return e;
  };
  const text = (tag, t) => Object.assign(d.createElement(tag), { textContent: t });
  const button = (label, onclick, cls = '') => Object.assign(d.createElement('button'), { type: 'button', textContent: label, onclick, className: cls });
  const resize = () => w.dispatchEvent(new w.Event('resize'));

  const input = q('.input-card');
  const panel = q('#settings-panel');
  const output = q('.output-card');
  const correction = q('.correction-card');
  const final = q('.final-card');
  const guide = q('.correction-input-guide');
  const support = q('.status-support-panel');
  const community = q('.community-panel');
  [input, panel, output, correction, final, guide, support, community].forEach((e) => e.classList.add('lab-m'));

  // ① 貼り付け。閉じている間は曲名と行数を出す
  const inputTools = input.querySelector('.editor-heading .editor-tools');
  const summary = make('span', 'kai-summary');
  const inputToggle = button('入力を閉じる ▲', () => {
    const off = input.classList.toggle('ui-off');
    inputToggle.textContent = off ? '入力を開く ▼' : '入力を閉じる ▲';
    inputTools.classList.toggle('ui-off', off);
    resize();
  }, 'ui-fixed');
  inputTools.classList.add('ui-row', 'ui-right');
  const s1 = make('section', 'ui', make('div', 'ui-row', text('h2', '① 貼り付け'), inputToggle, summary, inputTools), input);
  const source = input.querySelector('#input-text');
  const syncSummary = () => {
    const v = source.value;
    const title = v.match(/^\{title:\s*([^}\r\n]+)\}/mi)?.[1];
    summary.hidden = !input.classList.contains('ui-off');
    summary.textContent = v.trim() ? `${title || '入力済み'} ・ ${v.split(/\r?\n/).length}行` : '未入力';
  };
  source.addEventListener('input', syncSummary);
  new w.MutationObserver(syncSummary).observe(input, { attributes: true, attributeFilter: ['class'] });
  syncSummary();

  // ② 設定。「詳細設定」と「初期値に戻す」は見出しの段に置く
  const advanced = q('#settings-advanced');
  const reset = panel.querySelector('#settings-reset');
  reset.hidden = false;
  reset.style.display = 'inline-flex';
  reset.textContent = '初期値に戻す';
  reset.classList.add('s2-reset');
  const settingsToggle = button('', () => { advanced.open = !advanced.open; }, 'ui-fixed s2-toggle');
  settingsToggle.setAttribute('aria-controls', 'settings-advanced-grid');
  const settingsRow = make('div', 'ui-row', text('h2', '② 設定'), settingsToggle, panel, reset);
  const s2 = make('section', 'ui ui-settings s2-tidy', settingsRow);

  // ③ リズムを直す：上の段（移調・小節線 … 譜面の表示設定）
  const controls = final.querySelector('.preview-controls');
  controls.insertBefore(q('#preview-key-settings'), controls.querySelector('.final-bar-setting'));
  const scorePanel = make('div', 'lab-score-panel');
  scorePanel.hidden = true;
  scorePanel.append(...['.output-diff-setting', '.output-bar-setting', '.diff-legend', '.a10-hyphen-menu'].map(q).filter(Boolean));
  const legend = scorePanel.querySelector('.diff-legend');
  if (legend) legend.hidden = false;
  const score = make('span', 'lab-score');
  const scoreButton = button('', () => setScore(scorePanel.hidden));
  const setScore = (on) => {
    scorePanel.hidden = !on;
    scoreButton.textContent = `譜面の表示設定${on ? '▲' : '▼'}`;
    scoreButton.setAttribute('aria-expanded', String(on));
  };
  setScore(false);
  d.addEventListener('click', (e) => { if (!score.contains(e.target)) setScore(false); });
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape') setScore(false); });
  score.append(scoreButton, scorePanel);
  const topRow = make('div', 'ui-row lab-top', text('h2', '③ リズムを直す'), controls, make('span', 'lab-group ui-right', score));

  // ③の下の段（この行を更新｜タブ｜戻る・進む … 別窓・コピー）。
  // 行修正の詳しいメニューと絞り込みは新表示では使わないので、必要な部品を取り出してから画面から外す
  const refresh = q('#correction-refresh-line');
  refresh.classList.add('lab-refresh');
  const rebuild = q('.correction-rebuild-button');
  const copyOutput = q('#copy-output');
  const copyFinal = final.querySelector('#copy-final-output');
  copyFinal.classList.add('ui-primary');
  copyFinal.title = '完成テキストをコピー';
  copyFinal.textContent = 'コピー';
  const history = q('.correction-history-actions');
  const menu = q('.a10-update-menu');
  const tabs = make('div', 'ui-tabs');
  const bar = make('div', 'ui-row lab-bar');
  const pair = make('div', 'lab-pair', output, correction);
  const s3 = make('section', 'ui', topRow, bar, pair);

  // ③の下に置く2つの大きいボタン
  rebuild.title = '「テキスト」タブの内容を読み取って、全部の行の修正値を入れ直します';
  const under = make('div', 'ui lab-under', rebuild, q('#open-realtime-editor'));
  rebuild.textContent = 'テキストから修正値を読み直す';

  // 下段：左は記号一覧とひとことサポート、右は関連ツール
  const supportRow = make('div', 's4-support-row', make('div', 'kai-guide', guide), support);
  const bottom = make('div', 'ui-bottom s4-bottom-2col', make('section', 'ui', supportRow), make('section', 'ui', community));
  final.classList.add('ui-off');

  q('.header-actions').append(q('.font-panel'));
  q('.workspace').replaceChildren(s1, s2, s3, under, bottom, final);
  q('.lab-drawer')?.remove();
  menu?.remove();
  q('.a10-filter')?.remove();

  // プレビュー／テキストの切り替えと別窓
  const rows = createPreviewRows(w);
  const headLabel = q('.output-column-headings span:last-child');
  const syncTabs = () => [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === (rows.textShown() ? 1 : 0))));
  ['プレビュー', 'テキスト'].forEach((label, i) => tabs.append(button(label, () => {
    if (rows.textShown() !== (i === 1)) rows.showText(i === 1);
    syncTabs();
  })));
  syncTabs();
  const pop = createPopupButton(w, rows, headLabel);
  bar.append(...[refresh, tabs, history, pop, copyOutput, copyFinal].filter(Boolean));
  w.requestAnimationFrame(rows.draw);

  // 文字の記号（↻や⧉）はアイコン（css/new/02-toolbar.css）と重なるので取る
  [refresh, rebuild, pop].forEach((e) => {
    const clean = () => {
      const t = e.textContent.replace(/^[↻↶↷]\s*|\s*⧉$/g, '');
      if (t !== e.textContent) e.textContent = t;
    };
    clean();
    new w.MutationObserver(clean).observe(e, { childList: true, characterData: true, subtree: true });
  });

  // 詳細設定の開閉ボタンの文字と、短い項目名（全文はマウスを乗せると出る）
  const wantLabel = () => (advanced.open ? '詳細設定▲' : '詳細設定▼');
  const fixLabel = () => {
    if (settingsToggle.textContent !== wantLabel()) settingsToggle.textContent = wantLabel();
    settingsToggle.setAttribute('aria-expanded', String(advanced.open));
  };
  new w.MutationObserver(fixLabel).observe(settingsToggle, { childList: true, characterData: true, subtree: true });
  advanced.addEventListener('toggle', fixLabel);
  fixLabel();
  const shortAdvanced = { '端数があるときの歌詞位置': '端数の歌詞', '長い拍の歌詞配置': '長い拍の歌詞' };
  d.querySelectorAll('#settings-advanced-grid label').forEach((l) => {
    const t = l.lastChild;
    const full = t.textContent.trim();
    const next = shortAdvanced[full] || (full.startsWith('コードなし小節') ? '無コード小節' : full.startsWith('1文字小節') ? '1文字小節' : '');
    if (!next) return;
    l.title = `${full}：${l.title}`;
    t.textContent = next;
  });
  const shortCore = { '1小節の合計ハイフン数': '1小節の合計', 'コード直後のハイフン数': 'コード直後', 'ハイフンを空白で区切る間隔': '空白の区切り間隔' };
  s2.querySelectorAll('.setting-core>label').forEach((label) => {
    const node = [...label.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
    const short = node && shortCore[node.textContent.trim()];
    if (short) { label.title = node.textContent.trim(); node.textContent = short; }
  });

  // 「歌詞行のハイフン」は折りたたみにせず、ラベル＋選択欄で常に出す
  const hyphen = scorePanel.querySelector('.a10-hyphen-menu');
  if (hyphen) {
    hyphen.open = true;
    hyphen.addEventListener('toggle', () => { if (!hyphen.open) hyphen.open = true; });
    hyphen.prepend(Object.assign(make('div', 's6-hyphen-label'), { textContent: '歌詞行のハイフン' }));
  }

  return { settings: { section: s2, row: settingsRow, panel, reset, advanced } };
}
