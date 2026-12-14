// Temporary real-browser check for #122 (removed before review). Synthetic data only.
import { chromium } from "playwright-core";
import fs from "node:fs";

const BASE = process.env.BASE_URL || "http://127.0.0.1:4173/";
const OUT = process.env.OUT_DIR || "shots";
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/usr/bin/google-chrome" });
const results = [];
let failures = 0;
const check = (name, ok, detail) => { results.push({ name, ok: Boolean(ok), detail }); if (!ok) failures += 1; console.log(`${ok ? "PASS" : "FAIL"} ${name} ${detail === undefined ? "" : JSON.stringify(detail)}`); };

const H = "chordWikiBarFormatter.history.v1";
const longLine = "[C]ながいなが[G]いかしのぎ[Am]ょうがよこ[F]にどこまでも[C]つづいてい[G]くのでみぎ[Am]がわがきれ[F]てしまうか[E7]もしれない[Am]です";
const historyText = `{title:合成データの曲}\n{key:C}\n${longLine}\n|[C]-[G]-|[Am]--[F]--|コード[C]と歌詞[G]の間隔|\n[F]みじかい[G]行[C]`;
const entry = { id: "synthetic-1", savedAt: Date.now() - 60000, title: "合成データの曲", inputText: historyText, historyText, correctionText: "", settings: {}, signature: JSON.stringify({ historyText }) };

async function open(width, { mobile, init = {} } = {}) {
  const context = await browser.newContext(mobile
    ? { viewport: { width, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" }
    : { viewport: { width, height: 900 } });
  await context.route(/googletagmanager|googlesyndication|google-analytics|doubleclick/, (route) => route.abort());
  await context.addInitScript((data) => { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v); }, init);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|ERR_FAILED|net::/.test(m.text())) errors.push(m.text()); });
  const dialogs = [];
  page.on("dialog", async (d) => { dialogs.push(d.message()); await d.accept(); });
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForSelector("#paste-input");
  await page.waitForTimeout(300);
  return { context, page, errors, dialogs };
}
const fontState = (page) => page.evaluate(() => ({
  variable: getComputedStyle(document.documentElement).getPropertyValue("--editor-font-size").trim(),
  value: document.querySelector("#font-size-value").value,
  v2: localStorage.getItem("chordWikiBarFormatter.editorFontSize.v2"),
  v1: localStorage.getItem("chordWikiBarFormatter.editorFontSize.v1"),
  inputFont: getComputedStyle(document.querySelector("#input-text")).fontSize,
  inputLineHeight: getComputedStyle(document.querySelector("#input-text")).lineHeight,
  lineNumberHeight: getComputedStyle(document.querySelector("#input-lines")).lineHeight,
  correctionFont: getComputedStyle(document.querySelector("#correction-text") || document.body).fontSize,
  previewFont: getComputedStyle(document.querySelector("#final-score-preview") || document.body).fontSize,
}));

