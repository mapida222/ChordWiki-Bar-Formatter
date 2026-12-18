// Temporary capture for ROW-042 (A-10, PR #127): five ways to place the heading buttons, drawn on the real page. Removed after the check. Synthetic data only.
import { chromium } from "playwright-core";
import fs from "node:fs";
const OUT = process.env.OUT_DIR || "shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const synthetic = ["{title:合成データの曲}", "{key:C}", "[C]あさのひかり[G]まどをあけて[Am]かぜがはいる[F]しずかなへや", "[F]ゆっくり[G]あるいて[C]いこう", "[Am]とおくの[Em]まちまで[F]つづく[G]みち", "[C]ことばに[G]できない[Am]きもちを[F]うたに", "", "{comment:サビ}", "[F]ひかりの[G]なかへ[Em]かけだし[Am]ていく"].join("\n");
const errors = [];
const CSS = `
.alt-btn { display:inline-flex; align-items:center; gap:4px; min-height:28px; padding:3px 10px; border:1px solid var(--line); border-radius:7px; background:var(--panel); color:var(--text); font:inherit; font-weight:500; font-size:.7rem; white-space:nowrap; }
.alt-btn.small { min-height:22px; padding:1px 7px; font-size:.68rem; }
.alt-wrap { position:relative; display:inline-flex; }
.alt-drop { position:absolute; z-index:30; top:calc(100% + 4px); right:0; display:grid; gap:2px; min-width:17em; padding:6px; border:1px solid var(--line); border-radius:8px; background:var(--panel); box-shadow:0 6px 18px rgb(0 0 0 / .14); font-size:.78rem; text-align:left; }
.alt-drop .sec { margin:4px 6px 2px; color:var(--muted); font-size:.68rem; font-weight:700; }
.alt-drop .it { padding:6px 8px; border-radius:6px; white-space:nowrap; }
.alt-drop hr { width:100%; margin:4px 0; border:0; border-top:1px solid var(--line); }
.alt-hide { display:none !important; }
.alt-band-btns { margin-left:auto; display:inline-flex; gap:6px; }
`;
const variants = ["1-column", "2-role-now", "3-main-out", "4-settings-shown", "5-one-menu"];
const context = await browser.newContext({ viewport: { width: 960, height: 920 }, deviceScaleFactor: 2 });
await context.route(/googletagmanager|googlesyndication|google-analytics|doubleclick/, (r) => r.abort());
for (const name of variants) {
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("http://127.0.0.1:4173/?rowEditA10=1", { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.classList.contains("row-edit-a10"));
  await page.fill("#input-text", synthetic);
  await page.waitForFunction(() => document.querySelector("#output-text").value.includes("合成データの曲"));
  await page.waitForTimeout(900);
  if (name === "4-settings-shown") { await page.click("#output-settings-toggle"); await page.waitForTimeout(300); }
  await page.evaluate(({ name, CSS }) => {
    const style = document.createElement("style"); style.textContent = CSS; document.head.append(style);
    const menu = document.querySelector(".a10-update-menu");
    const toggle = document.querySelector("#output-settings-toggle");
    const btn = (text, cls = "") => { const b = document.createElement("button"); b.type = "button"; b.className = `alt-btn ${cls}`; b.textContent = text; return b; };
    const drop = (html) => { const d = document.createElement("div"); d.className = "alt-drop"; d.innerHTML = html; return d; };
    const wrap = (b, d) => { const w = document.createElement("span"); w.className = "alt-wrap"; w.append(b); if (d) w.append(d); return w; };
    if (name === "1-column") {
      menu.classList.add("alt-hide"); toggle.classList.add("alt-hide");
      const c = document.querySelector(".correction-column-headings span:nth-child(2)");
      c.style.display = "flex"; c.style.alignItems = "center"; c.style.gap = "6px"; c.append(btn("↻▼", "small"));
      const band = document.querySelector(".output-column-headings"); band.style.position = "relative";
      const g = document.createElement("div"); g.style.cssText = "position:absolute; z-index:5; right:110px; top:50%; transform:translateY(-50%);"; g.append(btn("表示設定▼", "small")); band.append(g);
    }
    if (name === "3-main-out") {
      menu.classList.add("alt-hide"); toggle.classList.add("alt-hide");
      menu.before(btn("↻ この行を更新"));
      toggle.before(wrap(btn("その他▼"), drop('<div class="it">↻ 変換後から行修正を復元</div><hr><div class="sec">表示設定</div><div class="it">☑ 差分背景</div><div class="it">☐ 小節線[|]にカッコをつけない</div><div class="it">歌詞行のハイフン：指定数だけ省略</div>')));
    }
    if (name === "4-settings-shown") toggle.classList.add("alt-hide");
    if (name === "5-one-menu") {
      menu.classList.add("alt-hide"); toggle.classList.add("alt-hide");
      toggle.before(wrap(btn("設定▼"), drop('<div class="sec">表示設定</div><div class="it">☑ 差分背景</div><div class="it">☐ 小節線[|]にカッコをつけない</div><div class="it">歌詞行のハイフン：指定数だけ省略</div><hr><div class="sec">行修正の操作</div><div class="it">↻ この行を更新</div><div class="it">↻ 変換後から行修正を復元</div>')));
    }
    const r = document.querySelector(".output-card").getBoundingClientRect(); window.scrollTo(0, window.scrollY + r.top - 8);
  }, { name, CSS });
  await page.mouse.move(5, 5); await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${name}.png`, clip: { x: 0, y: 0, width: 960, height: name === "4-settings-shown" ? 520 : 440 } });
  await page.close();
}
console.log("ERRORS", JSON.stringify(errors));
await browser.close();
