(() => {
  "use strict";

  // ROW-042 prototype (A-10): show "03. 行修正" and "04. 変換後" as one table
  // on PC widths. Opened only with ?rowEditA10=1, like the ROW-016/017 test
  // versions. This module owns the layout and the filter; row values, the
  // 自動／原文 switch, conversion, Undo and saving stay in app.js. Row states
  // come from window.CBFRowEditA10State, which app.js publishes only for this flag.
  if (window.CBFLayoutChoice?.enabled !== true && new URLSearchParams(location.search).get("rowEditA10") !== "1") return;
  const state = window.CBFRowEditA10State;
  const $ = (selector) => document.querySelector(selector);
  const correctionShell = $("#correction-shell");
  const correctionLines = $("#correction-lines");
  const correctionGrid = $("#correction-grid");
  const outputCard = $(".output-card");
  const outputShell = $("#output-shell");
  const output = $("#output-text");
  const historyActions = $(".correction-history-actions");
  const rebuildButton = $("#correction-rebuild-all");
  const outputTitle = $(".output-card .compact-editor-title label");
  const outputHeading = $(".output-card .editor-heading");
  const outputTools = $(".output-card .editor-heading .editor-tools");
  const correctionText = $("#correction-text");
  const correctionModes = $("#correction-modes");
  const undoButton = $("#correction-undo");
  const redoButton = $("#correction-redo");
  const refreshButton = $("#correction-refresh-line");
  const historyHelp = historyActions.querySelector(".context-help");
  const workspace = $(".workspace");
  if (!state || !correctionShell || !correctionLines || !correctionGrid || !outputCard || !outputShell || !output || !historyActions || !outputHeading || !outputTools) return;

  document.documentElement.classList.add("row-edit-a10");
  const wide = window.matchMedia("(min-width: 700px)");
  // 自動 is the default; the filter only picks out the rows that do not
  // follow it and the rows whose count needs a look.
  const FILTERS = [
    { key: "all", label: "全部", title: "全部の行を表示します" },
    { key: "own", label: "原文・直接編集", title: "原文と直接編集の行だけを濃く表示します" },
    { key: "check", label: "要確認", title: "修正値の数が合わない行だけを濃く表示します" }
  ];
  let filter = "all";
  let rows = [];

  const filterGroup = document.createElement("div");
  filterGroup.className = "a10-filter";
  filterGroup.setAttribute("role", "group");
  filterGroup.setAttribute("aria-label", "表示する行");
  filterGroup.innerHTML = FILTERS
    .map(({ key, label, title }) => `<button type="button" data-a10-filter="${key}" aria-pressed="${key === filter}" title="${title}">${label} <b>0</b></button>`)
    .join("");

  const outputRows = document.createElement("div");
  outputRows.className = "a10-output-rows";
  outputRows.setAttribute("aria-hidden", "true");
  outputShell.append(outputRows);

  // The action buttons move into the shared heading on PC and go back to 03
  // on narrow screens, where the A-10 layout does not apply.
  const actionsHome = { parent: historyActions.parentElement, next: historyActions.nextSibling };
  const originalTitle = outputTitle?.innerHTML || "";
  const originalRebuildText = rebuildButton?.textContent || "";
  const originalRefreshText = refreshButton?.textContent || "";
  const originalUndoText = undoButton?.textContent || "";
  const originalRedoText = redoButton?.textContent || "";

  // The often-used 「この行を更新」 stays in the shared heading. The full
  // rebuild and the 04 display settings go into one 「その他▼」 menu, so the
  // heading reads ↶ ↷, この行を更新, the counts, その他▼ and copy.
  const updateMenu = document.createElement("details");
  updateMenu.className = "a10-update-menu";
  updateMenu.innerHTML = '<summary title="変換後から行修正を復元・表示設定">その他▼</summary><div class="a10-update-items" role="group" aria-label="行修正の操作と表示設定"><div class="a10-menu-section">表示設定</div></div>';
  const updateItems = updateMenu.querySelector(".a10-update-items");
  const settingsSection = updateMenu.querySelector(".a10-menu-section");
  const settingsRow = $("#output-settings-mobile .output-settings-row");
  const editGuidance = $(".output-edit-guidance");
  const copyButton = $("#copy-output");
  // Inside その他▼ the hyphen setting is one line with its current choice;
  // the line opens the controls. Here the choices read 省略しない / 拍子合わせ /
  // カスタム / できるだけ省略 / すべて省略: 拍子合わせ is the existing 指定数だけ省略
  // with 初期設定値を使う on (4/4 → 8と4, 6/8 → 6と3), カスタム the same with it off
  // and the count typed in. The app's own select and checkbox stay the source.
  const removalControls = $("#output-settings-mobile .removal-controls");
  const hyphenMode = $("#lyric-hyphen-mode");
  const hyphenTargets = $("#hyphen-removal-targets");
  const hyphenLinked = $("#hyphen-removal-linked");
  const hyphenMenu = document.createElement("details");
  hyphenMenu.className = "a10-hyphen-menu";
  hyphenMenu.innerHTML = '<summary>歌詞行のハイフン：<span class="a10-hyphen-value"></span></summary><div class="a10-hyphen-panel"><select class="a10-hyphen-choice" aria-label="歌詞行のハイフン"><option value="show">省略しない</option><option value="meter">拍子合わせ（おすすめ）</option><option value="custom">カスタム</option><option value="minimize">できるだけ省略</option><option value="all">すべて省略</option></select><p class="a10-hyphen-hint"></p></div>';
  // The 「?」 help speaks of 拍子合わせ and カスタム while the menu shows them;
  // narrow screens keep the app's own text.
  const hyphenHelp = $("#help-tip-lyric-hyphens");
  const originalHyphenHelp = hyphenHelp?.innerHTML || "";
  const a10HyphenHelp = '<strong class="context-help-title">③ 変換後：歌詞行のハイフン</strong>歌詞行に付いたハイフンの表示方法を選びます。<br>「省略しない」：すべてのハイフンを表示します。<br>「拍子合わせ」：曲の拍子に合わせた長さを省略します（4/4拍子は8と4、6/8拍子は6と3、それ以外はコード直後のハイフン数）。<br>「カスタム」：入力した長さだけ省略します。複数指定はカンマ区切りで入力します（例：4,8）。<br>拍子合わせとカスタムは、小節の中のハイフンが指定した長さでそろっているときだけ省略します。<br>「できるだけ省略」：コードチェンジの位置が必要な箇所を残して省略します。<br>「すべて省略」：タイミング情報も含めて省略します。<br>「できるだけ省略」と「すべて省略」でも、歌詞のない小節のハイフンは残します。';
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
  updateMenu.addEventListener("toggle", showHyphenChoice);
  const menuHome = [refreshButton, rebuildButton, historyHelp, settingsRow, removalControls, editGuidance].filter(Boolean).map((node) => ({ node, parent: node.parentElement, next: node.nextSibling }));
  updateItems.addEventListener("click", (event) => {
    if (event.target.closest("button:not(.context-help-button)")) updateMenu.open = false;
  });
  document.addEventListener("click", (event) => {
    if (updateMenu.open && !updateMenu.contains(event.target)) updateMenu.open = false;
  });
  const correctionHeadings = [...document.querySelectorAll(".correction-column-headings span")];
  const originalCorrectionHeadings = correctionHeadings.map((span) => span.textContent);

  function applyPlacement() {
    if (wide.matches) {
      if (outputTitle) outputTitle.innerHTML = "03. 行修正・変換後 <span>/ ROW EDIT</span>";
      if (refreshButton) refreshButton.textContent = originalRefreshText;
      if (rebuildButton) rebuildButton.textContent = originalRebuildText;
      ["", "修正値", ""].forEach((text, index) => { if (correctionHeadings[index]) correctionHeadings[index].textContent = text; });
      outputHeading.insertBefore(filterGroup, outputTools);
      outputTools.insertBefore(historyActions, outputTools.firstChild);
      if (undoButton) { undoButton.textContent = "↶"; undoButton.setAttribute("aria-label", "戻す"); }
      if (redoButton) { redoButton.textContent = "↷"; redoButton.setAttribute("aria-label", "進む"); }
      if (refreshButton) historyActions.append(refreshButton);
      outputTools.insertBefore(updateMenu, copyButton && copyButton.parentElement === outputTools ? copyButton : null);
      [rebuildButton, historyHelp].filter(Boolean).forEach((node) => updateItems.insertBefore(node, settingsSection));
      [settingsRow, editGuidance].filter(Boolean).forEach((node) => updateItems.append(node));
      if (settingsRow && removalControls) { settingsRow.append(hyphenMenu); hyphenPanel.insertBefore(removalControls, hyphenHint); }
      if (hyphenHelp) hyphenHelp.innerHTML = a10HyphenHelp;
      showHyphenChoice();
    } else {
      if (outputTitle) outputTitle.innerHTML = originalTitle;
      if (rebuildButton) rebuildButton.textContent = originalRebuildText;
      if (refreshButton) refreshButton.textContent = originalRefreshText;
      correctionHeadings.forEach((span, index) => { span.textContent = originalCorrectionHeadings[index]; });
      [...menuHome].reverse().forEach(({ node, parent, next }) => parent.insertBefore(node, next && next.parentElement === parent ? next : null));
      hyphenMenu.remove();
      updateMenu.remove();
      if (hyphenHelp) hyphenHelp.innerHTML = originalHyphenHelp;
      if (undoButton) { undoButton.textContent = originalUndoText; undoButton.removeAttribute("aria-label"); }
      if (redoButton) { redoButton.textContent = originalRedoText; redoButton.removeAttribute("aria-label"); }
      actionsHome.parent.insertBefore(historyActions, actionsHome.next);
      filterGroup.remove();
    }
  }

  function category(row) {
    if (!row.switchable) return "";
    if (row.tag === "check") return "check";
    return row.tag === "direct" || row.tag === "source" ? "own" : "auto";
  }
  function matchesFilter(row) {
    return filter === "all" || category(row) === filter;
  }
  function markRows(container, selector) {
    const items = container.querySelectorAll(selector);
    rows.forEach((row, index) => {
      const item = items[index];
      if (item) item.classList.toggle("a10-dim", !matchesFilter(row));
    });
  }
  function renderOutputRows() {
    outputRows.innerHTML = rows.map((row) => `<span class="${matchesFilter(row) ? "" : "a10-dim"}"></span>`).join("");
    syncOutputScroll();
  }
  function renderCounts() {
    const counts = { all: rows.filter((row) => row.switchable).length, own: 0, check: 0 };
    rows.forEach((row) => {
      const kind = category(row);
      if (kind === "own" || kind === "check") counts[kind] += 1;
    });
    // A kind with no rows is not offered; with none at all the filter hides.
    if (filter !== "all" && !counts[filter]) filter = "all";
    filterGroup.hidden = !counts.own && !counts.check;
    filterGroup.querySelectorAll("button[data-a10-filter]").forEach((button) => {
      button.hidden = button.dataset.a10Filter !== "all" && !counts[button.dataset.a10Filter];
      button.querySelector("b").textContent = String(counts[button.dataset.a10Filter]);
      button.setAttribute("aria-pressed", String(button.dataset.a10Filter === filter));
    });
  }
  function render() {
    scheduleFit();
    rows = state.rows();
    renderCounts();
    markRows(correctionLines, ":scope > span:not(.line-number-spacer)");
    markRows(correctionGrid, ":scope > .correction-grid-row:not(.correction-grid-spacer)");
    renderOutputRows();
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
  // 案3 layout: the side column (02, symbol guide, support, related tools)
  // is on the right, so its first frame starts where the 03 table frame
  // starts. The corners of 01, 03 and 05 now sit on the divider, so dragging
  // them right narrows the side column.
  const sideStack = $(".left-lower-stack");
  const inputCard = $(".input-card");
  const inputShell = $("#input-shell");
  const settingsShell = $("#settings-shell");
  [".input-card", ".output-card", ".final-card"].forEach((selector) => {
    const corner = $(`${selector} > .frame-resize-corner[data-column="direct"]`);
    if (corner) corner.dataset.column = "inverse";
  });
  let alignFrame = 0;
  function alignSideStack() {
    alignFrame = 0;
    if (!workspace || !sideStack || !outputShell) return;
    if (!wide.matches) { workspace.style.removeProperty("--a10-side-offset"); workspace.style.removeProperty("--a10-input-shift"); return; }
    // 01 sits at the bottom of the first row and 02 at its top, so their
    // frames can start a few pixels apart; lift 01 to start with 02.
    if (inputShell && settingsShell) {
      const shift = parseFloat(workspace.style.getPropertyValue("--a10-input-shift")) || 0;
      const lift = Math.min(0, Math.round(settingsShell.getBoundingClientRect().top - (inputShell.getBoundingClientRect().top - shift)));
      if (Math.abs(lift - shift) >= 1 || !workspace.style.getPropertyValue("--a10-input-shift")) workspace.style.setProperty("--a10-input-shift", `${lift}px`);
    }
    const current = parseFloat(workspace.style.getPropertyValue("--a10-side-offset")) || 0;
    const offset = Math.max(0, Math.round(outputShell.getBoundingClientRect().top - (sideStack.getBoundingClientRect().top - current)));
    if (Math.abs(offset - current) >= 1 || !workspace.style.getPropertyValue("--a10-side-offset")) workspace.style.setProperty("--a10-side-offset", `${offset}px`);
  }
  function scheduleAlign() {
    if (!alignFrame) alignFrame = requestAnimationFrame(alignSideStack);
  }
  function syncOutputScroll() {
    outputShell.style.setProperty("--a10-output-scroll-top", `${output.scrollTop}px`);
  }

  filterGroup.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-a10-filter]");
    if (!button) return;
    filter = button.dataset.a10Filter;
    render();
  });
  output.addEventListener("scroll", syncOutputScroll, { passive: true });
  correctionText?.addEventListener("input", scheduleFit);
  window.addEventListener("resize", scheduleFit);
  window.addEventListener("resize", scheduleAlign);
  if (outputCard && "ResizeObserver" in window) new ResizeObserver(scheduleAlign).observe(outputCard);
  document.addEventListener("cbf:row-states", render);
  wide.addEventListener?.("change", () => {
    applyPlacement();
    window.dispatchEvent(new Event("resize"));
  });
  // Line numbers and row grid are redrawn by app.js on every edit; the
  // mode column redraw that follows sends cbf:row-states, but a redraw
  // without it (for example a resize) must not drop the filter shading.
  new MutationObserver(() => {
    scheduleFit();
    markRows(correctionLines, ":scope > span:not(.line-number-spacer)");
    markRows(correctionGrid, ":scope > .correction-grid-row:not(.correction-grid-spacer)");
  }).observe(correctionLines, { childList: true });

  applyPlacement();
  render();
  window.dispatchEvent(new Event("resize"));
  scheduleAlign();
})();
