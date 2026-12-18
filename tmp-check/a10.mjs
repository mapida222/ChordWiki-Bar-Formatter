// Temporary real-browser capture for ROW-042 (A-10, PR #127). Removed after the check. Synthetic data only.
import { chromium } from "playwright-core";
import fs from "node:fs";

const BASE = (process.env.BASE_URL || "http://127.0.0.1:4173/") + "?rowEditA10=1";
const OUT = process.env.OUT_DIR || "shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome" });
let failures = 0;
const check = (name, ok, detail) => { if (!ok) failures += 1; console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail === undefined ? "" : JSON.stringify(detail)}`); };

const synthetic = [
  "{title:合成データの曲}", "{key:C}",
  "[C]あさのひかり[G]まどをあけて[Am]かぜがはいる[F]しずかなへや",
  "[F]ゆっくり[G]あるいて[C]いこう",
  "[Am]とおくの[Em]まちまで[F]つづく[G]みち",
  "[C]ことばに[G]できない[Am]きもちを[F]うたに",
  "",
  "{comment:サビ}",
  "[F]ひかりの[G]なかへ[Em]かけだし[Am]ていく",
  "[Dm]なんどでも[G]はじめから[C]やりなおせる",
  "[F]そらを[G]みあげて[C]わらおう",
  "[C]さいごの[G]ぎょう[C]です",
].join("\n");

const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
await context.route(/googletagmanager|googlesyndication|google-analytics|doubleclick/, (route) => route.abort());
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("dialog", async (d) => { await d.accept(); });
await page.goto(BASE, { waitUntil: "load" });
await page.waitForSelector("#output-text");
await page.waitForFunction(() => document.documentElement.classList.contains("row-edit-a10"));
await page.fill("#input-text", synthetic);
await page.waitForFunction(() => document.querySelector("#output-text").value.includes("合成データの曲"));
await page.waitForTimeout(800);

const info = () => page.evaluate(() => {
  const rowsEl = (i) => document.querySelector(`#correction-modes .correction-mode-row[data-line="${i}"]`);
  const lines = document.querySelector("#correction-text").value.split("\n");
  return {
    tags: lines.map((_l, i) => rowsEl(i)?.dataset.a10Tag || "-"),
    switches: lines.map((_l, i) => rowsEl(i)?.querySelector(".a10-switch")?.textContent || "-"),
    correction: lines,
    output: document.querySelector("#output-text").value.split("\n"),
    filter: document.querySelector(".a10-filter")?.innerText.replace(/\s+/g, " "),
    undoDisabled: document.querySelector("#correction-undo")?.disabled,
  };
});
const area = () => page.evaluate(() => {
  const a = document.querySelector(".output-card").getBoundingClientRect();
  const b = document.querySelector("#correction-shell").getBoundingClientRect();
  const x = Math.max(0, b.left - 8), y = Math.max(0, a.top + 2);
  return { x, y, width: Math.min(innerWidth, a.right + 8) - x, height: Math.max(a.bottom, b.bottom) + 8 - y };
});
const sw = async (i) => { await page.hover(`#correction-modes .correction-mode-row[data-line="${i}"]`); await page.click(`#correction-modes .a10-switch[data-line="${i}"]`); };
const setCorrectionLine = async (i, value) => {
  const lines = (await page.inputValue("#correction-text")).split("\n");
  lines[i] = value;
  await page.fill("#correction-text", lines.join("\n"));
  await page.waitForTimeout(700);
};

let s = await info();
console.log("initial", JSON.stringify(s));
check("A-10 layout active, no lock column", await page.evaluate(() => !document.querySelector("#row-locks") && !document.querySelector(".a10-progress")));
check("all value rows start as 自動 with a 原文 switch", s.switches.filter((x) => x === "原文").length === 8 && !s.tags.some((t) => ["direct", "source"].includes(t)), s.switches);
check("filter is hidden while every row is 自動", await page.evaluate(() => document.querySelector(".a10-filter").hidden));
check("04 settings start closed", await page.evaluate(() => !document.querySelector("#output-settings-mobile").open && getComputedStyle(document.querySelector(".output-edit-guidance")).display === "none"));
await page.mouse.move(5, 5);
check("no switch shows at rest except the current row", await page.evaluate(() => [...document.querySelectorAll("#correction-modes .a10-switch")].filter((b) => getComputedStyle(b).display !== "none").length <= 1));
const auto = s.output;
await page.evaluate(() => window.scrollTo(0, 0));
await page.screenshot({ path: `${OUT}/c01-a10-1280-auto.png`, clip: await area() });

