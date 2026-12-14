"use strict";
// LAYOUT-040: narrow screens pair "03. 行修正" and "04. 変換後" row by row.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const root = path.join(__dirname, "..");
const source = fs.readFileSync(path.join(root, "js/mobile-paired-rows.js"), "utf8");
const app = fs.readFileSync(path.join(root, "js/app.js"), "utf8");
const css = fs.readFileSync(path.join(root, "style.css"), "utf8");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const main = fs.readFileSync(path.join(root, "js/entries/main.js"), "utf8");

function harness({ narrow = true } = {}) {
  function target() {
    const listeners = {};
    return { addEventListener(type, fn) { (listeners[type] ||= []).push(fn); }, fire(type, event = {}) { for (const fn of listeners[type] || []) fn(event); } };
  }
  function element(extra = {}) {
    const classes = new Set();
    const attrs = {};
    const props = {};
    return Object.assign(target(), {
      textContent: "", title: "", value: "", scrollTop: 0, top: 0,
      style: { setProperty(n, v) { props[n] = v; }, removeProperty(n) { delete props[n]; }, getPropertyValue(n) { return props[n] || ""; } },
      classList: { add(c) { classes.add(c); }, remove(c) { classes.delete(c); }, contains(c) { return classes.has(c); }, toggle(c, on) { if (on) classes.add(c); else classes.delete(c); } },
      setAttribute(k, v) { attrs[k] = String(v); }, getAttribute(k) { return attrs[k] ?? null; },
      getBoundingClientRect() { return { top: this.top + (Number.parseFloat(props["--paired-shift"]) || 0) }; },
      props
    }, extra);
  }
  const correctionShell = element({ top: 200 });
  const outputShell = element({ top: 236 });
  const correctionLayer = element();
  const outputLayer = element();
  const correction = element({ parentElement: correctionLayer, closest: () => correctionShell, value: "a\nb\nc\nd" });
  const output = element({ parentElement: outputLayer, closest: () => outputShell, value: "A\nB\nC\nD" });
  const settingsToggle = element();
  settingsToggle.setAttribute("aria-expanded", "true");
  let settingsClicks = 0;
  settingsToggle.click = () => { settingsClicks += 1; settingsToggle.setAttribute("aria-expanded", "false"); };
  const toggle = element();
  const nodes = {
    ".workspace": element(), "#paired-rows-toggle": toggle, ".correction-card": element(), ".output-card": element(),
    "#correction-text": correction, "#output-text": output, "#output-settings-toggle": settingsToggle
  };
  const doc = Object.assign(target(), { querySelector: (s) => nodes[s] || null });
  const media = Object.assign(target(), { matches: narrow });
  const frames = [];
  const win = Object.assign(target(), {
    matchMedia: () => media, requestAnimationFrame(fn) { frames.push(fn); },
    getComputedStyle: () => ({ lineHeight: "26.4px", paddingTop: "10px" })
  });
  vm.runInNewContext(source, { window: win, document: doc });
  const flush = () => { while (frames.length) frames.splice(0).forEach((fn) => fn()); };
  return { win, doc, nodes, media, flush, correctionShell, outputShell, correctionLayer, outputLayer, toggle, settingsClicks: () => settingsClicks };
}

// Narrow: paired by default, the higher editor is pushed down to the lower one.
let h = harness();
h.flush();
assert.ok(h.nodes[".workspace"].classList.contains("paired-rows"));
assert.equal(h.toggle.getAttribute("aria-pressed"), "true");
assert.equal(h.toggle.textContent, "上下に並べる");
assert.equal(h.correctionShell.props["--paired-shift"], "36px");
assert.equal(h.outputShell.props["--paired-shift"], "0px");
assert.equal(h.correctionShell.getBoundingClientRect().top, h.outputShell.getBoundingClientRect().top);
assert.equal(h.settingsClicks(), 1, "the half-width result settings close once when the paired view starts");
// Re-measuring after alignment must not drift.
h.win.fire("resize");
h.flush();
assert.equal(h.correctionShell.props["--paired-shift"], "36px");

