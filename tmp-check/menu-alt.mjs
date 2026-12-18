// Temporary capture for ROW-042 (A-10, PR #127): the opened 更新▼ menu, now and two alternative looks. Removed after the check. Synthetic data only.
import { chromium } from "playwright-core";
import fs from "node:fs";
const BASE = "http://127.0.0.1:4173/?rowEditA10=1";
const OUT = process.env.OUT_DIR || "shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const synthetic = ["{title:合成データの曲}", "{key:C}", "[C]あさのひかり[G]まどをあけて[Am]かぜがはいる[F]しずかなへや", "[F]ゆっくり[G]あるいて[C]いこう", "[Am]とおくの[Em]まちまで[F]つづく[G]みち", "[C]ことばに[G]できない[Am]きもちを[F]うたに", "", "{comment:サビ}", "[F]ひかりの[G]なかへ[Em]かけだし[Am]ていく", "[Dm]なんどでも[G]はじめから[C]やりなおせる"].join("\n");
const errors = [];
const variants = {
  "1-now": {
    css: "",
    refresh: '<span class="a10-item-label">↻ この行を更新</span><span class="a10-item-note">現在位置と同じ変換後の1行を読み取り、行修正値を更新します。</span>',
    rebuild: '<span class="a10-item-label">↻ 変換後から行修正を復元</span><span class="a10-item-note">変換後の全行から行修正値を推論し直します。現在の行修正値は置き換わります。</span>',
  },
  "2-a-badge": {
    css: `
      html.row-edit-a10 .a10-update-items { width: 20em; }
      html.row-edit-a10 .a10-update-items button:not(.context-help-button) { grid-template-columns: 26px 1fr auto; align-items: center; gap: 9px; padding: 9px 10px; }
      .alt-icon { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: color-mix(in srgb, var(--focus) 16%, var(--panel)); font-size: .9rem; }
      .alt-name { font-weight: 700; font-size: .82rem; }
      .alt-badge { padding: 2px 7px; border-radius: 999px; border: 1px solid var(--line); color: var(--muted); font-size: .68rem; white-space: nowrap; }
      .alt-badge.warn { border-color: #e0b100; background: #fff4c2; color: #6b5200; }`,
    refresh: '<span class="alt-icon">↻</span><span class="alt-name">この行を更新</span><span class="alt-badge">1行</span>',
    rebuild: '<span class="alt-icon">↻</span><span class="alt-name">変換後から行修正を復元</span><span class="alt-badge warn">全行・置き換え</span>',
  },
  "3-b-two-buttons": {
    css: `
      html.row-edit-a10 .a10-update-items { width: 25em; grid-template-columns: 1fr 1fr; gap: 8px; padding: 10px; }
      .alt-head { grid-column: 1 / -1; font-weight: 700; font-size: .8rem; }
      .alt-foot { grid-column: 1 / -1; color: #6b5200; background: #fff4c2; border-radius: 6px; padding: 5px 8px; font-size: .68rem; line-height: 1.45; }
      html.row-edit-a10 .a10-update-items button:not(.context-help-button),
      html.row-edit-a10 .a10-update-items button:not(.context-help-button) + button { gap: 4px; padding: 10px 8px; border: 1px solid var(--line); border-radius: 8px; text-align: center; justify-items: center; }
      html.row-edit-a10 .a10-update-items #correction-rebuild-all { border-color: #e0b100; }
      .alt-big { font-weight: 700; font-size: .8rem; white-space: nowrap; }
      .alt-sub { color: var(--muted); font-size: .68rem; line-height: 1.4; }`,
    refresh: '<span class="alt-big">↻ この行を更新</span><span class="alt-sub">現在位置と同じ変換後の1行を読み取る</span>',
    rebuild: '<span class="alt-big">↻ 変換後から行修正を復元</span><span class="alt-sub">変換後の全行から推論し直す</span>',
    head: "03. 行修正の操作",
    foot: "⚠ 復元すると、現在の行修正値は置き換わりますが、変換後の表示内容は維持されます。",
  },
};
const context = await browser.newContext({ viewport: { width: 960, height: 920 }, deviceScaleFactor: 2 });
await context.route(/googletagmanager|googlesyndication|google-analytics|doubleclick/, (r) => r.abort());
for (const [name, v] of Object.entries(variants)) {
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.classList.contains("row-edit-a10"));
  await page.fill("#input-text", synthetic);
  await page.waitForFunction(() => document.querySelector("#output-text").value.includes("合成データの曲"));
  await page.waitForTimeout(900);
  await page.evaluate(() => { const r = document.querySelector(".output-card").getBoundingClientRect(); window.scrollTo(0, window.scrollY + r.top - 8); });
  await page.click(".a10-update-menu > summary"); await page.waitForTimeout(200);
  if (v) await page.evaluate((v) => {
    const style = document.createElement("style"); style.textContent = v.css; document.head.append(style);
    document.querySelector("#correction-refresh-line").innerHTML = v.refresh;
    document.querySelector("#correction-rebuild-all").innerHTML = v.rebuild;
    const items = document.querySelector(".a10-update-items");
    if (v.head) { const h = document.createElement("div"); h.className = "alt-head"; h.textContent = v.head; items.prepend(h); }
    if (v.foot) { const f = document.createElement("div"); f.className = "alt-foot"; f.textContent = v.foot; items.append(f); }
  }, v);
  await page.mouse.move(5, 5); await page.waitForTimeout(250);
  const box = await page.evaluate(() => { const i = document.querySelector(".a10-update-items").getBoundingClientRect(); const s = document.querySelector(".a10-update-menu > summary").getBoundingClientRect(); return { right: i.right, left: i.left, top: s.top, bottom: i.bottom, vw: innerWidth }; });
  console.log("BOX", name, JSON.stringify(box));
  const x = Math.max(0, Math.min(box.left - 150, box.right + 16 - 580)); const y = Math.max(0, box.top - 30);
  await page.screenshot({ path: `${OUT}/${name}.png`, clip: { x, y, width: Math.min(box.vw - x, 600), height: box.bottom - y + 70 } });
  await page.close();
}
console.log("ERRORS", JSON.stringify(errors));
await browser.close();
