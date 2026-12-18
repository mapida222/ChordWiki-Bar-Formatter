// Temporary capture for ROW-042 (A-10, PR #127): where to put the 行修正 symbols panel. Removed after the check. Synthetic data only.
// Option 1 is a mock made in the page (the panel moved above the table); option 2 is the current layout.
import { chromium } from "playwright-core";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4173/?rowEditA10=1";
const OUT = process.env.OUT_DIR || "shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const synthetic = ["{title:合成データの曲}", "{key:C}", "[C]あさのひかり[G]まどをあけて[Am]かぜがはいる[F]しずかなへや", "[F]ゆっくり[G]あるいて[C]いこう", "[Am]とおくの[Em]まちまで[F]つづく[G]みち", "[C]ことばに[G]できない[Am]きもちを[F]うたに", "", "{comment:サビ}", "[F]ひかりの[G]なかへ[Em]かけだし[Am]ていく", "[Dm]なんどでも[G]はじめから[C]やりなおせる", "[F]そらを[G]みあげて[C]わらおう", "[C]さいごの[G]ぎょう[C]です"].join("\n");
const errors = [];
for (const [w, h, dpr] of [[960, 920, 1], [768, 720, 1.25]]) {
  for (const option of [1, 2]) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr * 2 });
    await context.route(/googletagmanager|googlesyndication|google-analytics|doubleclick/, (r) => r.abort());
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(BASE, { waitUntil: "load" });
    await page.waitForFunction(() => document.documentElement.classList.contains("row-edit-a10"));
    await page.fill("#input-text", synthetic);
    await page.waitForFunction(() => document.querySelector("#output-text").value.includes("合成データの曲"));
    await page.waitForTimeout(700);
    if (option === 1) {
      await page.evaluate(() => {
        const guide = document.querySelector(".correction-input-guide");
        const card = document.querySelector(".output-card");
        guide.style.cssText = "grid-column: 1; grid-row: 1 / 4; align-self: start; margin: 0 0 8px; width: var(--a10-correction-width); box-sizing: border-box;";
        card.insertBefore(guide, card.firstChild);
        window.dispatchEvent(new Event("resize"));
      });
      await page.waitForTimeout(700);
    }
    await page.mouse.move(2, 2);
    await page.evaluate(() => { const r = document.querySelector(".workspace").getBoundingClientRect(); window.scrollTo(0, window.scrollY + r.top - 6); });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${OUT}/opt${option}-w${w}.png` });
    const box = await page.evaluate(() => { const s = document.querySelector("#output-shell").getBoundingClientRect(); const c = document.querySelector("#correction-shell").getBoundingClientRect(); return { outTop: Math.round(s.top), corrTop: Math.round(c.top), corrLeft: Math.round(c.left) }; });
    console.log("BOX", option, w, JSON.stringify(box));
    await context.close();
  }
}
console.log("ERRORS", JSON.stringify(errors));
await browser.close();
