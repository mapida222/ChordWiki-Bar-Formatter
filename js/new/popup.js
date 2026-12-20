// 「別窓」：画面に出ていない側（プレビューかテキスト）を別のウィンドウに出し、修正に合わせて書き換える
export function createPopupButton(w, rows, headLabel) {
  const d = w.document;
  const preview = d.querySelector('#final-score-preview');
  const code = d.querySelector('#output-highlight');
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
      else pre.textContent = d.querySelector('#output-text').value;
      pd.body.replaceChildren(pre);
    }
    pd.documentElement.dataset.theme = d.documentElement.dataset.theme;
    popup.scrollTo(0, y);
  };
  const pop = Object.assign(d.createElement('button'), { type: 'button', className: 'lab-pop ui-right' });
  pop.onclick = () => {
    kind = rows.textShown() ? 'preview' : 'text';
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
    pop.textContent = rows.textShown() ? 'プレビューを別窓 ⧉' : 'テキストを別窓 ⧉';
    headLabel.textContent = rows.textShown() ? '変換後テキスト' : '変換後プレビュー';
  };
  new w.MutationObserver(() => { if (popup && !popup.closed) popup.document.documentElement.dataset.theme = d.documentElement.dataset.theme; }).observe(d.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new w.MutationObserver(label).observe(rows.list, { attributes: true, attributeFilter: ['class'] });
  new w.MutationObserver(paint).observe(preview, { childList: true });
  new w.MutationObserver(paint).observe(code, { childList: true, subtree: true });
  label();
  return pop;
}
