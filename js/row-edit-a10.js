(() => {
  "use strict";

  // ROW-042 prototype (A-10): show "03. 行修正" and "04. 変換後" as one table
  // on PC widths. Opened only with ?rowEditA10=1, like the ROW-016/017 test
  // versions. This module owns the layout and the lock column; row values,
  // conversion, Undo and saving stay in app.js. Lock state comes from
  // window.CBFRowEditA10State, which app.js publishes only for this flag.
  if (new URLSearchParams(location.search).get("rowEditA10") !== "1") return;
  const state = window.CBFRowEditA10State;
  const $ = (selector) => document.querySelector(selector);
  const correctionShell = $("#correction-shell");
  const correctionLines = $("#correction-lines");
  const correctionGrid = $("#correction-grid");
  const correctionModes = $("#correction-modes");
  const outputCard = $(".output-card");
  const outputShell = $("#output-shell");
  const output = $("#output-text");
  const historyActions = $(".correction-history-actions");
  const rebuildButton = $("#correction-rebuild-all");
  const outputTitle = $(".output-card .compact-editor-title label");
  const outputHeading = $(".output-card .editor-heading");
  const outputTools = $(".output-card .editor-heading .editor-tools");
  const outputSettings = $("#output-settings-mobile");
  if (!state || !correctionShell || !correctionLines || !correctionGrid || !outputCard || !outputShell || !output || !historyActions || !outputHeading || !outputTools) return;

  document.documentElement.classList.add("row-edit-a10");
  const wide = window.matchMedia("(min-width: 700px)");
  // The filter uses the same three groups as the progress counts, so the
  // number on a button is the number of rows it leaves bright.
  const FILTERS = [
    { key: "all", label: "全部", title: "全部の行を表示します" },
    { key: "todo", label: "未完成", title: "鍵をかけていない行だけを濃く表示します（要確認の行は除く）" },
    { key: "check", label: "要確認", title: "修正値の数が合わない行だけを濃く表示します" }
  ];
  let filter = "all";
  let rows = [];

  const locks = document.createElement("div");
  locks.id = "row-locks";
  locks.className = "row-locks";
  locks.setAttribute("role", "group");
  locks.setAttribute("aria-label", "行ごとの完成（鍵）");
  correctionShell.insertBefore(locks, correctionLines);

  const filterGroup = document.createElement("div");
  filterGroup.className = "a10-filter";
  filterGroup.setAttribute("role", "group");
  filterGroup.setAttribute("aria-label", "表示する行");
  filterGroup.innerHTML = '<span class="a10-filter-label" aria-hidden="true">表示</span>' + FILTERS
    .map(({ key, label, title }) => `<button type="button" data-a10-filter="${key}" aria-pressed="${key === filter}" title="${title}">${label} <b>0</b></button>`)
    .join("");

  const progress = document.createElement("div");
  progress.className = "a10-progress";
  progress.setAttribute("role", "status");
  progress.setAttribute("aria-live", "polite");
  progress.innerHTML = '<span class="a10-track" aria-hidden="true"><i class="a10-track-done"></i><i class="a10-track-check"></i></span>'
    + '<span class="a10-count" data-kind="done" title="鍵をかけた行。設定を変えても書き換わりません"><i aria-hidden="true"></i>完成（鍵）<b>0</b></span>'
    + '<span class="a10-count" data-kind="check" title="修正値の数が小節の数と合わない行"><i aria-hidden="true"></i>要確認（数が合わない）<b>0</b></span>'
    + '<span class="a10-count" data-kind="todo" title="まだ鍵をかけていない行"><i aria-hidden="true"></i>未完成 <b>0</b></span>'
    + '<span class="a10-total">全体 <b>0</b>行</span>';

  const outputRows = document.createElement("div");
  outputRows.className = "a10-output-rows";
  outputRows.setAttribute("aria-hidden", "true");
  outputShell.append(outputRows);

  // The action buttons move into the shared heading on PC and go back to 03
  // on narrow screens, where the A-10 layout does not apply.
  const actionsHome = { parent: historyActions.parentElement, next: historyActions.nextSibling };
  const originalTitle = outputTitle?.innerHTML || "";
  const originalRebuildText = rebuildButton?.textContent || "";
  const correctionHeadings = [...document.querySelectorAll(".correction-column-headings span")];
  const originalCorrectionHeadings = correctionHeadings.map((span) => span.textContent);

  function applyPlacement() {
    if (wide.matches) {
      if (outputTitle) outputTitle.innerHTML = '行修正・変換後 <span>03＋04</span>';
      if (rebuildButton) rebuildButton.textContent = "↻ 変換後から復元";
      ["", "修正値", ""].forEach((text, index) => { if (correctionHeadings[index]) correctionHeadings[index].textContent = text; });
      outputHeading.insertBefore(filterGroup, outputTools);
      outputTools.insertBefore(historyActions, outputTools.firstChild);
      if (outputSettings) outputSettings.after(progress);
      else outputHeading.after(progress);
    } else {
      if (outputTitle) outputTitle.innerHTML = originalTitle;
      if (rebuildButton) rebuildButton.textContent = originalRebuildText;
      correctionHeadings.forEach((span, index) => { span.textContent = originalCorrectionHeadings[index]; });
      actionsHome.parent.insertBefore(historyActions, actionsHome.next);
      filterGroup.remove();
      progress.remove();
    }
  }

  function category(row) {
    if (!row.lockable) return "";
    if (row.tag === "check") return "check";
    return row.locked ? "done" : "todo";
  }
  function matchesFilter(row) {
    if (filter === "all") return true;
    return category(row) === filter;
  }

  function renderLocks() {
    locks.innerHTML = rows.map((row) => {
      if (!row.lockable) return '<span class="row-lock-spacer" aria-hidden="true"></span>';
      const label = row.locked ? `${row.index + 1}行目の完成を外す` : `${row.index + 1}行目を完成にする`;
      return `<button type="button" class="row-lock" data-line="${row.index}" aria-pressed="${row.locked}" aria-label="${label}" title="${row.locked ? "完成（自動の書き換えから守ります）。押すと外します" : "押すと完成にして、自動の書き換えから守ります"}"><i aria-hidden="true"></i></button>`;
    }).join("") + '<span class="row-lock-spacer" aria-hidden="true"></span><span class="row-lock-spacer" aria-hidden="true"></span>';
  }
  function markRows(container, selector) {
    const items = container.querySelectorAll(selector);
    rows.forEach((row, index) => {
      const item = items[index];
      if (!item) return;
      item.classList.toggle("a10-locked", row.locked);
      item.classList.toggle("a10-dim", !matchesFilter(row));
    });
  }
  function renderOutputRows() {
    outputRows.innerHTML = rows.map((row) => `<span class="${matchesFilter(row) ? "" : "a10-dim"}"></span>`).join("");
    syncOutputScroll();
  }
  function renderProgress() {
    const counts = { done: 0, check: 0, todo: 0 };
    let total = 0;
    rows.forEach((row) => {
      const kind = category(row);
      if (!kind) return;
      counts[kind] += 1;
      total += 1;
    });
    Object.entries(counts).forEach(([kind, count]) => {
      const target = progress.querySelector(`[data-kind="${kind}"] b`);
      if (target) target.textContent = String(count);
    });
    progress.querySelector(".a10-total b").textContent = String(total);
    const filterCounts = { all: total, todo: counts.todo, check: counts.check };
    filterGroup.querySelectorAll("button[data-a10-filter] b").forEach((target) => {
      target.textContent = String(filterCounts[target.parentElement.dataset.a10Filter]);
    });
    progress.querySelector(".a10-track-done").style.width = total ? `${(counts.done / total) * 100}%` : "0%";
    progress.querySelector(".a10-track-check").style.width = total ? `${(counts.check / total) * 100}%` : "0%";
  }
  function render() {
    rows = state.rows();
    renderLocks();
    markRows(correctionLines, ":scope > span:not(.line-number-spacer)");
    markRows(correctionGrid, ":scope > .correction-grid-row:not(.correction-grid-spacer)");
    renderOutputRows();
    renderProgress();
    filterGroup.querySelectorAll("button").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.a10Filter === filter));
    });
  }
  function syncOutputScroll() {
    outputShell.style.setProperty("--a10-output-scroll-top", `${output.scrollTop}px`);
  }

  locks.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-line]");
    if (button) state.toggleLock(Number(button.dataset.line));
  });
  filterGroup.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-a10-filter]");
    if (!button) return;
    filter = button.dataset.a10Filter;
    render();
  });
  output.addEventListener("scroll", syncOutputScroll, { passive: true });
  document.addEventListener("cbf:row-states", render);
  wide.addEventListener?.("change", () => {
    applyPlacement();
    window.dispatchEvent(new Event("resize"));
  });
  // Line numbers and row grid are redrawn by app.js on every edit; the
  // mode column redraw that follows sends cbf:row-states, but a redraw
  // without it (for example a resize) must not drop the lock colors.
  new MutationObserver(() => {
    markRows(correctionLines, ":scope > span:not(.line-number-spacer)");
    markRows(correctionGrid, ":scope > .correction-grid-row:not(.correction-grid-spacer)");
  }).observe(correctionLines, { childList: true });

  applyPlacement();
  render();
  window.dispatchEvent(new Event("resize"));
})();
