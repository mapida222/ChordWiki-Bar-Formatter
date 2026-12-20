// 行の状態の札（自動／修正）と、自動の行に使っている値の表示（見た目は css/new/06-theme-rows.css）
export function showRowState(d) {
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
