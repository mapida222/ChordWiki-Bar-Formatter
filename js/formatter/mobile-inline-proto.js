// 試作: スマホの「行修正の新表示」。
// 変換後の全行を並べ、行をタップするとその行の真下に修正値の入力欄が出る。
// 入力欄（#correction-shell）は元のDOM位置から動かさず、CSSの絶対配置で重ねるだけにする。
(function () {
  "use strict";
  const card = document.querySelector(".correction-card");
  const shell = document.getElementById("correction-shell");
  const editor = document.getElementById("correction-text");
  const output = document.getElementById("output-text");
  const wrap = document.querySelector(".mobile-correction-result-wrap");
  const heading = document.querySelector(".mobile-correction-heading");
  const rowLabel = document.getElementById("mobile-correction-row");
  const bar = document.querySelector(".correction-context-bar");
  if (!card || !shell || !editor || !output || !wrap || !heading) return;
  const narrow = window.matchMedia("(max-width: 699px)");
  const list = document.createElement("div");
  list.id = "proto-context";
  wrap.appendChild(list);
  let lineIndex = 0;
  let total = 1;
  let queued = false;
  let followRow = true;

  const make = (id, text, label) => {
    const b = document.createElement("button");
    b.type = "button"; b.id = id; b.textContent = text; b.setAttribute("aria-label", label);
    b.addEventListener("pointerdown", (event) => event.preventDefault());
    return b;
  };
  const prev = make("proto-prev", "◀", "前の行へ");
  const next = make("proto-next", "▶", "次の行へ");
  const done = document.getElementById("mobile-correction-done");
  heading.insertBefore(prev, done);
  heading.insertBefore(next, done);
  prev.addEventListener("click", () => selectLine(lineIndex - 1));
  next.addEventListener("click", () => selectLine(lineIndex + 1));

  // 03の見出し付近に、新表示へ入るボタンを置く（タップの取りこぼしに頼らない入口）
  if (bar) {
    const open = document.createElement("button");
    open.type = "button"; open.id = "proto-open"; open.textContent = "▶ 新表示で行修正";
    open.addEventListener("click", () => selectLine(Math.max(0, lineIndex)));
    bar.insertBefore(open, bar.firstChild);
  }

  function selectLine(index) {
    const lines = editor.value.split("\n");
    const target = Math.max(0, Math.min(lines.length - 1, index));
    let offset = 0;
    for (let i = 0; i < target; i += 1) offset += lines[i].length + 1;
    followRow = true;
    editor.focus({ preventScroll: true });
    editor.setSelectionRange(offset, offset);
    editor.dispatchEvent(new Event("click", { bubbles: true }));
  }

  function render() {
    queued = false;
    if (!card.classList.contains("mobile-correction-active")) { list.textContent = ""; return; }
    const lines = output.value.split(/\r\n|\r|\n/);
    total = lines.length;
    list.textContent = "";
    let current = null;
    lines.forEach((text, i) => {
      const row = document.createElement("div");
      row.className = "proto-row" + (i === lineIndex ? " proto-current" : "");
      row.dataset.line = String(i);
      if (window.ChordWikiPreview) window.ChordWikiPreview.renderInto(row, text || "");
      else row.textContent = text || "";
      if (!text) row.classList.add("proto-empty");
      row.addEventListener("click", () => { if (i !== lineIndex) selectLine(i); });
      list.appendChild(row);
      if (i === lineIndex) {
        current = row;
        const spacer = document.createElement("div");
        spacer.className = "proto-spacer";
        list.appendChild(spacer);
      }
    });
    if (rowLabel) rowLabel.textContent = `${lineIndex + 1}行目 / 全${total}行`;
    prev.disabled = lineIndex <= 0;
    next.disabled = lineIndex >= total - 1;
    if (current) {
      const spacer = current.nextElementSibling;
      if (spacer) spacer.style.height = `${shell.getBoundingClientRect().height + 8}px`;
      keepVisible(current);
      place(current);
    }
    const lh = Number.parseFloat(getComputedStyle(editor).lineHeight) || 26;
    editor.scrollTop = lineIndex * lh;
  }
  function keepVisible(current) {
    if (!followRow) return;
    const w = wrap.getBoundingClientRect();
    const r = current.getBoundingClientRect();
    const need = r.height + shell.getBoundingClientRect().height + 16;
    if (r.top < w.top + 4 || r.top + need > w.bottom) {
      wrap.scrollTop += r.top - w.top - w.height * 0.18;
    }
  }
  function place(current) {
    current = current || list.querySelector(".proto-current");
    if (!current) return;
    const cardBox = card.getBoundingClientRect();
    const w = wrap.getBoundingClientRect();
    const r = current.getBoundingClientRect();
    const h = shell.getBoundingClientRect().height;
    let top = r.bottom - cardBox.top;
    const min = w.top - cardBox.top + 4;
    const max = w.bottom - cardBox.top - h - 4;
    top = Math.max(min, Math.min(max, top));
    shell.style.setProperty("--proto-top", `${top}px`);
  }
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => requestAnimationFrame(render));
  }
  wrap.addEventListener("scroll", () => { followRow = false; place(); }, { passive: true });
  // 入力欄の外側（行番号・採用中の列）をタップしても行修正に入れる（iOSでの取りこぼし対策）
  shell.addEventListener("pointerup", (event) => {
    if (!narrow.matches || event.target === editor) return;
    if (document.activeElement !== editor) editor.focus({ preventScroll: true });
    else editor.dispatchEvent(new Event("click"));
  });
  document.addEventListener("cbf:linked-position", (event) => { lineIndex = Math.max(0, event.detail.lineIndex); followRow = true; schedule(); });
  new MutationObserver(schedule).observe(card, { attributes: true, attributeFilter: ["class"] });
  output.addEventListener("input", schedule);
  window.visualViewport?.addEventListener("resize", schedule);
  window.addEventListener("resize", schedule);
  // 出力欄の値が変換で書き換わった時も追従する（programmatic set は input を出さない）
  const proto = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
  Object.defineProperty(output, "value", { get() { return proto.get.call(this); }, set(v) { proto.set.call(this, v); schedule(); } });
}());
