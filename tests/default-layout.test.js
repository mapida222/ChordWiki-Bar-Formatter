"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "js", "formatter", "app.js"), "utf8");
const css = fs.readFileSync(path.join(root, "css", "style.css"), "utf8");
const html = fs.readFileSync(path.join(root, "old.html"), "utf8");
const entry = fs.readFileSync(path.join(root, "js", "entries", "main.js"), "utf8");

assert(html.includes('id="display-settings-shell" class="display-settings-shell display-collapsed"'), "01 must render collapsed before JavaScript starts");
assert(html.includes('id="settings-panel" class="settings-panel settings-compact settings-examples-closed"'), "02 must render open with usage examples collapsed for first-time users");
assert(html.includes('id="settings-toggle" class="text-button" type="button" aria-expanded="true"'), "02 must expose its settings by default");
assert(html.includes('id="settings-example-toggle" class="text-button settings-example-toggle" type="button" aria-expanded="false">説明・使用例▼'), "the explanation toggle must be visible while settings are open");
assert(app.includes('setDisplaySettingsOpen(savedDisplayPanel === "true", false);'), "01 must stay collapsed when no preference has been saved");
assert(app.includes('const LAYOUT_STORAGE_KEY = "chordWikiBarFormatter.editorLayout.v4";'), "the wider layout must not inherit incompatible saved dimensions");
const saveLayoutBody = app.slice(app.indexOf("function saveLayout()"), app.indexOf("function resetLayout()"));
assert(saveLayoutBody.includes("if (rowEditA10Enabled) return;"), "the new page must not overwrite the old page's saved column width with its own measurements");
const restoreLayoutBody = app.slice(app.indexOf("function restoreLayout()"), app.indexOf("const resizeScrollEditors"));
assert(restoreLayoutBody.includes("if (rowEditA10Enabled) return;"), "the new page must not apply or re-save the old page's saved layout");
assert(app.includes('const DISPLAY_PANEL_STORAGE_KEY = "chordWikiBarFormatter.displayPanelOpen.v4";'), "the display popover must start collapsed once after moving into the 02 heading");
assert(app.includes('const SETTINGS_EXAMPLES_OPEN_STORAGE_KEY = "chordWikiBarFormatter.settingsExamplesOpen.v1";'), "the settings examples need a dedicated persisted preference");
assert(app.includes('setSettingsExamplesOpen(savedSettingsExamples === "true", false);'), "missing and saved-false examples must stay closed while saved-true remains open");
assert(app.includes('if (save) localStorage.setItem(SETTINGS_EXAMPLES_OPEN_STORAGE_KEY, String(settingsExamplesOpen));'), "the settings examples preference must be saved when toggled");
assert(app.includes('setDisplaySettingsOpen(false);') && app.includes('setSettingsMode("compact");'), "layout reset must restore the settings panel to its default open state");
assert(app.includes('setSettingsExamplesOpen(false);'), "layout reset must restore collapsed usage examples");
assert(css.includes("--top-editor-height: clamp(210px, 24vh, 230px)"), "the source editor must use the compact default height");
assert(css.includes("--left-column-width: clamp(220px, 28%, 360px)"), "the left control and row-edit column must stay usable on a narrow screen");
assert(css.includes("grid-template-columns: var(--left-column-width) minmax(0, 1fr)"), "the right column must compress before the left control column does");
assert(app.includes("Math.max(220, Math.min(width, Math.max(220, workspaceWidth - 10)))"), "manual column resizing must preserve the left-column baseline on a narrow screen");
assert(app.includes('elements.correctionCard.getBoundingClientRect().top - elements.settingsShell.getBoundingClientRect().top - 10'), "02 must be bounded above the visible 03 heading, including after resizing");
assert(css.includes('max-height: var(--settings-available-height, 260px)'), "saved settings heights must respect the space above 03");
assert(css.includes('grid-template-rows: minmax(260px, auto)'), "shrinking 01 must reserve enough space for the settings controls above 03");
assert(css.includes('#settings-body:not([hidden]) { margin-top: 4px; min-height: 0; overflow-y: auto;'), "long settings and examples must scroll inside 02");
assert(html.includes('id="settings-body" tabindex="0" role="region" aria-label="初期設定の項目"'), "keyboard users must be able to reach and scroll the settings region");
assert(app.includes('`${outputTop - correctionTop}px`'), "only row 03 may shift to align its editor top with row 04");
assert(css.includes(".correction-history-actions button { width: 100%; min-width: 0; min-height: 25px;"), "row-edit actions must use compact bordered buttons");
assert(css.includes("border: 1px solid var(--line); border-radius: 4px;"), "row-edit action buttons must retain clear rounded outlines");
assert(css.includes(".settings-column-resize-edge { top: 0; bottom: 0; }"), "the settings panel must expose a vertical resize edge");
assert(css.includes(".settings-panel.settings-closed .settings-reset-button, .settings-panel.settings-closed .settings-footer-actions, .settings-panel.settings-closed .settings-example-toggle { display: none; }"), "a closed 03 panel must hide the usage-example control even before JavaScript initializes");
assert(css.includes(".settings-panel.settings-closed { height: auto; min-height: 0; overflow: visible; }"), "a closed settings panel must keep its heading and open button visible");
assert(css.includes(".settings-panel.settings-closed .settings-shell { height: auto !important; overflow: hidden; }"), "a closed settings shell must not leak a saved height");
assert(app.includes("elements.settingsShell.style.removeProperty(\"height\");"), "settings open/close must clear saved manual height");
assert(/href="css\/style\.css\?v=\d{8}-\d+"/.test(html), "the browser must load a versioned stylesheet without pinning one release number");
assert(css.includes(".app-logo { width: min(420px, 48vw);"), "the logo must stay left-aligned while leaving room for header actions");
assert(css.includes(".app-header .eyebrow") && css.includes("white-space: nowrap"), "the app subtitle must stay on one line");
assert(css.includes(".header-secondary-actions .help-open-button") && css.includes("min-height: 29px") && css.includes("line-height: 28px"), "wrapped header buttons must grow to about 58px across two lines");
assert(css.includes("flex: 1 1 auto") && css.includes("white-space: normal"), "header buttons must shrink horizontally before wrapping their labels");
assert(html.includes('type="module" src="/js/entries/main.js"'));
assert(entry.includes('import "../formatter/app.js"'));

