// Temporary capture for ROW-042 (A-10, PR #127, 方針3). Removed after the check. Synthetic data only.
import { chromium } from "playwright-core";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4173/?rowEditA10=1";
const OUT = process.env.OUT_DIR || "shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const synthetic = ["{title:合成データの曲}", "{key:C}", "[C]あさのひかり[G]まどをあけて[Am]かぜがはいる[F]しずかなへや", "[F]ゆっくり[G]あるいて[C]いこう", "[Am]とおくの[Em]まちまで[F]つづく[G]みち", "[C]ことばに[G]できない[Am]きもちを[F]うたに", "", "{comment:サビ}", "[F]ひかりの[G]なかへ[Em]かけだし[Am]ていく", "[Dm]なんどでも[G]はじめから[C]やりなおせる"].join("\n");
const errors = [];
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
  const card = await page.locator(".workspace").boundingBox();
  const clip = { x: 0, y: 0, width: w, height: Math.min(h, 560) };
  await page.screenshot({ path: `${OUT}/w${w}-1-heading.png`, clip });
  console.log("HEADING", w, await page.evaluate(() => JSON.stringify({ toggleShown: getComputedStyle(document.querySelector("#output-settings-toggle")).display, refreshIn: document.querySelector("#correction-refresh-line").closest(".a10-update-menu") ? "menu" : "outside", rebuildIn: !!document.querySelector("#correction-rebuild-all").closest(".a10-update-items"), settingsIn: !!document.querySelector(".output-settings-row").closest(".a10-update-items") })));
  await page.click(".a10-update-menu > summary"); await page.waitForTimeout(250);
  await page.screenshot({ path: `${OUT}/w${w}-2-menu-open.png`, clip });
  // Settings work inside the menu and do not close it.
  const before = await page.evaluate(() => document.querySelector("#output-highlight, #output-shell")?.innerHTML.length);
  await page.click("#added-background"); await page.waitForTimeout(250);
  await page.selectOption("#lyric-hyphen-mode", "all"); await page.waitForTimeout(250);
  const state = await page.evaluate(() => {
    const items = document.querySelector(".a10-update-items").getBoundingClientRect();
    return JSON.stringify({ open: document.querySelector(".a10-update-menu").open, added: document.querySelector("#added-background").checked, mode: document.querySelector("#lyric-hyphen-mode").value, items: [Math.round(items.left), Math.round(items.right), Math.round(items.width), Math.round(items.bottom)], vw: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth });
  });
  console.log("MENU", w, state);
  await page.screenshot({ path: `${OUT}/w${w}-3-menu-changed.png`, clip });
  await page.selectOption("#lyric-hyphen-mode", "target"); await page.click("#added-background");
  // Rebuild closes the menu.
  await page.click("#correction-rebuild-all"); await page.waitForTimeout(400);
  console.log("AFTER-REBUILD", w, await page.evaluate(() => document.querySelector(".a10-update-menu")?.open));
  await context.close();
}
// Narrow: everything goes back where it was.
{
  const context = await browser.newContext({ viewport: { width: 960, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.classList.contains("row-edit-a10"));
  await page.setViewportSize({ width: 600, height: 900 }); await page.waitForTimeout(400);
  console.log("NARROW", await page.evaluate(() => JSON.stringify({ menu: !!document.querySelector(".a10-update-menu"), settingsHome: document.querySelector(".output-settings-row").parentElement.id, guidanceAfter: document.querySelector("#output-settings-mobile").nextElementSibling?.className, refreshText: document.querySelector("#correction-refresh-line").textContent, rebuildText: document.querySelector("#correction-rebuild-all").textContent })));
  await page.setViewportSize({ width: 960, height: 900 }); await page.waitForTimeout(400);
  console.log("WIDE-AGAIN", await page.evaluate(() => JSON.stringify({ menu: !!document.querySelector(".a10-update-menu"), settingsIn: !!document.querySelector(".output-settings-row").closest(".a10-update-items") })));
  await context.close();
}
console.log("ERRORS", JSON.stringify(errors));
await browser.close();