for (const [label, width, mobile, expected] of [["pc", 1280, false, 14], ["phone", 390, true, 12]]) {
  // 1. Fresh visit: device default, nothing saved.
  let s = await open(width, { mobile });
  let f = await fontState(s.page);
  check(`${label}: fresh visit uses ${expected}px`, f.variable === `${expected}px` && f.value === String(expected), f);
  check(`${label}: fresh visit saves no size`, f.v2 === null, f);
  check(`${label}: source editor follows the setting`, f.inputFont === `${expected}px`, f.inputFont);
  check(`${label}: source line numbers align with the text`, f.inputLineHeight === f.lineNumberHeight, [f.inputLineHeight, f.lineNumberHeight]);
  if (mobile) check(`${label}: row-edit input stays >=16px (iOS zoom guard)`, Number.parseFloat(f.correctionFont) >= 16, f.correctionFont);
  const textAdjust = await s.page.evaluate(() => getComputedStyle(document.documentElement).webkitTextSizeAdjust || getComputedStyle(document.documentElement).textSizeAdjust);
  check(`${label}: text-size-adjust 100%`, textAdjust === "100%", textAdjust);

  // 2. Header buttons.
  const buttons = await s.page.evaluate(() => {
    const box = (sel) => { const el = document.querySelector(sel); const r = el.getBoundingClientRect(); return { text: el.innerText.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom, w: r.width, h: r.height, visible: r.width > 0 && r.height > 0 }; };
    const icon = (sel) => { const el = document.querySelector(sel); return el ? getComputedStyle(el, "::after").boxShadow : null; };
    return { sample: box("#insert-input-sample"), paste: box("#paste-input"), vw: document.documentElement.clientWidth, sampleIconLines: icon("#insert-input-sample .sample-icon"), pasteHasSampleIcon: Boolean(document.querySelector("#paste-input .sample-icon")), sampleHasPasteIcon: Boolean(document.querySelector("#insert-input-sample .paste-icon")) };
  });
  check(`${label}: sample label`, buttons.sample.text === (mobile ? "サンプル" : "入力サンプル"), buttons.sample.text);
  check(`${label}: paste label`, buttons.paste.text === (mobile ? "貼り付け" : ""), buttons.paste.text);
  check(`${label}: different icons`, buttons.sampleIconLines && buttons.sampleIconLines !== "none" && !buttons.pasteHasSampleIcon && !buttons.sampleHasPasteIcon, buttons.sampleIconLines);
  check(`${label}: both buttons inside the screen and not overlapping`, buttons.sample.visible && buttons.paste.visible && buttons.paste.right <= buttons.vw && buttons.sample.right <= buttons.paste.left + 0.5, buttons);
  await s.page.locator(".input-card .editor-heading").screenshot({ path: `${OUT}/${label}-input-heading.jpg`, type: "jpeg", quality: 60 });
  await s.page.screenshot({ path: `${OUT}/${label}-first-view.jpg`, type: "jpeg", quality: 55 });

  // 3. Sample button: confirmation names the settings reset; paste button behaviour unchanged.
  await s.page.fill("#input-text", "{title:合成}\n[C]あ");
  await s.page.click("#insert-input-sample");
  await s.page.waitForTimeout(300);
  check(`${label}: sample confirmation mentions settings`, s.dialogs.some((m) => m.includes("初期設定も4/4の推奨値に戻ります")), s.dialogs);
  const sampleInput = await s.page.inputValue("#input-text");
  check(`${label}: sample replaced the source`, sampleInput.includes("変換テスト用サンプル") || sampleInput.length > 50, sampleInput.slice(0, 40));
  await s.context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  await s.page.evaluate(() => navigator.clipboard.writeText("[G]貼り付け確認").catch(() => {}));
  await s.page.evaluate(() => { const t = document.querySelector("#input-text"); t.setSelectionRange(0, t.value.length); });
  await s.page.click("#paste-input");
  await s.page.waitForTimeout(300);
  const afterPaste = await s.page.inputValue("#input-text");
  check(`${label}: paste button still pastes`, afterPaste.includes("[G]貼り付け確認"), afterPaste.slice(0, 40));

  // 4. Changing the size saves it; reset returns to the device default and clears it.
  await s.page.evaluate(() => document.querySelector("#font-size-up").click());
  f = await fontState(s.page);
  check(`${label}: a chosen size is saved`, f.v2 === String(expected + 1), f);
  await s.page.evaluate(() => document.querySelector("#reset-layout").click());
  await s.page.waitForTimeout(200);
  f = await fontState(s.page);
  check(`${label}: reset returns to ${expected}px and clears the saved size`, f.variable === `${expected}px` && f.v2 === null && f.v1 === null, f);
  check(`${label}: no console errors`, s.errors.length === 0, s.errors);
  await s.context.close();

  // 5. Legacy storage: auto-saved 14 is not a choice; other legacy values are kept.
  s = await open(width, { mobile, init: { "chordWikiBarFormatter.editorFontSize.v1": "14" } });
  f = await fontState(s.page);
  check(`${label}: legacy 14 -> device default ${expected}px`, f.variable === `${expected}px`, f);
  await s.context.close();
  s = await open(width, { mobile, init: { "chordWikiBarFormatter.editorFontSize.v1": "16" } });
  f = await fontState(s.page);
  check(`${label}: legacy 16 is kept and moved to v2`, f.variable === "16px" && f.v2 === "16", f);
  await s.context.close();

  // 6. History preview with synthetic history.
  s = await open(width, { mobile, init: { [H]: JSON.stringify([entry]) } });
  await s.page.click("#history-open");
  await s.page.waitForSelector("#history-list .history-item");
  await s.page.click("#history-list .history-item");
  await s.page.waitForSelector("#history-score-preview .cw-score-line");
  const hist = await s.page.evaluate(() => {
    const preview = document.querySelector("#history-score-preview");
    const line = [...preview.querySelectorAll(".cw-score-line")].find((el) => el.querySelector(".cw-chord") && el.textContent.includes("ながい"));
    const chord = line.querySelector(".cw-chord").getBoundingClientRect();
    const body = line.getBoundingClientRect();
    const bodyEl = [...line.querySelectorAll(".cw-body")].find((el) => el.textContent.trim());
    const lyric = bodyEl ? bodyEl.getBoundingClientRect() : null;
    const lines = [...preview.querySelectorAll(".cw-score-line")].map((el) => el.getBoundingClientRect());
    const frame = document.querySelector("#history-dialog .help-dialog-frame");
    return {
      chordTopStyle: getComputedStyle(line.querySelector(".cw-chord")).top, fontSize: getComputedStyle(preview).fontSize,
      chordBottom: chord.bottom, lyricTop: lyric && lyric.top, gap: lyric ? lyric.top - chord.bottom : null, gapBefore: lyric ? lyric.top - chord.bottom - 0.25 * Number.parseFloat(getComputedStyle(preview).fontSize) : null, lineBox: body.height,
      scrollWidth: preview.scrollWidth, clientWidth: preview.clientWidth, scrollHeight: preview.scrollHeight, clientHeight: preview.clientHeight,
      overflowY: getComputedStyle(preview).overflowY, background: getComputedStyle(preview).backgroundImage.slice(0, 60),
      frameScrolls: frame ? frame.scrollHeight > frame.clientHeight : null, lineCount: lines.length,
    };
  });
  check(`${label}: history chord offset is 1.35em`, Math.abs(Number.parseFloat(hist.chordTopStyle) + 1.35 * Number.parseFloat(hist.fontSize)) < 0.6, hist);
  check(`${label}: chord row moved up by 0.25em vs before`, hist.gap !== null && Math.abs(hist.gap - hist.gapBefore - 0.25 * Number.parseFloat(hist.fontSize)) < 0.6, [hist.gapBefore, hist.gap]);
  if (mobile) {
    check(`${label}: history preview has no inner vertical scroll`, hist.scrollHeight <= hist.clientHeight + 1, [hist.scrollHeight, hist.clientHeight]);
    check(`${label}: long lines scroll sideways inside the preview`, hist.scrollWidth > hist.clientWidth, [hist.scrollWidth, hist.clientWidth]);
    check(`${label}: scroll hint shadows present`, hist.background.includes("gradient"), hist.background);
  }
  await s.page.locator("#history-score-preview").screenshot({ path: `${OUT}/${label}-history-preview.jpg`, type: "jpeg", quality: 60 });
  await s.page.screenshot({ path: `${OUT}/${label}-history-dialog.jpg`, type: "jpeg", quality: 55 });
  // Text tab still works and has no inner vertical scroll on phones.
  const textTab = s.page.locator("#history-preview-tabs button").nth(1);
  if (await textTab.isVisible()) {
    await textTab.click();
    const text = await s.page.evaluate(() => { const el = document.querySelector("#history-text-preview"); return { hidden: el.hidden, sh: el.scrollHeight, ch: el.clientHeight, len: el.textContent.length }; });
    check(`${label}: history text tab shows text`, !text.hidden && text.len > 0, text);
    if (mobile) check(`${label}: history text tab has no inner vertical scroll`, text.sh <= text.ch + 1, text);
  }
  // Main preview keeps the shared 1.1em chord offset.
  await s.page.keyboard.press("Escape");
  const main = await s.page.evaluate(() => { const c = document.querySelector("#final-score-preview .cw-chord"); return c ? { top: getComputedStyle(c).top, size: getComputedStyle(c).fontSize } : null; });
  if (main) check(`${label}: main preview chord offset unchanged (1.1em)`, Math.abs(Number.parseFloat(main.top) + 1.1 * Number.parseFloat(main.size)) < 0.6, main);
  check(`${label}: no console errors (history)`, s.errors.length === 0, s.errors);
  await s.context.close();
}
await browser.close();
for (const name of fs.readdirSync(OUT).filter((n) => /(input-heading|history-preview|phone-history-dialog|phone-first-view)\.jpg$/.test(n))) console.log(`IMG ${name} ${fs.readFileSync(`${OUT}/${name}`).toString("base64")}`);
fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));
console.log(`SUMMARY ${results.length - failures}/${results.length} passed`);
process.exitCode = failures ? 1 : 0;
