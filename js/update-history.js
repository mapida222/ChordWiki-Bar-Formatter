(() => {
  const history = document.querySelector('.header-notice-history');
  const status = document.querySelector('#header-notice-status');
  if (!history || !status) return;

  const entries = [...history.querySelectorAll('.header-notice-entry')];
  const groups = [...history.querySelectorAll('.header-notice-group')];
  const pageSize = 5;
  let visibleCount = pageSize;

  const positionPanel = () => {
    const bar = history.closest('details')?.querySelector('summary');
    const parent = history.offsetParent;
    if (!bar || !parent) return;
    history.style.top = `${bar.getBoundingClientRect().bottom - parent.getBoundingClientRect().top + 6}px`;
  };

  const render = () => {
    entries.forEach((entry, index) => { entry.hidden = index >= visibleCount; });
    groups.forEach(group => {
      group.hidden = ![...group.querySelectorAll('.header-notice-entry')].some(entry => !entry.hidden);
    });
    status.textContent = visibleCount >= entries.length ? 'すべての更新履歴を表示しました' : '';
  };

  const loadNearBottom = () => {
    positionPanel();
    if (!history.clientHeight || visibleCount >= entries.length) return;
    if (history.scrollHeight - history.scrollTop - history.clientHeight > 64) return;
    const top = history.scrollTop;
    visibleCount = Math.min(entries.length, visibleCount + pageSize);
    render();
    history.scrollTop = top;
    requestAnimationFrame(loadNearBottom);
  };
  history.addEventListener('scroll', loadNearBottom, { passive: true });
  history.closest('details')?.addEventListener('toggle', () => {
    requestAnimationFrame(loadNearBottom);
  });
  // 一般的なメニューと同じく、Escキーと欄の外のクリックで閉じる
  const details = history.closest('details');
  document.addEventListener?.('click', event => { if (details && !details.contains(event.target)) details.open = false; });
  document.addEventListener?.('keydown', event => {
    if (event.key !== 'Escape' || !details?.open) return;
    details.open = false;
    details.querySelector('summary')?.focus();
  });
  window.addEventListener('resize', () => requestAnimationFrame(loadNearBottom));
  render();
  requestAnimationFrame(loadNearBottom);
})();
