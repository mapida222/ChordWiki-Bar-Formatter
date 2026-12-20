// ヘルプ・使い方は構成と例をそのまま使い、欄の名前と操作だけを新表示に合わせる
export function tidyHelp(w) {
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
