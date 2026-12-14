import { chromium, devices } from "playwright-core";
const URL = "https://raw.githack.com/mapida222/ChordWiki-Bar-Formatter/4a3b116ed99fa1b62dd638d60d3369fdd7bdfef6/preview-pr125/index.html";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const results = [];
for (const [name, opts] of [["phone", { ...devices["iPhone 13"], defaultBrowserType: undefined }], ["pc", { viewport: { width: 1280, height: 900 } }]]) {
  delete opts.defaultBrowserType;
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const failed = [];
  page.on("response", (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
  const resp = await page.goto(URL, { waitUntil: "networkidle" });
  const info = await page.evaluate(() => ({
    title: document.title,
    font: getComputedStyle(document.documentElement).getPropertyValue("--editor-font-size").trim(),
    sample: document.querySelector("#insert-input-sample")?.innerText.trim(),
    pasteLabel: document.querySelector(".paste-input-label") ? getComputedStyle(document.querySelector(".paste-input-label")).display : null,
    head: document.documentElement.outerHTML.slice(0, 400),
    width: document.documentElement.scrollWidth,
    cssLoaded: [...document.styleSheets].length
  }));
  results.push({ name, status: resp.status(), ctype: resp.headers()["content-type"], info, errors, failed });
  await ctx.close();
}
await browser.close();
console.log(JSON.stringify(results, null, 2));
const ok = results.every((r) => r.status === 200 && /text\/html/.test(r.ctype) && r.failed.length === 0 && r.errors.length === 0)
  && results[0].info.font === "12px" && results[1].info.font === "14px";
console.log(ok ? "GITHACK CHECK PASS" : "GITHACK CHECK FAIL");
process.exitCode = ok ? 0 : 1;
