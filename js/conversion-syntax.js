function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}

export function colorizeOutput(text) {
  const tokenPattern = /(\{[^{}\r\n]*\}|\[[^\[\]\r\n]*\]|\|)/g;
  let html = '';
  let lastIndex = 0;
  for (const match of text.matchAll(tokenPattern)) {
    html += escapeHtml(text.slice(lastIndex, match.index));
    const token = match[0];
    let className = '';
    if (token === '|') className = 'syntax-bracket';
    else if (/^\{\s*key\s*:/i.test(token)) className = 'syntax-key';
    else if (token.startsWith('{')) className = 'syntax-directive';
    else {
      const inner = token.slice(1, -1);
      className = inner !== '|' && !/^[\s\-=>≧○]+$/.test(inner) ? 'syntax-chord' : 'syntax-bracket';
    }
    const safeToken = escapeHtml(token);
    html += className ? `<span class="${className}">${safeToken}</span>` : safeToken;
    lastIndex = match.index + token.length;
  }
  return html + escapeHtml(text.slice(lastIndex));
}

export function bindOutputHighlight(textarea, highlight) {
  const sync = () => {
    if (textarea.clientWidth) highlight.style.width = textarea.clientWidth + 'px';
    highlight.style.transform = `translate(${-textarea.scrollLeft}px, ${-textarea.scrollTop}px)`;
  };
  const render = () => {
    highlight.innerHTML = colorizeOutput(textarea.value) + (textarea.value.endsWith('\n') ? ' ' : '');
    sync();
  };
  textarea.addEventListener('input', render);
  textarea.addEventListener('scroll', sync);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(sync).observe(textarea);
  render();
  return render;
}
