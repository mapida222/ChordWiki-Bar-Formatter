// 新表示の行修正まわり。部品の配置は index.html にあり、ここは値に合わせた表示の更新を受け持つ。
// 行の値、自動／原文の切り替え、変換、元に戻す、保存は app.js が持つ。
export function setUpRowEdit(w) {
  const window = w;
  const document = w.document;
  const { getComputedStyle, requestAnimationFrame } = w;
  const state = w.CBFRowEditA10State;
  const $ = (selector) => document.querySelector(selector);
  const correctionShell = $("#correction-shell");
  const correctionText = $("#correction-text");
  const correctionLines = $("#correction-lines");
  const outputShell = $("#output-shell");
  const output = $("#output-text");
  const outputRows = $(".a10-output-rows");
  const workspace = $(".workspace");
  if (!state || !correctionShell || !correctionLines || !outputShell || !output) return;
  const wide = w.matchMedia("(min-width: 700px)");

  // 歌詞行のハイフン。選択肢は 省略しない / 拍子合わせ / カスタム / できるだけ省略 / すべて省略 で、
  // 拍子合わせは製品の「指定数だけ省略＋初期設定値を使う」、カスタムは同じ指定で数を手入力する形。値の元は製品の select とチェック欄
  const removalControls = $("#output-settings-mobile .removal-controls");
  const hyphenMode = $("#lyric-hyphen-mode");
  const hyphenTargets = $("#hyphen-removal-targets");
  const hyphenLinked = $("#hyphen-removal-linked");
  const hyphenMenu = $(".a10-hyphen-menu");
  const hyphenValue = hyphenMenu.querySelector(".a10-hyphen-value");
  const hyphenPanel = hyphenMenu.querySelector(".a10-hyphen-panel");
  const hyphenChoice = hyphenMenu.querySelector(".a10-hyphen-choice");
  const hyphenHint = hyphenMenu.querySelector(".a10-hyphen-hint");
  const currentHyphenChoice = () => hyphenMode?.value === "target" ? (hyphenLinked?.checked ? "meter" : "custom") : (hyphenMode?.value || "target");
  function showHyphenChoice() {
    const choice = currentHyphenChoice();
    hyphenChoice.value = choice;
    hyphenValue.textContent = (hyphenChoice.selectedOptions[0]?.textContent || "").replace(/（[^）]*）/g, "").trim();
    hyphenMenu.dataset.choice = choice;
    const counts = (hyphenTargets?.value || "").split(/[,、\s]+/).filter(Boolean).sort((a, b) => Number(b) - Number(a));
    hyphenHint.textContent = choice === "meter" && counts.length ? `今の拍子では ${counts.join(" と ")} のハイフンを消します。`
      : choice === "custom" ? "消すハイフンの数を入れます（複数はカンマ区切り。例：4,8）。" : "";
  }
  hyphenChoice.addEventListener("change", () => {
    const choice = hyphenChoice.value;
    const mode = choice === "meter" || choice === "custom" ? "target" : choice;
    if (hyphenMode && hyphenMode.value !== mode) { hyphenMode.value = mode; hyphenMode.dispatchEvent(new Event("change", { bubbles: true })); }
    if (mode === "target" && hyphenLinked && hyphenLinked.checked !== (choice === "meter")) {
      hyphenLinked.checked = choice === "meter";
      hyphenLinked.dispatchEvent(new Event("change", { bubbles: true }));
    }
    showHyphenChoice();
    if (choice === "custom") hyphenTargets?.focus();
  });
  removalControls?.addEventListener("change", showHyphenChoice);
  removalControls?.addEventListener("input", showHyphenChoice);
  hyphenMenu.addEventListener("toggle", showHyphenChoice);
  showHyphenChoice();

  // テキスト表示の行に重ねる層。出力のスクロールに合わせて送る
  function syncOutputScroll() {
    outputShell.style.setProperty("--a10-output-scroll-top", `${output.scrollTop}px`);
  }
  function render() {
    scheduleFit();
    outputRows.innerHTML = state.rows().map(() => "<span></span>").join("");
    syncOutputScroll();
  }
  // 03 is only as wide as its longest value plus the tag column, so the
  // 04 text starts as far left as it can. The longest line is measured in
  // the textarea's own font; with no values yet the placeholder is used.
  // The longest line is measured in a hidden copy that uses the textarea's
  // own font, so the width matches what is drawn.
  const measure = document.createElement("span");
  measure.setAttribute("aria-hidden", "true");
  measure.style.cssText = "position:absolute;left:-9999px;top:0;display:inline-block;visibility:hidden;white-space:pre;pointer-events:none;";
  // Values are measured as drawn on screen (the highlight layer shows them).
  const correctionHighlight = $("#correction-highlight");
  function drawnValueWidth() {
    if (!correctionHighlight || !correctionText.value.trim()) return 0;
    const range = document.createRange();
    range.selectNodeContents(correctionHighlight);
    const left = correctionHighlight.getBoundingClientRect().left + parseFloat(getComputedStyle(correctionHighlight).paddingLeft);
    let right = left;
    for (const rect of range.getClientRects()) right = Math.max(right, rect.right);
    return right - left;
  }
  let fitFrame = 0;
  function fitCorrectionWidth() {
    fitFrame = 0;
    if (!workspace || !correctionText) return;
    if (!wide.matches) { workspace.style.removeProperty("--a10-correction-width"); return; }
    const textStyle = getComputedStyle(correctionText);
    for (const key of ["fontFamily", "fontSize", "fontWeight", "fontStyle", "letterSpacing", "fontKerning", "fontVariantLigatures", "tabSize"]) measure.style[key] = textStyle[key];
    measure.textContent = ["4444", ...(correctionText.value.trim() ? [] : correctionText.placeholder.split("\n"))].join("\n");
    if (!measure.isConnected) document.body.append(measure);
    const longest = Math.max(measure.getBoundingClientRect().width, drawnValueWidth());
    // Grow or shrink 03 by exactly what the value area needs: the room the
    // textarea has for text now, against the longest value plus a small gap.
    const room = correctionText.clientWidth - parseFloat(textStyle.paddingLeft) - parseFloat(textStyle.paddingRight);
    const width = correctionShell.getBoundingClientRect().width + (longest + 4 - room);
    const limit = workspace.clientWidth * 0.45;
    // 新表示では①の内容で列の幅が変わらないよう199pxを下限にする（それより長い修正値がある時だけ広がる）
    const floor = globalThis.CBFLayoutChoice?.enabled ? 199 : 0;
    workspace.style.setProperty("--a10-correction-width", `${Math.ceil(Math.max(floor, Math.min(width, limit)))}px`);
  }
  function scheduleFit() {
    if (!fitFrame) fitFrame = requestAnimationFrame(fitCorrectionWidth);
  }
  // ①の枠の右下の角は、引いた向きに大きさが変わるようにする
  [".input-card", ".output-card", ".final-card"].forEach((selector) => {
    const corner = $(`${selector} > .frame-resize-corner[data-column="direct"]`);
    if (corner) corner.dataset.column = "inverse";
  });

  output.addEventListener("scroll", syncOutputScroll, { passive: true });
  correctionText?.addEventListener("input", scheduleFit);
  window.addEventListener("resize", scheduleFit);
  document.addEventListener("cbf:row-states", render);
  new w.MutationObserver(scheduleFit).observe(correctionLines, { childList: true });

  render();
}
