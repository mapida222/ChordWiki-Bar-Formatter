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

const rowsInfo = () => page.evaluate(() => ({
  tags: document.querySelector("#correction-text").value.split("\n").map((_l, i) => document.querySelector(`#correction-modes button[data-line="${i}"]`)?.dataset.a10Tag || "-"),
  modes: document.querySelector("#correction-text").value.split("\n").map((_l, i) => document.querySelector(`#correction-modes button[data-line="${i}"]`)?.dataset.mode || "-"),
  locks: [...document.querySelectorAll("#row-locks > *")].map((e) => e.tagName === "BUTTON" ? e.getAttribute("aria-pressed") : "-"),
  correction: document.querySelector("#correction-text").value.split("\n"),
  output: document.querySelector("#output-text").value.split("\n"),
  progress: document.querySelector(".a10-progress")?.innerText,
}));
let info = await rowsInfo();
console.log("initial", JSON.stringify(info));
check("A-10 layout active", await page.evaluate(() => getComputedStyle(document.querySelector("#row-locks")).display !== "none"));
check("shared heading", await page.evaluate(() => document.querySelector(".output-card .compact-editor-title").textContent.includes("行修正・変換後")));

const lockRow = (i) => page.click(`#row-locks button[data-line="${i}"]`);
const setCorrectionLine = async (i, value) => {
  const lines = (await page.inputValue("#correction-text")).split("\n");
  lines[i] = value;
  await page.fill("#correction-text", lines.join("\n"));
  await page.waitForTimeout(700);
};

// 1) 直接編集: edit one result line by hand (row 4 = index 3)
{
  const lines = (await page.inputValue("#output-text")).split("\n");
  lines[3] = lines[3].replace("いこう", "いこうよ");
  await page.fill("#output-text", lines.join("\n"));
  await page.waitForTimeout(700);
}
// 2) 原文: cycle the mode button of row 6 (index 5) until it reads 原文
for (let n = 0; n < 4; n += 1) {
  const tag = await page.getAttribute('#correction-modes button[data-line="5"]', "data-a10-tag");
  if (tag === "source") break;
  await page.click('#correction-modes button[data-line="5"]');
  await page.waitForTimeout(500);
}
// 3) 要確認: give row 5 (index 4) too few values, and row 10 (index 9) too
await setCorrectionLine(9, "444444");
await setCorrectionLine(11, "4444444");
// 4) 完成: lock rows 3, 4 and 10 (index 2, 3, 9)
await lockRow(2); await page.waitForTimeout(200);
await lockRow(3); await page.waitForTimeout(200);
await lockRow(9); await page.waitForTimeout(300);
info = await rowsInfo();
console.log("after states", JSON.stringify(info));
check("direct tag on row 4", info.tags[3] === "direct", info.tags[3]);
check("source tag on row 6", info.tags[5] === "source", info.tags[5]);
check("check tag on row 12", info.tags[11] === "check", info.tags[11]);
check("check tag stays on locked row 10", info.tags[9] === "check", info.tags[9]);
check("rows 3,4,10 locked", info.locks[2] === "true" && info.locks[3] === "true" && info.locks[9] === "true", info.locks);
check("comment/empty rows have no lock", info.locks[0] === "-" && info.locks[6] === "-" && info.locks[7] === "-", info.locks);

// Tags: the coloured label fits its word and sits in the middle of the column
const tagBoxes = await page.evaluate(() => [...document.querySelectorAll("#correction-modes button .a10-tag")].map((t) => {
  const a = t.getBoundingClientRect(); const b = t.parentElement.getBoundingClientRect();
  return { text: t.textContent, width: Math.round(a.width), column: Math.round(b.width), offset: Math.round((a.left + a.width / 2) - (b.left + b.width / 2)) };
}));
console.log("tags", JSON.stringify(tagBoxes));
check("tags are compact", tagBoxes.length >= 3 && tagBoxes.every((t) => t.width < t.column - 4), tagBoxes);
check("tags are centered", tagBoxes.every((t) => Math.abs(t.offset) <= 2), tagBoxes);
const filterText = await page.evaluate(() => document.querySelector(".a10-filter").innerText.replace(/\s+/g, " "));
check("filter shows counts", /全部 8/.test(filterText) && /未完成 4/.test(filterText) && /要確認 2/.test(filterText), filterText);

