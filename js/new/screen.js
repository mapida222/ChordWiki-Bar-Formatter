// 新表示の操作。部品の配置は index.html にあり、ここは開閉・タブ・別窓などの動きを受け持つ。
import { createPreviewRows } from "./preview-rows.js";
import { connectPopupButton } from "./popup.js";

export function connectScreen(w) {
  const d = w.document;
  const q = (x) => d.querySelector(x);
  const resize = () => w.dispatchEvent(new w.Event('resize'));

  // ① 貼り付け。閉じている間は曲名と行数を出す
  const input = q('.input-card');
  const inputToggle = q('#new-input-toggle');
  const inputTools = inputToggle.parentElement.querySelector('.editor-tools');
  const summary = q('#new-input-summary');
  inputToggle.onclick = () => {
    const off = input.classList.toggle('ui-off');
    inputToggle.textContent = off ? '入力を開く ▼' : '入力を閉じる ▲';
    inputTools.classList.toggle('ui-off', off);
    resize();
  };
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

  // ② 設定
  const advanced = q('#settings-advanced');
  const panel = q('#settings-panel');
  const reset = q('#settings-reset');
  reset.hidden = false;
  reset.style.display = 'inline-flex';
  const settingsToggle = q('#new-settings-toggle');
  settingsToggle.onclick = () => { advanced.open = !advanced.open; };
  const s2 = settingsToggle.closest('.ui');
  const settingsRow = settingsToggle.parentElement;

  // ③ 譜面の表示設定の開閉
  const scorePanel = q('#new-score-panel');
  const score = q('#new-score');
  const scoreButton = q('#new-score-button');
  const setScore = (on) => {
    scorePanel.hidden = !on;
    scoreButton.textContent = `譜面の表示設定${on ? '▲' : '▼'}`;
    scoreButton.setAttribute('aria-expanded', String(on));
  };
  scoreButton.onclick = () => setScore(scorePanel.hidden);
  setScore(false);
  d.addEventListener('click', (e) => { if (!score.contains(e.target)) setScore(false); });
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape') setScore(false); });
  const legend = scorePanel.querySelector('.diff-legend');
  if (legend) legend.hidden = false;

  // プレビュー／テキストの切り替えと別窓
  const rows = createPreviewRows(w);
  const tabs = q('#new-tabs');
  const headLabel = q('.output-column-headings span:last-child');
  const syncTabs = () => [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === (rows.textShown() ? 1 : 0))));
  [...tabs.children].forEach((b, i) => {
    b.onclick = () => {
      if (rows.textShown() !== (i === 1)) rows.showText(i === 1);
      syncTabs();
    };
  });
  syncTabs();
  const pop = q('#new-popup');
  connectPopupButton(w, rows, headLabel, pop);
  w.requestAnimationFrame(rows.draw);

  // 文字の記号（↻や⧉）はアイコン（css/new/02-toolbar.css）と重なるので取る
  [q('#correction-refresh-line'), q('#correction-rebuild-all') || q('.correction-rebuild-button'), pop].forEach((e) => {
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
  const shortCore = { '1小節の合計ハイフン数': '1小節の合計', 'コード直後のハイフン数': 'コード直後', 'ハイフンを空白で区切る間隔': '空白の区切り間隔' };
  const shortenSettingNames = () => {
    d.querySelectorAll('#settings-advanced-grid label').forEach((l) => {
      const t = l.lastChild;
      const full = t.textContent.trim();
      const next = shortAdvanced[full] || (full.startsWith('コードなし小節') ? '無コード小節' : full.startsWith('1文字小節') ? '1文字小節' : '');
      if (!next) return;
      l.title = `${full}：${l.title}`;
      t.textContent = next;
    });
    s2.querySelectorAll('.setting-core>label').forEach((label) => {
      const node = [...label.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim());
      const short = node && shortCore[node.textContent.trim()];
      if (short) { label.title = node.textContent.trim(); node.textContent = short; }
    });
  };
  shortenSettingNames();
  // 「初期値に戻す」・サンプル・履歴の復元では設定欄が作り直されるので、そのたびに付け直す
  const settingNames = new w.MutationObserver(shortenSettingNames);
  ['#settings-grid', '#settings-advanced-grid'].forEach((grid) => settingNames.observe(q(grid), { childList: true }));

  // 「歌詞行のハイフン」は常に開いておく
  const hyphen = scorePanel.querySelector('.a10-hyphen-menu');
  hyphen?.addEventListener('toggle', () => { if (!hyphen.open) hyphen.open = true; });

  return { settings: { section: s2, row: settingsRow, panel, reset, advanced } };
}
