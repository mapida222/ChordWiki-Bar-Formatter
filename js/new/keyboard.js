// 修正値の欄の入力まわりと、ページ送り（元の処理をそのまま移したもの）
// 修正値の欄は入力欄と色付けの層が重なっている。層だけがスクロール位置を引きずると数字が二重に見えるので、毎回そろえる
export function keepCorrectionLayers(d) {
  const w = d.defaultView;
  const input = d.querySelector('#correction-text');
  const layer = d.querySelector('#correction-highlight');
  if (!input || !layer) return;
  let queued = false;
  const sync = () => {
    queued = false;
    // 「自動へ」は入力欄の値だけを書き換え、層を描き直さない。中身が違うと数字が重なって見える
    const trim = (text) => text.replace(/[\r\n]+$/, '');
    if (trim(layer.textContent) !== trim(input.value)) layer.textContent = input.value;
    const want = `translate(${-input.scrollLeft}px, ${-input.scrollTop}px)`;
    if (layer.style.transform !== want) layer.style.transform = want;
  };
  const queue = () => { if (!queued) { queued = true; w.requestAnimationFrame(sync); } };
  for (const ev of ['scroll', 'input', 'focus', 'click', 'keyup']) input.addEventListener(ev, queue, { passive: true });
  d.addEventListener('click', queue, true);
  new w.MutationObserver(queue).observe(layer, { attributes: true, attributeFilter: ['style'], childList: true, subtree: true, characterData: true });
  queue();
}

// 行のラベル（原文へ／自動へ）を押すと、製品は隠れたテキスト欄へカーソルを移してその行までスクロールする。
// 試作ではプレビューを見ているので位置が飛ぶ。押した処理の間だけ、テキスト欄のフォーカスとスクロールを止める
export function keepScrollOnRowSwitch(d) {
  const w = d.defaultView;
  const output = d.querySelector('#output-text');
  if (!output) return;
  const scrollTop = Object.getOwnPropertyDescriptor(w.Element.prototype, 'scrollTop');
  d.addEventListener('click', (event) => {
    if (!event.target.closest?.('.a10-switch')) return;
    output.focus = () => {};
    output.setSelectionRange = () => {};
    Object.defineProperty(output, 'scrollTop', { configurable: true, get: () => scrollTop.get.call(output), set: () => {} });
    w.setTimeout(() => { delete output.focus; delete output.setSelectionRange; delete output.scrollTop; }, 0);
  }, true);
}

// 全角（IME）で打つと、製品が変換の途中で値とカーソルを動かすため、移動がずれ、改行が消えて以降の行がずれることがある。
// 修正値の欄では IME を使わせない（読み取り専用にすると IME が働かない）。押したキーは半角の入力として製品へ渡す
export function typeWithoutIme(d) {
  const w = d.defaultView;
  const input = d.querySelector('#correction-text');
  if (!input || !w.matchMedia('(pointer: fine)').matches) return;
  input.readOnly = true;
  input.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
    let key = event.key;
    // IME がキーを先に受け取った場合は、キーの位置から数字を読む
    if (key === 'Process') key = /^(?:Digit|Numpad)([0-9])$/.exec(event.code)?.[1] || '';
    if ([...key].length !== 1) return;
    event.preventDefault();
    input.dispatchEvent(new w.InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertText', data: key }));
  });
}

// ページを送っている途中でプレビューや入力欄にマウスが乗っても、そのままページを送り続ける。
// 一度手を止めてから回した時は、乗っている欄を送る
export function keepPageScrolling(d) {
  const w = d.defaultView;
  let pageAt = -Infinity;
  const inside = (node) => {
    for (let e = node; e && e !== d.body && e !== d.documentElement; e = e.parentElement) {
      if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(w.getComputedStyle(e).overflowY)) return true;
    }
    return false;
  };
  d.addEventListener('wheel', (event) => {
    if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const now = w.performance.now();
    if (!inside(event.target)) { pageAt = now; return; }
    if (now - pageAt > 400) return;
    // ページがもう動かない向きなら、欄に任せる
    const room = event.deltaY > 0 ? d.documentElement.scrollHeight - w.innerHeight - w.scrollY : w.scrollY;
    if (room < 1) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? w.innerHeight : 1;
    w.scrollBy({ top: event.deltaY * unit, behavior: 'instant' });
    pageAt = now;
  }, { capture: true, passive: false });
}
