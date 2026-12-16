// Temporary layout look for ROW-042 (A-10, PR #127). Removed after the check. Synthetic data only.
import { chromium } from "playwright-core";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4173/?rowEditA10=1";
const OUT = process.env.OUT_DIR || "shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const synthetic = ["{title:合成データの曲}", "{key:C}", "[C]あさのひかり[G]まどをあけて[Am]かぜがはいる[F]しずかなへや", "[F]ゆっくり[G]あるいて[C]いこう", "[Am]とおくの[Em]まちまで[F]つづく[G]みち", "[C]ことばに[G]できない[Am]きもちを[F]うたに", "", "{comment:サビ}", "[F]ひかりの[G]なかへ[Em]かけだし[Am]ていく", "[Dm]なんどでも[G]はじめから[C]やりなおせる", "[F]そらを[G]みあげて[C]わらおう", "[C]さいごの[G]ぎょう[C]です"].join("\n");
for (const w of [1280, 1600]) {
  const context = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
  await context.route(/googletagmanager|googlesyndication|google-analytics|doubleclick/, (r) => r.abort());
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.classList.contains("row-edit-a10"));
  await page.fill("#input-text", synthetic);
  await page.waitForFunction(() => document.querySelector("#output-text").value.includes("合成データの曲"));
  await page.waitForTimeout(900);
  const boxes = await page.evaluate(() => Object.fromEntries(["#settings-shell", ".settings-panel", ".correction-card", "#correction-shell", ".output-card", "#output-shell", ".input-card", ".left-lower-stack", ".right-lower-stack", ".workspace"].map((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return [s, r && [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]]; })));
  console.log("BOXES", w, JSON.stringify(boxes));
  await page.screenshot({ path: `${OUT}/full-${w}.png`, fullPage: true });
  await browser.contexts()[0]?.close();
}
await browser.close();