// The selected row is drawn at the same height on both sides.
h.nodes["#correction-text"].scrollTop = 26.4;
h.doc.fire("cbf:linked-position", { detail: { lineIndex: 2 } });
h.flush();
for (const layer of [h.correctionLayer, h.outputLayer]) {
  assert.ok(layer.classList.contains("paired-band-visible"));
  assert.equal(layer.props["--paired-band-height"], "26.4px");
}
assert.equal(h.correctionLayer.props["--paired-band-top"], `${10 + 2 * 26.4 - 26.4}px`);
assert.equal(h.outputLayer.props["--paired-band-top"], `${10 + 2 * 26.4}px`);
h.doc.fire("cbf:linked-position", { detail: { lineIndex: 9 } });
h.flush();
assert.ok(!h.outputLayer.classList.contains("paired-band-visible"), "rows past the end show no band");

// The toggle restores the stacked layout and clears every layout value it set.
h.toggle.fire("click");
h.flush();
assert.ok(!h.nodes[".workspace"].classList.contains("paired-rows"));
assert.equal(h.toggle.getAttribute("aria-pressed"), "false");
assert.equal(h.correctionShell.props["--paired-shift"], undefined);
h.toggle.fire("click");
h.flush();
assert.ok(h.nodes[".workspace"].classList.contains("paired-rows"));
assert.equal(h.settingsClicks(), 1, "settings are closed only once, the user's later choice is kept");

// While the row-edit overlay is open, 03 and 04 do not share rows.
h.nodes[".correction-card"].classList.add("mobile-correction-active");
assert.equal(h.win.CBFPairedRows.isActive(), false, "pixel following pauses in the row-edit overlay");
h.nodes[".correction-card"].classList.remove("mobile-correction-active");
h.nodes["#correction-text"].scrollTop = 52.8;
h.nodes["#output-text"].scrollTop = 0;
h.nodes["#output-text"].scrollHeight = 500; h.nodes["#output-text"].clientHeight = 300;
h.win.fire("resize");
h.flush();
assert.equal(h.win.CBFPairedRows.isActive(), true);
assert.equal(h.nodes["#output-text"].scrollTop, 52.8, "after 完了, 04 rejoins the rows shown in 03");

// Wide screens never pair, and leaving the narrow width clears the layout.
h.media.matches = false;
h.media.fire("change");
h.flush();
assert.ok(!h.nodes[".workspace"].classList.contains("paired-rows"));
h = harness({ narrow: false });
h.flush();
assert.ok(!h.nodes[".workspace"].classList.contains("paired-rows"));
assert.equal(h.settingsClicks(), 0);

// Wiring that the module relies on.
assert.ok(html.includes('id="paired-rows-toggle"'), "the 03 heading needs the layout toggle");
assert.ok(main.indexOf('"../mobile-paired-rows.js"') > main.indexOf('"../app.js"'), "the module loads after app.js");
assert.ok(app.includes("window.CBFPairedRows?.isActive()"), "03/04 follow each other by pixel in the paired view");
assert.ok(app.includes("const nextLeft = keepLeft ? other.scrollLeft"), "sideways scroll of 04 must not move 03");
assert.ok(app.includes("pairedLayout && editor === elements.correction ? elements.output : editor"), "04 is the sideways reference when 03 scrolls");
assert.ok(css.includes(".paired-rows .correction-card, .paired-rows .output-card { align-self: start;"), "cards must not stretch to the taller neighbour");
assert.ok(css.includes(".paired-rows .correction-card:not(.mobile-correction-active) .editor-shell"), "the row-edit overlay must not take the alignment shift");
assert.ok(css.includes(".paired-rows-toggle { display: none; }"), "the toggle is phone-only");
assert.ok(css.includes(".workspace.paired-rows > .output-card { grid-column: 2; grid-row: 3; }"));
assert.ok(css.includes(".paired-rows #output-lines { width: 0;"), "04 uses the line numbers of 03");
assert.ok(css.includes("line-height: var(--paired-row-height)"), "04 takes the row height of 03");

console.log("PASS: narrow screens pair row edit and result row by row, and the toggle restores the stacked view");