console.log("PASS: LAYOUT-003 compact default layout and clear row-edit context frame");

{
  const vm = require('node:vm');
  const initialMode = app.match(/setSettingsMode\(window\.matchMedia\("\(max-width: 699px\)"\)\.matches \? "closed" : "compact"\);/);
  assert(initialMode, 'initial settings must be closed on phones and open on desktop');
  for (const [matches, expected] of [[true, 'closed'], [false, 'compact']]) {
    let actual;
    vm.runInNewContext(initialMode[0], { window: { matchMedia: () => ({ matches }) }, setSettingsMode: mode => { actual = mode; } });
    assert.equal(actual, expected);
  }
  const summaryFunction = app.match(/  function updateSettingsSummary\(values\) \{[\s\S]*?\n  \}/);
  assert(summaryFunction, 'collapsed settings must show current values');
  const summary = {};
  vm.runInNewContext(summaryFunction[0] + '\nupdateSettingsSummary(values);', {
    $: () => summary, values: { measureCapacity: 6, hyphenUnit: 3, hyphenSpacing: 0 }
  });
  assert.equal(summary.textContent, '1小節：6 ／ コード直後：3 ／ 区切り：0');
  assert(app.includes('updateSettingsSummary(values);'), 'restored settings must update the summary');
  assert(app.includes('if (result.valid) updateSettingsSummary(result.values);'), 'edited settings must update the summary');
}