await page.evaluate(() => window.scrollTo(0, 0));
await page.screenshot({ path: `${OUT}/01-a10-1280-all.png` });
const area = await page.evaluate(() => {
  const a = document.querySelector(".output-card").getBoundingClientRect();
  const b = document.querySelector("#correction-shell").getBoundingClientRect();
  const x = Math.max(0, b.left - 8), y = Math.max(0, a.top + 2);
  return { x, y, width: Math.min(innerWidth, a.right + 8) - x, height: Math.max(a.bottom, b.bottom) + 8 - y };
});
await page.screenshot({ path: `${OUT}/02-a10-1280-table.png`, clip: area });

const setCapacity = (value) => page.evaluate((v) => {
  const row = [...document.querySelectorAll("label, li, div")].find((e) => e.querySelector("select") && e.textContent.includes("1小節の合計ハイフン数") && e.querySelectorAll("select").length === 1);
  const select = row.querySelector("select"); const old = select.value; select.value = v;
  select.dispatchEvent(new Event("input", { bubbles: true })); select.dispatchEvent(new Event("change", { bubbles: true })); return old;
}, value);
// Locked row survives an automatic rewrite (settings change), unlocked row 9 may change
const before = await rowsInfo();
const oldCapacity = await setCapacity("16");
await page.waitForTimeout(900);
const afterSetting = await rowsInfo();
check("locked row 3 kept after settings change", afterSetting.output[2] === before.output[2] && afterSetting.correction[2] === before.correction[2], [before.output[2], afterSetting.output[2], before.correction[2], afterSetting.correction[2]]);
check("unlocked row 9 rewritten by settings change", afterSetting.output[8] !== before.output[8], [before.output[8], afterSetting.output[8]]);
await setCapacity(oldCapacity);
await page.waitForTimeout(900);

// Filter 要確認
await page.click('.a10-filter button[data-a10-filter="check"]');
await page.waitForTimeout(300);
const dims = await page.evaluate(() => [...document.querySelectorAll(".a10-output-rows > span")].map((s) => s.classList.contains("a10-dim")));
check("locked row 10 keeps its check after settings change", dims[9] === false && dims[2] === true, dims);
await page.screenshot({ path: `${OUT}/03-a10-1280-filter-check.png`, clip: area });
await page.click('.a10-filter button[data-a10-filter="todo"]');
await page.waitForTimeout(300);
const todoDims = await page.evaluate(() => [...document.querySelectorAll(".a10-output-rows > span")].map((s) => !s.classList.contains("a10-dim")));
const bright = todoDims.map((on, i) => on ? i + 1 : 0).filter(Boolean);
// Row 12 lost its too-many value when the settings changed (unlocked rows follow the settings).
const todoCount = await page.evaluate(() => Number(document.querySelector('.a10-filter button[data-a10-filter="todo"] b').textContent));
check("未完成 shows only unlocked rows without 要確認", JSON.stringify(bright) === JSON.stringify([5, 6, 9, 11, 12]), bright);
check("未完成 count matches the bright rows", todoCount === bright.length, [todoCount, bright.length]);
await page.screenshot({ path: `${OUT}/04-a10-1280-filter-todo.png`, clip: area });
await page.click('.a10-filter button[data-a10-filter="all"]');

// Editing a locked row unlocks it
await setCorrectionLine(2, "4448");
info = await rowsInfo();
check("editing row 3 unlocks it", info.locks[2] === "false", info.locks[2]);

// Narrow width keeps the regular layout
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(600);
check("narrow width hides locks", await page.evaluate(() => getComputedStyle(document.querySelector("#row-locks")).display === "none"));
check("narrow width restores 04 title", await page.evaluate(() => document.querySelector(".output-card .compact-editor-title").textContent.includes("04")));

check("no page errors", errors.length === 0, errors);
await browser.close();
console.log(failures ? `FAILURES ${failures}` : "ALL PASS");
process.exit(failures ? 1 : 0);
