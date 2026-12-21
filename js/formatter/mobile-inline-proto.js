// 試作: スマホの行修正で、入力欄を「編集中の行の真下」に見せる。
// 入力欄（#correction-shell）は元のDOM位置から動かさず、CSSの絶対配置で重ねるだけにする。
(function () {
  "use strict";
  const card = document.querySelector(".correction-card");
  const shell = document.getElementById("correction-shell");
  const editor = document.getElementById("correction-text");
  const output = document.getElementById("output-text");
  const wrap = document.querySelector(".mobile-correction-result-wrap");
  if (!card || !shell || !editor || !output || !wrap) return;
  const list = document.createElement("div");
  list.id = "proto-context";
  wrap.appendChild(list);
  const BEFORE = 2, AFTER = 4;
  let lineIndex = 0;
  let queued = false;

  function render() {
    queued = false;
    if (!card.classList.contains("mobile-correction-active")) { list.textContent = ""; return; }
    const lines = output.value.split(/\r\n|\r|\n/);
    const from = Math.max(0, lineIndex - BEFORE);
    const to = Math.min(lines.length - 1, lineIndex + AFTER);
    list.textContent = "";
    let current = null;
    for (let i = from; i <= to; i += 1) {
      const row = document.createElement("div");
      row.className = "proto-row" + (i === lineIndex ? " proto-current" : "");
      row.dataset.line = String(i + 1);
      if (window.ChordWikiPreview) window.ChordWikiPreview.renderInto(row, lines[i] || "");
      else row.textContent = lines[i] || "";
      list.appendChild(row);
      if (i === lineIndex) {
        current = row;
        const spacer = document.createElement("div");
        spacer.className = "proto-spacer";
        list.appendChild(spacer);
      }
    }
    place(current);
    const lh = Number.parseFloat(getComputedStyle(editor).lineHeight) || 26;
    editor.scrollTop = lineIndex * lh;
  }
  function place(current) {
    if (!current) return;
    const cardBox = card.getBoundingClientRect();
    const rowBox = current.getBoundingClientRect();
    const spacer = current.nextElementSibling;
    const top = rowBox.bottom - cardBox.top;
    shell.style.setProperty("--proto-top", `${top}px`);
    if (spacer) spacer.style.height = `${shell.getBoundingClientRect().height + 6}px`;
  }
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => requestAnimationFrame(render));
  }
  document.addEventListener("cbf:linked-position", (event) => { lineIndex = Math.max(0, event.detail.lineIndex); schedule(); });
  new MutationObserver(schedule).observe(card, { attributes: true, attributeFilter: ["class"] });
  output.addEventListener("input", schedule);
  window.visualViewport?.addEventListener("resize", schedule);
  window.addEventListener("resize", schedule);
  // 出力欄の値が変換で書き換わった時も追従する（programmatic set は input を出さない）
  const proto = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value");
  Object.defineProperty(output, "value", { get() { return proto.get.call(this); }, set(v) { proto.set.call(this, v); schedule(); } });
}());
