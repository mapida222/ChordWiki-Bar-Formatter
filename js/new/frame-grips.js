// ①と③の枠は、下端（高さ）・右端（幅）・右下（両方）をつまんで広げられる。ダブルクリックで元に戻す（見た目は css/new/07-size.css）
export function addFrameGrips(w) {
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
