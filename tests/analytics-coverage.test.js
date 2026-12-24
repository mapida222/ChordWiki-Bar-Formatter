"use strict";

// [PUBLIC-006] 公開ページすべてで利用状況を計測し、セキュリティ設定（CSP）が計測の通信を止めないことを確かめる。
// 許可先はGoogle公式のCSP案内（Google Analytics）に合わせる。

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const GTAG = "https://www.googletagmanager.com/gtag/js?id=G-5584BE36ZV";

// 利用者が開くページ。chordwiki-preview.html は本体ページから開く別窓のプレビューなので数えない。
const measuredPages = ["index.html", "old.html", "privacy.html", "committed-preview.html", "musicxml-converter.html"];
const entryImportsAnalytics = read("js/entries/main.js").includes('import "../formatter/analytics.js";');

function cspOf(html) {
  const match = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
  if (!match) return null;
  return Object.fromEntries(match[1].split(";").map((part) => part.trim()).filter(Boolean).map((part) => {
    const [name, ...values] = part.split(/\s+/);
    return [name, values];
  }));
}

function allows(csp, directive, source) {
  const values = csp[directive] || csp["default-src"] || [];
  return values.includes(source);
}

for (const page of measuredPages) {
  const html = read(page);
  assert(html.includes(`src="${GTAG}"`), `${page}: Googleタグ（gtag.js）を読み込む`);
  const loadsConfig = /<script type="module" src="\/?js\/formatter\/analytics\.js"><\/script>/.test(html)
    || (entryImportsAnalytics && html.includes('src="/js/entries/main.js"'));
  assert(loadsConfig, `${page}: 計測の設定（analytics.js）を読み込む`);

  const csp = cspOf(html);
  if (!csp) continue; // CSPのないページは通信を止めない
  assert(allows(csp, "script-src", "https://www.googletagmanager.com"), `${page}: script-srcでgtag.jsを許可`);
  for (const source of ["https://www.googletagmanager.com", "https://*.google-analytics.com", "https://*.google.com"]) {
    assert(allows(csp, "connect-src", source), `${page}: connect-srcで${source}を許可`);
  }
  for (const source of ["https://www.googletagmanager.com", "https://*.google-analytics.com"]) {
    assert(allows(csp, "img-src", source), `${page}: img-srcで${source}を許可`);
  }
  for (const directive of ["object-src", "base-uri", "form-action"]) {
    assert.deepStrictEqual(csp[directive], ["'none'"], `${page}: ${directive}は'none'のまま`);
  }
}

// 計測を入れても、広告は今回入れていないページへ広げない
for (const page of ["committed-preview.html", "musicxml-converter.html"]) {
  assert(!read(page).includes("adsbygoogle"), `${page}: 広告コードは追加しない`);
}

console.log(`PASS: ${measuredPages.length}ページでGoogleタグを読み込み、CSPが計測の通信を許可`);
