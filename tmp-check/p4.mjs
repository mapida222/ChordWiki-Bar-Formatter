// Temporary capture for ROW-042 (A-10, PR #127). Removed after the check. Synthetic data only.
import { chromium } from "playwright-core";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4173/?rowEditA10=1";
const OUT = process.env.OUT_DIR || "shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const synthetic = ["{title:合成データの曲}", "{key:C}", "[C]あさのひかり[G]まどをあけて[Am]かぜがはいる[F]しずかなへや", "[F]ゆっくり[G]あるいて[C]いこう", "[Am]とおくの[Em]まちまで[F]つづく[G]みち", "[C]ことばに[G]できない[Am]きもちを[F]うたに", "", "{comment:サビ}", "[F]ひかりの[G]なかへ[Em]かけだし[Am]ていく"].join("\n");
const errors = [];
const info = (page) => page.evaluate(() => { const m = document.querySelector(".a10-update-items").getBoundingClientRect(); return JSON.stringify({ open: document.querySelector(".a10-update-menu").open, hyphenOpen: document.querySelector(".a10-hyphen-menu")?.open, hyphen: document.querySelector(".a10-hyphen-menu summary")?.textContent, added: document.querySelector("#added-background").checked, menu: [Math.round(m.left), Math.round(m.right), Math.round(m.bottom)], vw: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth, order: [...document.querySelector(".output-card .editor-heading .editor-tools").children].filter((e) => getComputedStyle(e).display !== "none").map((e) => e.id || e.className) }); });
for (const [w, h, dpr] of [[960, 920, 1], [768, 720, 1.25]]) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr * 2 });
  await context.route(/googletagmanager|googlesyndication|google-analytics|doubleclick/, (r) => r.abort());
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.classList.contains("row-edit-a10"));
  await page.fill("#input-text", synthetic);
  await page.waitForFunction(() => document.querySelector("#output-text").value.includes("合成データの曲"));
  await page.waitForTimeout(900);
  await page.evaluate(() => { const r = document.querySelector(".output-card").getBoundingClientRect(); window.scrollTo(0, window.scrollY + r.top - 8); });
  await page.mouse.move(5, 5); await page.waitForTimeout(300);
  const clip = { x: 0, y: 0, width: w, height: Math.min(h, 520) };
  await page.screenshot({ path: `${OUT}/w${w}-1-heading.png`, clip });
  await page.click(".a10-update-menu > summary"); await page.waitForTimeout(250);
  console.log("DEFAULT", w, await info(page));
  await page.screenshot({ path: `${OUT}/w${w}-2-menu.png`, clip });
  await page.click(".a10-hyphen-menu > summary"); await page.waitForTimeout(250);
  await page.selectOption("#lyric-hyphen-mode", "minimize"); await page.waitForTimeout(250);
  await page.click("#added-background"); await page.waitForTimeout(200);
  console.log("HYPHEN", w, await info(page));
  await page.screenshot({ path: `${OUT}/w${w}-3-hyphen-open.png`, clip });
  await page.selectOption("#lyric-hyphen-mode", "target"); await page.click("#added-background");
  console.log("BACK", w, await info(page));
  await page.click("#correction-rebuild-all"); await page.waitForTimeout(300);
  console.log("AFTER-REBUILD", w, await page.evaluate(() => document.querySelector(".a10-update-menu").open));
  await context.close();
}
{
  const context = await browser.newContext({ viewport: { width: 960, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.classList.contains("row-edit-a10"));
  await page.setViewportSize({ width: 600, height: 900 }); await page.waitForTimeout(400);
  console.log("NARROW", await page.evaluate(() => JSON.stringify({ menu: !!document.querySelector(".a10-update-menu"), hyphenMenu: !!document.querySelector(".a10-hyphen-menu"), settingsHome: document.querySelector(".output-settings-row").parentElement.id, removalHome: document.querySelector(".removal-controls").parentElement.className, removalLast: document.querySelector(".output-settings-row").lastElementChild.className, guidanceAfter: document.querySelector("#output-settings-mobile").nextElementSibling?.className, rebuildText: document.querySelector("#correction-rebuild-all").textContent })));
  await page.setViewportSize({ width: 960, height: 900 }); await page.waitForTimeout(400);
  console.log("WIDE-AGAIN", await page.evaluate(() => JSON.stringify({ inHyphen: !!document.querySelector(".a10-hyphen-menu .removal-controls") })));
  await context.close();
}
console.log("ERRORS", JSON.stringify(errors));
await browser.close();