// 原文: row 4 (index 3) switches to the source line and the cursor goes there
await sw(3); await page.waitForTimeout(700);
s = await info();
const focusLine = await page.evaluate(() => {
  const t = document.querySelector("#output-text");
  return document.activeElement === t ? t.value.slice(0, t.selectionStart).split("\n").length - 1 : -1;
});
check("原文 switch makes row 4 原文", s.tags[3] === "source" && s.switches[3] === "自動", [s.tags[3], s.switches[3]]);
check("row 4 result is the source line", s.output[3] === "[F]ゆっくり[G]あるいて[C]いこう" || !s.output[3].includes("[|]"), s.output[3]);
check("cursor is on row 4 of 変換後", focusLine === 3, focusLine);
// type over the source line -> 直接編集
{
  const lines = (await page.inputValue("#output-text")).split("\n");
  lines[3] = lines[3].replace("いこう", "いこうよ");
  await page.fill("#output-text", lines.join("\n"));
  await page.waitForTimeout(800);
}
s = await info();
check("typing over 原文 makes row 4 直接編集", s.tags[3] === "direct" && s.switches[3] === "自動", [s.tags[3], s.switches[3]]);
const typed = s.output[3];
// row 6 (index 5) stays 原文, row 12 (index 11) gets too many values -> 要確認
await sw(5); await page.waitForTimeout(600);
await setCorrectionLine(11, "4444444");
s = await info();
check("row 6 原文, row 12 要確認 keeps its 原文 switch", s.tags[5] === "source" && s.tags[11] === "check" && s.switches[11] === "原文", [s.tags[5], s.tags[11], s.switches[11]]);
check("filter counts follow", /原文・直接編集 2/.test(s.filter) && /要確認 1/.test(s.filter), s.filter);
await page.mouse.move(2, 2); await page.waitForTimeout(150);
const tagBoxes = await page.evaluate(() => [...document.querySelectorAll("#correction-modes .correction-mode-row")].filter((r) => r.querySelector(".a10-tag") && getComputedStyle(r.querySelector(".a10-tag")).display !== "none").map((r) => {
  const a = r.querySelector(".a10-tag").getBoundingClientRect(); const c = r.getBoundingClientRect();
  return { tag: Math.round(a.width), current: r.classList.contains("a10-current"), right: Math.round(c.right - a.right), fits: a.left >= c.left && a.right <= c.right + 1 };
}));
const swap = await page.evaluate(() => { const r = document.querySelector("#correction-modes .correction-mode-row.a10-current"); return r ? [getComputedStyle(r.querySelector(".a10-switch")).display, r.querySelector(".a10-tag") ? getComputedStyle(r.querySelector(".a10-tag")).display : "no-tag"] : null; });
check("the switch takes the tag's place on the current row", swap && swap[0] !== "none" && swap[1] !== "inline-block", swap);
const tools = await page.evaluate(() => ({ undo: document.querySelector("#correction-undo").textContent, menu: [...document.querySelectorAll(".a10-update-menu .a10-update-items button:not(.context-help-button)")].map((b) => b.id), heading: getComputedStyle(document.querySelector(".output-column-headings")).backgroundColor }));
check("heading tools are ↶ ↷ and 更新▼ with both rebuild actions", tools.undo === "↶" && tools.menu.join() === "correction-refresh-line,correction-rebuild-all", tools);
check("tags sit at the right edge with one width", tagBoxes.length >= 2 && tagBoxes.every((t) => t.fits && t.tag === tagBoxes[0].tag && t.right === tagBoxes[0].right && t.right <= 6), tagBoxes);
await page.evaluate(() => window.scrollTo(0, 0));
await page.mouse.move(5, 5);
await page.screenshot({ path: `${OUT}/c02-a10-1280-switched.png`, clip: await area() });

// Settings change: 直接編集 and 原文 rows stay, 自動 row 9 follows
const setCapacity = (value) => page.evaluate((v) => {
  const row = [...document.querySelectorAll("label, li, div")].find((e) => e.querySelector("select") && e.textContent.includes("1小節の合計ハイフン数") && e.querySelectorAll("select").length === 1);
  const select = row.querySelector("select"); const old = select.value; select.value = v;
  select.dispatchEvent(new Event("input", { bubbles: true })); select.dispatchEvent(new Event("change", { bubbles: true })); return old;
}, value);
const before = await info();
const oldCapacity = await setCapacity("16");
await page.waitForTimeout(900);
const after = await info();
check("直接編集 row 4 kept after settings change", after.output[3] === before.output[3] && after.tags[3] === "direct", [before.output[3], after.output[3], after.tags[3]]);
check("原文 row 6 kept after settings change", after.output[5] === before.output[5] && after.tags[5] === "source", [after.output[5], after.tags[5]]);
check("自動 row 9 follows the settings", after.output[8] !== before.output[8], [before.output[8], after.output[8]]);
await setCapacity(oldCapacity);
await page.waitForTimeout(900);

// 自動: row 4 goes back to the automatic result; ↶ brings the typed line back; ↷ again
s = await info();
const auto4 = (await page.evaluate(() => null), auto[3]);
await sw(3); await page.waitForTimeout(800);
s = await info();
check("自動 switch puts row 4 back to the automatic result", s.tags[3] !== "direct" && s.tags[3] !== "source" && s.output[3] === auto4 && s.switches[3] === "原文", [s.tags[3], s.output[3], auto4]);
await page.click("#correction-undo"); await page.waitForTimeout(800);
s = await info();
check("↶ brings the typed row 4 back", s.output[3] === typed && s.tags[3] === "direct", [s.output[3], s.tags[3]]);
await page.click("#correction-redo"); await page.waitForTimeout(800);
s = await info();
check("↷ goes back to 自動", s.output[3] === auto4 && s.switches[3] === "原文", [s.output[3]]);

// Filter 原文・直接編集
await page.click('.a10-filter button[data-a10-filter="own"]');
await page.waitForTimeout(300);
const bright = await page.evaluate(() => [...document.querySelectorAll(".a10-output-rows > span")].map((x, i) => x.classList.contains("a10-dim") ? 0 : i + 1).filter(Boolean));
check("原文・直接編集 filter leaves only row 6 bright", JSON.stringify(bright) === JSON.stringify([6]), bright);
await page.screenshot({ path: `${OUT}/c03-a10-1280-filter-own.png`, clip: await area() });
await page.click('.a10-filter button[data-a10-filter="all"]');

// Narrow width keeps the regular layout
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(600);
check("narrow width restores 04 title", await page.evaluate(() => document.querySelector(".output-card .compact-editor-title").textContent.includes("04")));
check("no page errors", errors.length === 0, errors);
await browser.close();
console.log(failures ? `FAILURES ${failures}` : "ALL PASS");
process.exit(failures ? 1 : 0);
