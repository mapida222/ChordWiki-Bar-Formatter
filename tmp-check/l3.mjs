// Temporary layout mockups for ROW-042 (A-10). Removed after the capture. Synthetic data only.
import { chromium } from "playwright-core";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4173/?rowEditA10=1";
const OUT = process.env.OUT_DIR || "shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const sec = (name, rows) => [`{ci:【${name}】}`, ...rows];
const synthetic = ["{title:合成データの曲}", "{subtitle:作詞・作曲：テスト}", "{key:C}",
  ...sec("イントロ", ["[C]---- ----[F]---- ----[G]---- ----[C]---- ----"]),
  ...sec("Aメロ", ["[C]あさのひかり[G]まどをあけて[Am]かぜがはいる[F]しずかなへや", "[F]ゆっくり[G]あるいて[C]いこう", "[Am]とおくの[Em]まちまで[F]つづく[G]みち", "[C]ことばに[G]できない[Am]きもちを[F]うたに"]),
  ...sec("Bメロ", ["[Dm]ちいさな[Em]こえで[F]よんだ[G]なまえ", "[Am]ふりむく[Em]きみの[F]かげが[G]ゆれて"]),
  ...sec("サビ", ["[F]ひかりの[G]なかへ[Em]かけだし[Am]ていく", "[Dm]あしたの[G]いろを[C]さがして[Am]いる", "[F]なんども[G]なんども[E]よぶよ[Am]きみを", "[Dm]とどけ[G]この[C]うた[C]"]),
  ...sec("間奏", ["[Am]---- ----[F]---- ----[G]---- ----[C]---- ----"]),
  ...sec("Aメロ2", ["[C]ゆうやけ[G]そらに[Am]とけていく[F]ことば", "[F]ならんで[G]あるく[C]かえりみち", "[Am]わらった[Em]かおを[F]おもい[G]だして"]),
  ...sec("ラスト", ["[F]ひかりの[G]なかへ[Em]かけだし[Am]ていく", "[Dm]とどけ[G]この[C]うた[C]"])].join("\n");
const errors = [];
const rect = (page, s) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; }, s);
async function open(vw, vh, theme, query = "?rowEditA10=1") {
  const context = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2 });
  await context.route(/googletagmanager|googlesyndication|google-analytics|doubleclick/, (r) => r.abort());
  await context.addInitScript((t) => localStorage.setItem("chordWikiBarFormatter.theme.v1", t), theme);
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(`${vw}: ${e}`));
  await page.goto(BASE.replace("?rowEditA10=1", query), { waitUntil: "load" });
  await page.fill("#input-text", synthetic);
  await page.waitForFunction(() => document.querySelector("#output-text").value.includes("合成データの曲"));
  await page.waitForTimeout(600);
  if (await page.isVisible("#measure-capacity-warning-dismiss")) { await page.click("#measure-capacity-warning-dismiss"); await page.waitForTimeout(400); }
  await page.evaluate(() => { document.querySelectorAll("textarea").forEach((e) => { e.scrollTop = 0; }); window.scrollTo(0, 0); });
  await page.waitForTimeout(500);
  await page.mouse.move(2, 2);
  return { context, page };
}
async function layout(page) {
  const out = {};
  for (const [k, s] of Object.entries({ settings: ".settings-panel .settings-shell", input: "#input-shell", corr: "#correction-shell", out: "#output-shell", guide: ".correction-input-guide", final: ".final-card .editor-shell", title: ".output-card .compact-editor-title" })) out[k] = await rect(page, s);
  out.titleText = await page.evaluate(() => document.querySelector(".output-card .compact-editor-title")?.textContent.trim());
  out.overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  return out;
}
for (const [vw, vh, theme] of [[890, 1120, "dark"], [1280, 1000, "dark"], [960, 920, "light"]]) {
  const { context, page } = await open(vw, vh, theme);
  console.log("L3", vw, theme, JSON.stringify(await layout(page)));
  await page.screenshot({ path: `${OUT}/l3-${vw}-${theme}.png`, fullPage: true });
  if (vw === 960) {
    // Corner of 01 on the divider: dragging right should narrow the side column.
    const before = await rect(page, ".settings-panel");
    const corner = await rect(page, ".input-card > .frame-resize-corner");
    const x = (corner[0] + corner[2]) / 2, y = (corner[1] + corner[3]) / 2;
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 40, y, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(400);
    const after = await rect(page, ".settings-panel");
    console.log("DRAG", JSON.stringify({ before, after, layout: await layout(page) }));
    // Open the advanced settings: does 02 cover the guide?
    await page.setViewportSize({ width: 600, height: 900 }); await page.waitForTimeout(500);
    console.log("NARROW", JSON.stringify({ settings: await rect(page, ".settings-panel"), input: await rect(page, ".input-card"), corr: await rect(page, ".correction-card"), offset: await page.evaluate(() => document.querySelector(".workspace").style.getPropertyValue("--a10-side-offset")), titleText: await page.evaluate(() => document.querySelector(".output-card .compact-editor-title")?.textContent.trim()) }));
  }
  await context.close();
}
{
  const { context, page } = await open(960, 920, "light", "");
  console.log("PLAIN", JSON.stringify(await layout(page)));
  await page.screenshot({ path: `${OUT}/plain-960.png` });
  await context.close();
}
console.log("ERRORS", JSON.stringify(errors));
await browser.close();
