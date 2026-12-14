// Temporary real-browser check for LAYOUT-040 (#122). Removed before review. Synthetic data only.
import { chromium } from "playwright-core";
import fs from "node:fs";

const BASE = process.env.BASE_URL || "http://127.0.0.1:4173/";
const MAIN = process.env.MAIN_URL || "http://127.0.0.1:4174/";
const OUT = process.env.OUT_DIR || "shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome" });
let failures = 0;
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok: Boolean(ok), detail }); if (!ok) failures += 1; console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail === undefined ? "" : JSON.stringify(detail)}`); };
const near = (a, b, tol = 1) => Math.abs(a - b) <= tol;

const longLine = "[C]ながいなが[G]いかしのぎ[Am]ょうがよこ[F]にどこまでも[C]つづいてい[G]くのでみぎ[Am]がわがきれ[F]てしまうか[E7]もしれない[Am]です";
const synthetic = ["{title:合成データの曲}", "{key:C}", longLine, "", "[F]みじかい[G]行[C]", "", "", "[Am]くうはく[F]のあと[G]の行[C]です", longLine, "[C]さいご[G]の行"].join("\n");

async function open(base, width, { mobile = true, height = 844 } = {}) {
  const context = await browser.newContext(mobile
    ? { viewport: { width, height }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" }
    : { viewport: { width, height: 900 } });
  await context.route(/googletagmanager|googlesyndication|google-analytics|doubleclick/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errors.push(m.text()); });
  page.on("dialog", async (d) => { await d.accept(); });
  await page.goto(base, { waitUntil: "load" });
  await page.waitForSelector("#output-text");
  await page.waitForFunction(() => document.querySelector("#output-text").value.length > 0);
  await page.waitForTimeout(400);
  return { context, page, errors };
}
const frames = (page, n = 3) => page.evaluate((count) => new Promise((resolve) => { let i = 0; const step = () => (++i >= count ? resolve() : requestAnimationFrame(step)); requestAnimationFrame(step); }), n);
const geometry = (page) => page.evaluate(() => {
  const rect = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, right: r.right }; };
  const firstRow = (s) => { const t = document.querySelector(s); const c = getComputedStyle(t); return t.getBoundingClientRect().top + parseFloat(c.paddingTop) + parseFloat(c.borderTopWidth) - t.scrollTop; };
  const lh = (s) => parseFloat(getComputedStyle(document.querySelector(s)).lineHeight);
  const toggle = document.querySelector("#paired-rows-toggle");
  return {
    paired: document.querySelector(".workspace").classList.contains("paired-rows"),
    toggleShown: toggle ? getComputedStyle(toggle).display !== "none" : false,
    togglePressed: toggle?.getAttribute("aria-pressed"), toggleText: toggle?.textContent,
    correctionCard: rect(".correction-card"), outputCard: rect(".output-card"),
    correctionText: rect("#correction-text"), outputText: rect("#output-text"),
    correctionShell: rect("#correction-shell"), outputShell: rect("#output-shell"),
    symbolToolbar: rect(".correction-symbol-toolbar"), preview: rect(".right-lower-stack"),
    firstRowCorrection: firstRow("#correction-text"), firstRowOutput: firstRow("#output-text"),
    lhCorrection: lh("#correction-text"), lhOutput: lh("#output-text"),
    outputLinesVisibility: getComputedStyle(document.querySelector("#output-lines")).visibility,
    correctionLinesVisibility: getComputedStyle(document.querySelector("#correction-lines")).visibility,
    correctionRows: document.querySelector("#correction-text").value.split(/\r\n|\r|\n/).length,
    outputRows: document.querySelector("#output-text").value.split(/\r\n|\r|\n/).length,
    outputScrollable: document.querySelector("#output-text").scrollWidth > document.querySelector("#output-text").clientWidth,
    pageScrollWidth: document.documentElement.scrollWidth, viewport: innerWidth,
  };
});
const band = (page) => page.evaluate(() => [...["#correction-text", "#output-text"]].map((s) => {
  const t = document.querySelector(s); const layer = t.parentElement;
  return { visible: layer.classList.contains("paired-band-visible"), absTop: layer.getBoundingClientRect().top + parseFloat(layer.style.getPropertyValue("--paired-band-top") || "NaN"), height: parseFloat(layer.style.getPropertyValue("--paired-band-height") || "NaN") };
}));
async function tapRow(page, selector, row, xOffset = 14) {
  const point = await page.evaluate(([s, r, dx]) => {
    const t = document.querySelector(s); const c = getComputedStyle(t); const lh = parseFloat(c.lineHeight);
    const rect = t.getBoundingClientRect();
    return { x: rect.left + parseFloat(c.paddingLeft) + dx, y: rect.top + parseFloat(c.paddingTop) + r * lh + lh / 2 - t.scrollTop };
  }, [selector, row, xOffset]);
  await page.touchscreen.tap(point.x, point.y);
  await frames(page, 4);
}
async function scrollRowIntoBoth(page, row) {
  await page.evaluate((r) => { const t = document.querySelector("#output-text"); const lh = parseFloat(getComputedStyle(t).lineHeight); t.scrollTop = Math.max(0, r * lh - 30); }, row);
  await frames(page, 4);
}

// ---------- Phone 390 / 360: paired layout ----------
for (const width of [390, 360]) {
  const { context, page, errors } = await open(BASE, width);
  let g = await geometry(page);
  check(`${width} paired view on by default`, g.paired && g.toggleShown && g.togglePressed === "true", { paired: g.paired, text: g.toggleText });
  check(`${width} 03 left, 04 right on one row`, g.correctionCard.right <= g.outputCard.x + 0.5 && near(g.correctionCard.y, g.outputCard.y), { c: g.correctionCard, o: g.outputCard });
  check(`${width} row 1 of 03 beside row 1 of 04`, near(g.firstRowCorrection, g.firstRowOutput), { c: g.firstRowCorrection, o: g.firstRowOutput });
  check(`${width} same row height`, near(g.lhCorrection, g.lhOutput, 0.05), { c: g.lhCorrection, o: g.lhOutput });
  check(`${width} shared line numbers (04 numbers hidden)`, g.outputLinesVisibility === "hidden" && g.correctionLinesVisibility === "visible");
  check(`${width} same row count`, g.correctionRows === g.outputRows, { c: g.correctionRows, o: g.outputRows });
  check(`${width} 04 scrolls sideways`, g.outputScrollable);
  check(`${width} no page-wide horizontal overflow`, g.pageScrollWidth <= g.viewport + 1, { sw: g.pageScrollWidth, vw: g.viewport });
  check(`${width} toolbar and preview below the pair`, g.symbolToolbar.y >= Math.max(g.correctionCard.y + g.correctionCard.h, g.outputCard.y + g.outputCard.h) - 1 && g.preview.y > g.symbolToolbar.y);
  await page.evaluate(() => document.querySelector(".correction-card").scrollIntoView({ block: "start" }));
  await page.screenshot({ path: `${OUT}/phone-${width}-paired.jpg`, type: "jpeg", quality: 55, scale: "css" });

  // Vertical sync by pixel, horizontal kept separate.
  const sync = await page.evaluate(async () => {
    const c = document.querySelector("#correction-text"); const o = document.querySelector("#output-text");
    window.__leftLog = [];
    const desc = Object.getOwnPropertyDescriptor(Element.prototype, "scrollLeft");
    Object.defineProperty(o, "scrollLeft", { configurable: true, get() { return desc.get.call(this); }, set(v) { window.__leftLog.push([v, new Error().stack.split("\n").slice(1, 5).join(" | ")]); desc.set.call(this, v); } });
    const wait = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const lh = parseFloat(getComputedStyle(o).lineHeight);
    o.scrollTop = lh * 5; await wait(); await wait();
    const a = { c: c.scrollTop, o: o.scrollTop };
    o.scrollLeft = 90; await wait(); await wait();
    const b = { cl: c.scrollLeft, ol: o.scrollLeft, c: c.scrollTop, o: o.scrollTop };
    c.scrollTop = lh * 2; await wait(); await wait();
    const d = { c: c.scrollTop, o: o.scrollTop, ol: o.scrollLeft };
    return { a, b, d, log: window.__leftLog.map(([v, st]) => `${v} @ ${st}`) };
  });
  check(`${width} scrolling 04 moves 03 by the same rows`, near(sync.a.c, sync.a.o), sync.a);
  check(`${width} sideways scroll of 04 leaves 03 fixed`, sync.b.cl === 0 && sync.b.ol > 0 && near(sync.b.c, sync.b.o), sync.b);
  check(`${width} scrolling 03 moves 04 and keeps its sideways position`, near(sync.d.c, sync.d.o) && sync.d.ol > 0, sync.d);
  const firstRows = await page.evaluate(() => [["#correction-text"], ["#output-text"]].map(([s]) => { const t = document.querySelector(s); const c = getComputedStyle(t); return t.getBoundingClientRect().top + parseFloat(c.paddingTop) - t.scrollTop; }));
  check(`${width} rows stay beside each other after scrolling`, near(firstRows[0], firstRows[1]), firstRows);

  // Selecting a row on 04 marks the same row on both sides.
  await page.evaluate(() => { const o = document.querySelector("#output-text"); o.scrollTop = 0; o.scrollLeft = 0; });
  await frames(page, 3);
  await tapRow(page, "#output-text", 6, 30);
  const b6 = await band(page);
  const active6 = await page.evaluate(() => [...document.querySelectorAll("#correction-lines span")].findIndex((s) => s.classList.contains("active-line")));
  check(`${width} tapping row 7 of 04 highlights row 7 on both sides`, active6 === 6 && b6.every((b) => b.visible) && near(b6[0].absTop, b6[1].absTop) && near(b6[0].height, b6[1].height, 0.05), { active6, b6 });
  await page.screenshot({ path: `${OUT}/phone-${width}-row-selected.jpg`, type: "jpeg", quality: 55, scale: "css" });
  await page.evaluate(() => document.activeElement?.blur());
  check(`${width} no console errors`, errors.length === 0, errors);
  await context.close();
}

// ---------- Phone 390: editing via the existing row-edit mode, same result in both layouts ----------
async function editRow16(layoutPaired) {
  const { context, page, errors } = await open(BASE, 390);
  if (!layoutPaired) { await page.click("#paired-rows-toggle"); await frames(page, 3); }
  const before = await page.evaluate(() => ({ output: document.querySelector("#output-text").value, correction: document.querySelector("#correction-text").value }));
  await scrollRowIntoBoth(page, 16);
  await page.evaluate(() => document.querySelector("#correction-text").scrollIntoView({ block: "center" }));
  await frames(page, 3);
  await tapRow(page, "#correction-text", 16, 4);
  await page.waitForTimeout(200);
  const focusActive = await page.evaluate(() => document.querySelector(".correction-card").classList.contains("mobile-correction-active"));
  const focusRow = await page.evaluate(() => document.querySelector("#mobile-correction-row").textContent);
  await page.waitForTimeout(300);
  const focusScroll = await page.evaluate(() => { const t = document.querySelector("#correction-text"); const c = getComputedStyle(t); return { top: t.scrollTop, firstVisibleRow: Math.floor((t.scrollTop - parseFloat(c.paddingTop)) / parseFloat(c.lineHeight)) + 1, height: t.clientHeight }; });
  console.log("DEBUG focus scroll", layoutPaired ? "paired" : "stacked", JSON.stringify(focusScroll));
  await page.screenshot({ path: `${OUT}/phone-390-focus-mode-${layoutPaired ? "paired" : "stacked"}.jpg`, type: "jpeg", quality: 55, scale: "css" });
  await page.keyboard.press("4");
  await page.waitForTimeout(400);
  await page.click("#mobile-correction-done");
  await frames(page, 4);
  const after = await page.evaluate(() => ({ output: document.querySelector("#output-text").value, correction: document.querySelector("#correction-text").value, focus: document.querySelector(".correction-card").classList.contains("mobile-correction-active"), paired: document.querySelector(".workspace").classList.contains("paired-rows") }));
  const g = await geometry(page);
  const b = await band(page);
  if (layoutPaired) { await page.evaluate(() => document.querySelector(".correction-card").scrollIntoView({ block: "start" })); await page.screenshot({ path: `${OUT}/phone-390-after-edit.jpg`, type: "jpeg", quality: 55, scale: "css" }); }
  await context.close();
  return { before, after, focusActive, focusRow, g, b, errors, focusScroll };
}
const pairedEdit = await editRow16(true);
const stackedEdit = await editRow16(false);
check("390 tapping 03 opens the existing row-edit mode on that row", pairedEdit.focusActive && /17行目/.test(pairedEdit.focusRow), { focus: pairedEdit.focusActive, row: pairedEdit.focusRow });
check("390 edit changes row 17 of 03", pairedEdit.after.correction !== pairedEdit.before.correction, { before: pairedEdit.before.correction.split("\n")[16], after: pairedEdit.after.correction.split("\n")[16] });
check("390 done returns to the paired view", !pairedEdit.after.focus && pairedEdit.after.paired && near(pairedEdit.g.firstRowCorrection, pairedEdit.g.firstRowOutput));
check("390 edited row stays highlighted on both sides", pairedEdit.b.every((x) => x.visible) && near(pairedEdit.b[0].absTop, pairedEdit.b[1].absTop), pairedEdit.b);
check("390 same edit gives the same 03 and 04 in both layouts", pairedEdit.after.correction === stackedEdit.after.correction && pairedEdit.after.output === stackedEdit.after.output && stackedEdit.after.output !== stackedEdit.before.output, { stackedFocus: stackedEdit.focusActive });
check("390 stacked layout still opens row-edit mode", stackedEdit.focusActive && !stackedEdit.after.paired);
check("390 row-edit mode shows row 17 in both layouts", [pairedEdit, stackedEdit].every((e) => e.focusScroll.firstVisibleRow <= 17 && e.focusScroll.firstVisibleRow >= 15), [pairedEdit.focusScroll, stackedEdit.focusScroll]);
check("390 edit flows have no console errors", pairedEdit.errors.length === 0 && stackedEdit.errors.length === 0, [...pairedEdit.errors, ...stackedEdit.errors]);

// ---------- Phone 390: toggle back to stacked and again ----------
{
  const { context, page, errors } = await open(BASE, 390);
  await page.click("#paired-rows-toggle");
  await frames(page, 4);
  let g = await geometry(page);
  check("390 toggle returns to stacked 03 over 04", !g.paired && g.togglePressed === "false" && near(g.correctionCard.x, g.outputCard.x) && g.outputCard.y > g.correctionCard.y && g.outputLinesVisibility === "visible", { text: g.toggleText });
  await page.evaluate(() => document.querySelector(".correction-card").scrollIntoView({ block: "start" }));
  await page.screenshot({ path: `${OUT}/phone-390-stacked.jpg`, type: "jpeg", quality: 55, scale: "css" });
  await page.click("#paired-rows-toggle");
  await frames(page, 4);
  g = await geometry(page);
  check("390 toggle back to paired keeps rows beside each other", g.paired && near(g.firstRowCorrection, g.firstRowOutput));
  // Output settings reopened inside the half-width column still keep rows aligned.
  const shifts = () => page.evaluate(() => ({ c: document.querySelector("#correction-shell").style.getPropertyValue("--paired-shift"), o: document.querySelector("#output-shell").style.getPropertyValue("--paired-shift"), cTop: document.querySelector("#correction-shell").getBoundingClientRect().top, oTop: document.querySelector("#output-shell").getBoundingClientRect().top, cText: document.querySelector("#correction-text").getBoundingClientRect().top, oText: document.querySelector("#output-text").getBoundingClientRect().top }));
  console.log("DEBUG before settings", JSON.stringify(await shifts()));
  await page.click("#output-settings-toggle");
  await frames(page, 4);
  console.log("DEBUG after settings 4f", JSON.stringify(await shifts()));
  await frames(page, 20);
  console.log("DEBUG after settings 24f", JSON.stringify(await shifts()));
  const cardInfo = await page.evaluate(() => [...document.querySelector(".output-card").children].filter((e) => e.getClientRects().length).map((e) => `${e.id || e.className}:${Math.round(e.getBoundingClientRect().top)}/${Math.round(e.getBoundingClientRect().height)}`));
  console.log("DEBUG output children", JSON.stringify(cardInfo));
  g = await geometry(page);
  check("390 opening 04 display settings keeps row 1 aligned", near(g.firstRowCorrection, g.firstRowOutput), { c: g.firstRowCorrection, o: g.firstRowOutput });
  await page.evaluate(() => document.querySelector(".correction-card").scrollIntoView({ block: "start" }));
  await page.screenshot({ path: `${OUT}/phone-390-settings-open.jpg`, type: "jpeg", quality: 55, scale: "css" });
  check("390 toggle flows have no console errors", errors.length === 0, errors);
  await context.close();
}

// ---------- Phone 390: synthetic long lines and blank lines ----------
{
  const { context, page, errors } = await open(BASE, 390);
  await page.fill("#input-text", synthetic);
  await page.waitForTimeout(800);
  await page.evaluate(() => document.activeElement?.blur());
  await frames(page, 4);
  const g = await geometry(page);
  check("390 synthetic text keeps the same row count", g.correctionRows === g.outputRows, { c: g.correctionRows, o: g.outputRows });
  const bottom = await page.evaluate(async () => {
    const c = document.querySelector("#correction-text"); const o = document.querySelector("#output-text");
    const wait = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    o.scrollTop = 99999; await wait(); await wait();
    const top = (t) => t.getBoundingClientRect().top + parseFloat(getComputedStyle(t).paddingTop) - t.scrollTop;
    return { c: c.scrollTop, o: o.scrollTop, cTop: top(c), oTop: top(o), cMax: c.scrollHeight - c.clientHeight, oMax: o.scrollHeight - o.clientHeight };
  });
  check("390 last rows stay beside each other at the bottom", near(bottom.cTop, bottom.oTop), bottom);
  await page.evaluate(() => { document.querySelector("#output-text").scrollTop = 0; document.querySelector(".correction-card").scrollIntoView({ block: "start" }); });
  await frames(page, 3);
  await page.screenshot({ path: `${OUT}/phone-390-synthetic.jpg`, type: "jpeg", quality: 55, scale: "css" });
  check("390 synthetic flow has no console errors", errors.length === 0, errors);
  await context.close();
}

// ---------- PC 1280 and 700: unchanged versus main ----------
for (const width of [1280, 700]) {
  const branch = await open(BASE, width, { mobile: false });
  const main = await open(MAIN, width, { mobile: false });
  const gb = await geometry(branch.page);
  const gm = await geometry(main.page);
  check(`${width} no paired view and no toggle`, !gb.paired && !gb.toggleShown);
  const keys = ["correctionCard", "outputCard", "correctionText", "outputText"];
  const diffs = Object.fromEntries(keys.map((k) => [k, ["x", "y", "w", "h"].map((p) => Math.round((gb[k][p] - gm[k][p]) * 10) / 10)]));
  check(`${width} 03 and 04 positions match main`, keys.every((k) => ["x", "y", "w", "h"].every((p) => near(gb[k][p], gm[k][p], 0.5))), diffs);
  check(`${width} row height of 04 matches main`, near(gb.lhOutput, gm.lhOutput, 0.01) && near(gb.lhCorrection, gm.lhCorrection, 0.01), { b: [gb.lhCorrection, gb.lhOutput], m: [gm.lhCorrection, gm.lhOutput] });
  const syncOf = (page) => page.evaluate(async () => {
    const c = document.querySelector("#correction-text"); const o = document.querySelector("#output-text");
    const wait = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    o.scrollTop = 60; o.scrollLeft = 40; await wait(); await wait();
    return { c: c.scrollTop, cl: c.scrollLeft };
  });
  const sb = await syncOf(branch.page); const sm = await syncOf(main.page);
  check(`${width} scroll following matches main`, near(sb.c, sm.c) && near(sb.cl, sm.cl), { branch: sb, main: sm });
  check(`${width} no console errors`, branch.errors.length === 0, branch.errors);
  if (width === 1280) await branch.page.screenshot({ path: `${OUT}/pc-1280.jpg`, type: "jpeg", quality: 55, scale: "css" });
  await branch.context.close(); await main.context.close();
}

// ---------- Phone 390: stacked layout versus main ----------
{
  const branch = await open(BASE, 390);
  await branch.page.click("#paired-rows-toggle");
  await frames(branch.page, 4);
  const main = await open(MAIN, 390);
  const gb = await geometry(branch.page); const gm = await geometry(main.page);
  check("390 stacked view keeps main's column positions and row heights", ["correctionCard", "outputCard"].every((k) => near(gb[k].x, gm[k].x, 0.5) && near(gb[k].w, gm[k].w, 0.5)) && near(gb.correctionCard.y, gm.correctionCard.y, 0.5) && near(gb.lhOutput, gm.lhOutput, 0.01),
    { b: [gb.correctionCard, gb.outputCard], m: [gm.correctionCard, gm.outputCard] });
  await main.page.evaluate(() => document.querySelector(".correction-card").scrollIntoView({ block: "start" }));
  await main.page.screenshot({ path: `${OUT}/phone-390-main.jpg`, type: "jpeg", quality: 55, scale: "css" });
  await branch.context.close(); await main.context.close();
}

fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));
console.log(`${results.length - failures}/${results.length} passed`);
await browser.close();
process.exit(0);
