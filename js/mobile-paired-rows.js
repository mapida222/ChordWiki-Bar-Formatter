(function () {
  "use strict";
  // LAYOUT-040 prototype: on narrow screens, show "03. 行修正" (left, fixed)
  // and "04. 変換後" (right, horizontally scrollable) side by side so the same
  // row can be compared at a glance. This module only owns layout: it never
  // changes values, selection, slots, Undo or conversion. Row editing itself
  // stays in the existing mobile focus mode (mobile-correction-focus.js).
  const $ = (selector) => document.querySelector(selector);
  const workspace = $(".workspace");
  const toggle = $("#paired-rows-toggle");
  const correctionCard = $(".correction-card");
  const outputCard = $(".output-card");
  const correction = $("#correction-text");
  const output = $("#output-text");
  const outputSettingsToggle = $("#output-settings-toggle");
  if (!workspace || !toggle || !correctionCard || !outputCard || !correction || !output) return;
  const correctionShell = correction.closest(".editor-shell");
  const outputShell = output.closest(".editor-shell");
  if (!correctionShell || !outputShell) return;
  const narrow = window.matchMedia("(max-width: 699px)");
  let enabled = true;
  let settingsCollapsed = false;
  let lineIndex = -1;
  let framePending = false;

  const isActive = () => enabled && narrow.matches;
  // The existing row-edit mode lifts 03 into a short overlay. While it is open
  // the two editors no longer share a row height, so scrolling follows the
  // stacked layout's rules until "完了".
  const isPairing = () => isActive() && !correctionCard.classList.contains("mobile-correction-active");
  const shiftOf = (shell) => Number.parseFloat(shell.style.getPropertyValue("--paired-shift")) || 0;

  function alignShells() {
    // Compare the natural (unshifted) tops of both editors and push the higher
    // one down so row 1 of 03 and row 1 of 04 start on the same line.
    const correctionTop = correctionShell.getBoundingClientRect().top - shiftOf(correctionShell);
    const outputTop = outputShell.getBoundingClientRect().top - shiftOf(outputShell);
    const difference = Math.round((outputTop - correctionTop) * 10) / 10;
    correctionShell.style.setProperty("--paired-shift", `${Math.max(0, difference)}px`);
    outputShell.style.setProperty("--paired-shift", `${Math.max(0, -difference)}px`);
  }
  function clearAlignment() {
    for (const shell of [correctionShell, outputShell]) shell.style.removeProperty("--paired-shift");
    for (const textarea of [correction, output]) textarea.parentElement.classList.remove("paired-band-visible");
  }
  function updateBand() {
    for (const textarea of [correction, output]) {
      const layer = textarea.parentElement;
      const rows = Math.max(1, textarea.value.split(/\r\n|\r|\n/).length);
      if (lineIndex < 0 || lineIndex >= rows) {
        layer.classList.remove("paired-band-visible");
        continue;
      }
      const computed = window.getComputedStyle(textarea);
      const lineHeight = Number.parseFloat(computed.lineHeight) || 26;
      const paddingTop = Number.parseFloat(computed.paddingTop) || 0;
      layer.style.setProperty("--paired-band-top", `${paddingTop + lineIndex * lineHeight - textarea.scrollTop}px`);
      layer.style.setProperty("--paired-band-height", `${lineHeight}px`);
      layer.classList.add("paired-band-visible");
    }
  }
  function refresh() {
    framePending = false;
    if (!isPairing()) {
      if (!isActive()) clearAlignment();
      return;
    }
    alignShells();
    // Back from the row-edit overlay, 04 rejoins the rows that 03 shows.
    const outputMax = Math.max(0, output.scrollHeight - output.clientHeight);
    const target = Math.min(correction.scrollTop, outputMax);
    if (Math.abs(output.scrollTop - target) > 1) output.scrollTop = target;
    updateBand();
  }
  function schedule() {
    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(refresh);
  }
  function apply() {
    const active = isActive();
    workspace.classList.toggle("paired-rows", active);
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.textContent = enabled ? "上下に並べる" : "左右に並べる";
    toggle.title = enabled ? "行修正と変換後を上下に並べて表示します" : "行修正と変換後を左右に並べ、同じ行を横に並べて表示します";
    // The result settings are tall in a half-width column. Close them once when
    // the paired view starts; the user can reopen them from the same toggle.
    if (active && !settingsCollapsed && outputSettingsToggle?.getAttribute("aria-expanded") === "true") {
      outputSettingsToggle.click();
      settingsCollapsed = true;
    }
    if (!active) clearAlignment();
    schedule();
  }

  toggle.addEventListener("click", () => {
    enabled = !enabled;
    apply();
  });
  document.addEventListener("cbf:linked-position", (event) => {
    lineIndex = Number.isInteger(event.detail?.lineIndex) ? event.detail.lineIndex : -1;
    schedule();
  });
  for (const textarea of [correction, output]) {
    textarea.addEventListener("scroll", schedule, { passive: true });
    textarea.addEventListener("input", schedule);
  }
  narrow.addEventListener("change", apply);
  window.addEventListener("resize", schedule);
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(schedule);
    // Watching both cards catches any change above either editor (headings,
    // settings, warnings, fonts). A new shift resizes a card once more, and the
    // next measurement then finds the same shift, so this settles at once.
    for (const selector of [".correction-card", ".output-card", "#output-settings-mobile", "#measure-capacity-warning"]) {
      const element = $(selector);
      if (element) observer.observe(element);
    }
  }
  window.CBFPairedRows = { isActive: isPairing };
  apply();
}());
