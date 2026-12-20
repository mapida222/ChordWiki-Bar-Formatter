// ② 設定の列幅をそろえる。開いたときの列幅を測って、閉じている間も使う（開閉で1〜3番が動かないように）
export function alignSettingsColumns(w, { section, row, panel, reset, advanced }) {
  const q = (s) => w.document.querySelector(s);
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
