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
const CSS = {
  "3b-mirror-03": `.workspace { grid-template-columns: minmax(0, 1fr) var(--left-column-width); }
    .settings-panel { left: auto !important; right: 0; }
    .input-card { grid-column: 1; }
    html.row-edit-a10 .output-card { grid-column: 1; grid-template-columns: minmax(0, 1fr); }
    html.row-edit-a10 .output-card > * { grid-column: 1; }
    html.row-edit-a10 .correction-card { grid-column: 1; grid-row: 2; }
    .left-lower-stack { grid-column: 2; grid-row: 2 / 4; margin-top: var(--mock-stack-offset, 0px); }
    .right-lower-stack { grid-column: 1; grid-row: 3; }`,
};
const errors = [];
for (const [name, css] of Object.entries(CSS)) for (const [vw, vh] of [[890, 1120], [1280, 1000]]) {
  const context = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2 });
  await context.route(/googletagmanager|googlesyndication|google-analytics|doubleclick/, (r) => r.abort());
  await context.addInitScript(() => localStorage.setItem("chordWikiBarFormatter.theme.v1", "dark"));
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(name + ": " + String(e)));
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.classList.contains("row-edit-a10"));
  await page.fill("#input-text", synthetic);
  await page.waitForFunction(() => document.querySelector("#output-text").value.includes("合成データの曲"));
  await page.waitForTimeout(600);
  if (await page.isVisible("#measure-capacity-warning-dismiss")) { await page.click("#measure-capacity-warning-dismiss"); await page.waitForTimeout(400); }
  if (css) await page.addStyleTag({ content: css });
  await page.evaluate(() => { const t = document.querySelector(".output-card .compact-editor-title label"); if (t) t.innerHTML = "03. 行修正・変換後 <span>/ ROW EDIT</span>"; });
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  await page.waitForTimeout(800);
  await page.evaluate(() => { const s = document.querySelector(".left-lower-stack"); const o = document.querySelector("#output-shell") || document.querySelector(".output-card .editor-shell"); document.querySelector(".workspace").style.setProperty("--mock-stack-offset", `${Math.round(o.getBoundingClientRect().top - s.getBoundingClientRect().top)}px`); });
  await page.evaluate(() => { const t = document.querySelector(".output-card .compact-editor-title label"); if (t) t.innerHTML = "03. 行修正・変換後 <span>/ ROW EDIT</span>"; document.querySelectorAll("textarea, .editor-shell, .chordwiki-preview, .final-card *").forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }); window.scrollTo(0, 0); });
  await page.waitForTimeout(500);
  await page.mouse.move(2, 2);
  const info = await page.evaluate(() => {
    const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
    return JSON.stringify({ theme: document.documentElement.dataset.theme, settings: r(".settings-panel"), input: r(".input-card"), corr: r("#correction-shell"), out: r("#output-shell") || r(".output-card .editor-shell"), lower: r(".left-lower-stack"), final: r(".right-lower-stack"), h: document.documentElement.scrollHeight, overflow: document.documentElement.scrollWidth > innerWidth });
  });
  console.log("LAYOUT", name, vw, info);
  await page.screenshot({ path: `${OUT}/${name}-${vw}.png`, fullPage: true });
  await context.close();
}
console.log("ERRORS", JSON.stringify(errors));
await browser.close();
