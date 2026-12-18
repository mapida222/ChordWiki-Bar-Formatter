// Temporary capture for ROW-042 (A-10, PR #127) at Windows half-screen sizes. Removed after the check. Synthetic data only.
import { chromium } from "playwright-core";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4173/?rowEditA10=1";
const OUT = process.env.OUT_DIR || "shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const synthetic = ["{title:合成データの曲}", "{key:C}", "[C]あさのひかり[G]まどをあけて[Am]かぜがはいる[F]しずかなへや", "[F]ゆっくり[G]あるいて[C]いこう", "[Am]とおくの[Em]まちまで[F]つづく[G]みち", "[C]ことばに[G]できない[Am]きもちを[F]うたに", "", "{comment:サビ}", "[F]ひかりの[G]なかへ[Em]かけだし[Am]ていく", "[Dm]なんどでも[G]はじめから[C]やりなおせる", "[F]そらを[G]みあげて[C]わらおう", "[C]さいごの[G]ぎょう[C]です"].join("\n");
const errors = [];
// 1920x1080 at 100% (half = 960) and at 125% (half = 768 CSS px); browser bars and taskbar take the rest of the height.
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
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${OUT}/w${w}-1-top.png` });
  for (const i of [3, 5]) { await page.hover(`#correction-modes .correction-mode-row[data-line="${i}"]`); await page.click(`#correction-modes .a10-switch[data-line="${i}"]`); await page.waitForTimeout(600); }
  const lines = (await page.inputValue("#correction-text")).split("\n");
  lines[11] = "4444444";
  await page.fill("#correction-text", lines.join("\n")); await page.waitForTimeout(600);
  const out = (await page.inputValue("#output-text")).split("\n"); out[3] += "よ";
  await page.fill("#output-text", out.join("\n")); await page.waitForTimeout(800);
  await page.evaluate(() => { const r = document.querySelector(".output-card").getBoundingClientRect(); window.scrollTo(0, window.scrollY + r.top - 8); });
  await page.mouse.move(5, 5);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/w${w}-2-table.png` });
  // Hover on row 9 shows its switch; settings opened with 表示設定▼.
  await page.click("#output-settings-toggle"); await page.waitForTimeout(300);
  const r9 = await page.locator('#correction-modes .correction-mode-row[data-line="8"]').boundingBox();
  await page.mouse.move(r9.x + r9.width / 2, r9.y + r9.height / 2); await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/w${w}-3-hover-settings.png` });
  const boxes = await page.evaluate(() => Object.fromEntries(["#settings-shell", "#correction-shell", "#output-shell", ".output-card > .editor-heading"].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [s, [Math.round(r.left), Math.round(r.width)]]; })));
  await page.click(".a10-update-menu > summary"); await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/w${w}-5-update-menu.png` });
  const mb = await page.locator(".a10-update-items").boundingBox(); const sm = await page.locator(".a10-update-menu > summary").boundingBox();
  await page.screenshot({ path: `${OUT}/w${w}-7-menu-zoom.png`, clip: { x: Math.max(0, mb.x - 120), y: sm.y - 8, width: mb.width + 240, height: mb.y + mb.height - sm.y + 24 } });
  await page.click(".a10-update-menu > summary"); await page.waitForTimeout(200);
  const fit = await page.evaluate(() => {
    const shell = document.querySelector("#correction-shell").getBoundingClientRect();
    const tags = [...document.querySelectorAll("#correction-modes .a10-tag")].map((t) => { const r = t.getBoundingClientRect(); return [t.textContent, Math.round(r.width), Math.round(shell.right - r.right)]; });
    return { var: getComputedStyle(document.querySelector(".workspace")).getPropertyValue("--a10-correction-width"), shell: Math.round(shell.width), tags };
  });
  console.log("FIT", w, JSON.stringify(fit));
  // A longer value widens 03.
  const longer = (await page.inputValue("#correction-text")).split("\n"); longer[10] = "4/^3^3^2/44s4@4x";
  await page.fill("#correction-text", longer.join("\n")); await page.waitForTimeout(600);
  console.log("FIT-LONG", w, await page.evaluate(() => { const t = document.querySelector("#correction-text"); const h = document.querySelector("#correction-highlight"); const rg = document.createRange(); rg.selectNodeContents(h); const hl = h.getBoundingClientRect().left; const ends = [...rg.getClientRects()].map((r) => Math.round(r.right - hl)); return JSON.stringify({ drawnMax: Math.max(...ends), hlPad: getComputedStyle(h).paddingLeft, font: getComputedStyle(t).font, hfont: getComputedStyle(h).font, shell: Math.round(document.querySelector("#correction-shell").getBoundingClientRect().width), scrollW: t.scrollWidth, clientW: t.clientWidth }); }));
  await page.mouse.move(5, 5); await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/w${w}-4-long-value.png` });
  const sb = await page.locator("#correction-shell").boundingBox();
  await page.screenshot({ path: `${OUT}/w${w}-6-column-zoom.png`, clip: { x: sb.x - 4, y: sb.y - 4, width: sb.width + 60, height: Math.min(sb.height, 420) } });
  const tags = await page.evaluate(() => [...document.querySelectorAll("#correction-modes .correction-mode-row")].map((r) => r.dataset.a10Tag || "-").join(","));
  console.log("BOXES", w, JSON.stringify(boxes), tags);
  await context.close();
}
console.log("ERRORS", JSON.stringify(errors));
await browser.close();
