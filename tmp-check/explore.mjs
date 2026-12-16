// Temporary layout look for ROW-042 (A-10, PR #127). Removed after the check. Synthetic data only.
import { chromium } from "playwright-core";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4173/?rowEditA10=1";
const OUT = process.env.OUT_DIR || "shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const synthetic = ["{title:合成データの曲}", "{key:C}", "[C]あさのひかり[G]まどをあけて[Am]かぜがはいる[F]しずかなへや", "[F]ゆっくり[G]あるいて[C]いこう", "[Am]とおくの[Em]まちまで[F]つづく[G]みち", "[C]ことばに[G]できない[Am]きもちを[F]うたに", "", "{comment:サビ}", "[F]ひかりの[G]なかへ[Em]かけだし[Am]ていく", "[Dm]なんどでも[G]はじめから[C]やりなおせる", "[F]そらを[G]みあげて[C]わらおう", "[C]さいごの[G]ぎょう[C]です"].join("\n");
const errors = [];
for (const w of [1280, 1600]) {
  const context = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
  await context.route(/googletagmanager|googlesyndication|google-analytics|doubleclick/, (r) => r.abort());
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.classList.contains("row-edit-a10"));
  await page.fill("#input-text", synthetic);
  await page.waitForFunction(() => document.querySelector("#output-text").value.includes("合成データの曲"));
  await page.waitForTimeout(900);
  if (w === 1280) {
    await page.click('#correction-modes .a10-switch[data-line="3"]'); await page.waitForTimeout(600);
    await page.click('#correction-modes .a10-switch[data-line="5"]'); await page.waitForTimeout(600);
    const lines = (await page.inputValue("#correction-text")).split("\n");
    lines[11] = "4444444"; lines[5] = "4s4@4x8";
    await page.fill("#correction-text", lines.join("\n")); await page.waitForTimeout(800);
  }
  const boxes = await page.evaluate(() => Object.fromEntries(["#settings-shell", ".correction-card", "#correction-shell", ".output-card", "#output-shell", ".output-card > .editor-heading"].map((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return [s, r && [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]]; })));
  console.log("BOXES", w, JSON.stringify(boxes));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${OUT}/view-${w}.png` });
  const area = await page.evaluate(() => { const a = document.querySelector(".output-card").getBoundingClientRect(); const b = document.querySelector("#settings-shell").getBoundingClientRect(); return { x: Math.max(0, a.left - 8), y: Math.max(0, b.bottom - 20), width: Math.min(innerWidth, a.right + 8) - Math.max(0, a.left - 8), height: a.bottom + 8 - Math.max(0, b.bottom - 20) }; });
  await page.screenshot({ path: `${OUT}/area-${w}.png`, clip: area });
  // Settings opened downward still fits above 03
  if (w === 1280) {
    await page.click("#settings-advanced summary"); await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/settings-open-1280.png`, clip: area });
  }
  await context.close();
}
console.log("ERRORS", JSON.stringify(errors));
await browser.close();
