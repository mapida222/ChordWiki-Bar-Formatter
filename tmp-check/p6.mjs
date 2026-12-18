// Temporary capture for ROW-042 (A-10, PR #127). Removed after the check. Synthetic data only.
import { chromium } from "playwright-core";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4173/?rowEditA10=1";
const OUT = process.env.OUT_DIR || "shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const synthetic = ["{title:合成データの曲}", "{key:C}", "[C]あさのひかり[G]まどをあけて[Am]かぜがはいる[F]しずかなへや", "[F]ゆっくり[G]あるいて[C]いこう", "[Am]とおくの[Em]まちまで[F]つづく[G]みち", "[C]ことばに[G]できない[Am]きもちを[F]うたに", "", "{comment:サビ}", "[F]ひかりの[G]なかへ[Em]かけだし[Am]ていく"].join("\n");
const errors = [];
const state = (page) => page.evaluate(() => JSON.stringify({ summary: document.querySelector(".a10-hyphen-menu summary")?.textContent, choice: document.querySelector(".a10-hyphen-choice")?.value, mode: document.querySelector("#lyric-hyphen-mode").value, linked: document.querySelector("#hyphen-removal-linked").checked, targets: document.querySelector("#hyphen-removal-targets").value, inputShown: getComputedStyle(document.querySelector("#hyphen-removal-targets")).display !== "none", hint: document.querySelector(".a10-hyphen-hint")?.textContent, open: document.querySelector(".a10-update-menu").open, out: document.querySelector("#output-text").value.split("\n")[2], menuRight: Math.round(document.querySelector(".a10-update-items").getBoundingClientRect().right), vw: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth }));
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
  const clip = { x: 0, y: 0, width: w, height: Math.min(h, 640) };
  await page.click(".a10-update-menu > summary"); await page.waitForTimeout(200);
  await page.click(".a10-hyphen-menu > summary"); await page.waitForTimeout(200);
  await page.click(".a10-hyphen-panel .context-help-button"); await page.waitForTimeout(300);
  console.log("HELP", w, await page.evaluate(() => { const p = document.querySelector("#help-tip-lyric-hyphens"); const r = p.getBoundingClientRect(); return JSON.stringify({ hidden: p.hidden, text: p.textContent, left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), vw: innerWidth, vh: innerHeight, menuOpen: document.querySelector(".a10-update-menu").open }); }));
  await page.screenshot({ path: `${OUT}/w${w}-1-help.png`, clip });
  await context.close();
}
{
  const context = await browser.newContext({ viewport: { width: 960, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.classList.contains("row-edit-a10"));
  await page.setViewportSize({ width: 600, height: 900 }); await page.waitForTimeout(400);
  console.log("NARROW", await page.evaluate(() => document.querySelector("#help-tip-lyric-hyphens").textContent));
  await page.setViewportSize({ width: 960, height: 900 }); await page.waitForTimeout(400);
  console.log("WIDE-AGAIN", await page.evaluate(() => document.querySelector("#help-tip-lyric-hyphens").textContent.includes("拍子合わせ")));
  await context.close();
}
console.log("ERRORS", JSON.stringify(errors));
await browser.close();
