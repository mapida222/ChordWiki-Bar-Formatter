(() => {
  "use strict";

  // ROW-042 prototype (A-10): show "03. 行修正" and "04. 変換後" as one table
  // on PC widths. Opened only with ?rowEditA10=1, like the ROW-016/017 test
  // versions. This module owns the layout and the filter; row values, the
  // 自動／原文 switch, conversion, Undo and saving stay in app.js. Row states
  // come from window.CBFRowEditA10State, which app.js publishes only for this flag.
  if (new URLSearchParams(location.search).get("rowEditA10") !== "1") return;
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
  // Inside 「更新▼」 each action reads as a name and a one-line note.
  const menuItem = (label, note) => `<span class="a10-item-label">${label}</span><span class="a10-item-note">${note}</span>`;
  const originalUndoText = undoButton?.textContent || "";
  const originalRedoText = redoButton?.textContent || "";

  // The two rebuild actions and their help go into one 「更新▼」 menu, so the
  // shared heading keeps only ↶ ↷, 更新▼, the counts, 表示設定 and copy.
  const updateMenu = document.createElement("details");
  updateMenu.className = "a10-update-menu";
  updateMenu.innerHTML = '<summary title="この行だけ読み直す／全部の行を読み直す">↻ 更新▼</summary><div class="a10-update-items" role="group" aria-label="行修正の更新"></div>';
  const updateItems = updateMenu.querySelector(".a10-update-items");
  const menuHome = [refreshButton, rebuildButton, historyHelp].filter(Boolean).map((node) => ({ node, parent: node.parentElement, next: node.nextSibling }));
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
      if (outputTitle) outputTitle.textContent = "行修正・変換後";
      if (refreshButton) refreshButton.innerHTML = menuItem("この行だけ読み直す", "今の行の変換後から、修正値を取り直します");
      if (rebuildButton) rebuildButton.innerHTML = menuItem("全部の行を読み直す", "変換後の全行から修正値を作り直します。今の修正値は置き換わります");
      ["", "修正値", ""].forEach((text, index) => { if (correctionHeadings[index]) correctionHeadings[index].textContent = text; });
      outputHeading.insertBefore(filterGroup, outputTools);
      outputTools.insertBefore(historyActions, outputTools.firstChild);
      if (undoButton) { undoButton.textContent = "↶"; undoButton.setAttribute("aria-label", "戻す"); }
      if (redoButton) { redoButton.textContent = "↷"; redoButton.setAttribute("aria-label", "進む"); }
      historyActions.append(updateMenu);
      menuHome.forEach(({ node }) => updateItems.append(node));
    } else {
      if (outputTitle) outputTitle.innerHTML = originalTitle;
      if (rebuildButton) rebuildButton.textContent = originalRebuildText;
      if (refreshButton) refreshButton.textContent = originalRefreshText;
      correctionHeadings.forEach((span, index) => { span.textContent = originalCorrectionHeadings[index]; });
      [...menuHome].reverse().forEach(({ node, parent, next }) => parent.insertBefore(node, next && next.parentElement === parent ? next : null));
      updateMenu.remove();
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
    workspace.style.setProperty("--a10-correction-width", `${Math.ceil(Math.min(width, limit))}px`);
  }
  function scheduleFit() {
    if (!fitFrame) fitFrame = requestAnimationFrame(fitCorrectionWidth);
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
  // The 04 settings start closed on PC here; 表示設定▼ opens them.
  const settingsToggle = $("#output-settings-toggle");
  if (wide.matches && $("#output-settings-mobile")?.open) settingsToggle?.click();
  render();
  window.dispatchEvent(new Event("resize"));
})();
