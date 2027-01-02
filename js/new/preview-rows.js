// ③の「変換後プレビュー」：譜面を1行ずつ同じ高さ（44px）に並べ、左の修正値と一緒に送る
export function createPreviewRows(w) {
  const d = w.document;
  const card = d.querySelector('.output-card');
  const out = d.querySelector('#output-text');
  const corr = d.querySelector('#correction-text');
  const preview = d.querySelector('#final-score-preview');
  const ROW = 44;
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
  // The visible preview is a clone. Keep selection in sync without redrawing or scrolling.
  d.addEventListener("cbf:linked-position", () => {
    list.querySelectorAll(".correction-code-selected").forEach(el => el.classList.remove("correction-code-selected"));
    const original = preview.querySelector(".correction-code-selected");
    if (!original) return;
    const row = original.closest("[data-source-line]");
    if (!row) return;
    const clone = list.children[[...preview.children].indexOf(row)];
    const selector = ".cw-code-token, .cw-rhythm-token";
    const slot = [...row.querySelectorAll(selector)].indexOf(original);
    clone?.querySelectorAll(selector)[slot]?.classList.add("correction-code-selected");
  });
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
  new w.MutationObserver(draw).observe(preview, { childList: true });
  w.addEventListener('resize', () => w.requestAnimationFrame(place));
  new w.ResizeObserver(place).observe(card);
  return {
    list,
    draw,
    textShown: () => list.classList.contains('lab-hide'),
    showText(on) { list.classList.toggle('lab-hide', on); draw(); },
  };
}
