"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const testWorkflow = fs.readFileSync(path.join(root, ".github", "workflows", "test.yml"), "utf8");
const pagesWorkflow = fs.readFileSync(path.join(root, ".github", "workflows", "pages.yml"), "utf8");
const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");

assert(testWorkflow.includes("node-version: 24"));
assert(testWorkflow.includes("run: npm ci"));
assert(testWorkflow.includes("run: npm run verify"));
assert(pagesWorkflow.includes("actions/upload-pages-artifact@v5"));
assert(pagesWorkflow.includes("actions/deploy-pages@v5"));
assert(pagesWorkflow.includes("run: npm ci"));
assert(pagesWorkflow.includes("run: npm run verify"));
assert(pagesWorkflow.includes("path: dist"));
assert(!pagesWorkflow.includes("row-edit-test.html"));
assert(readme.includes("## 使い方"));
assert(readme.includes("![ヘルプ・使い方：ツール概要](docs/images/readme-help01.png)"));
assert(readme.includes("![基本的な使い方](docs/images/readme-help-basic-flow.png)"));
assert(readme.includes("### 変換例"));
assert(readme.includes("![変換前](docs/images/readme-conversion.png)"));
assert(readme.includes("![行修正](docs/images/readme-row-edit.png)"));
assert(readme.includes("![譜面プレビュー](docs/images/readme-score-preview.png)"));
assert(readme.includes("![詳しい修正方法](docs/images/readme-help-adjust.png)"));
assert(readme.includes("## できること"));
assert(readme.indexOf("## できること") < readme.indexOf("## 使い方"));
assert(readme.includes("## リアルタイムエディター"));
assert(readme.includes("![リアルタイムエディター](docs/images/readme-realtime-editor.png)"));
assert(readme.includes("- 編集内容をリアルタイムで譜面へ反映"));
assert(!readme.includes("要点："));
assert(readme.includes("[Releases](https://github.com/mapida222/ChordWiki-Bar-Formatter/releases)"));
assert(!readme.includes("127.0.0.1:5173"));
assert(!readme.includes("画面の番号に沿って、次の5段階で使います。"));

console.log("PASS: GitHub CI, curated Pages deployment, README help image and Releases link");

// 公開リポジトリへ、ショートカットやPC固有のユーザーフォルダのパスを登録しない。
const { execFileSync } = require("node:child_process");
const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
assert.deepStrictEqual(tracked.filter((name) => /\.lnk$/i.test(name)), []);
const withUserPath = tracked.filter((name) => /\.(md|js|mjs|json|html|css|bat|ps1)$/i.test(name))
  .filter((name) => fs.existsSync(path.join(root, name)))
  .filter((name) => /[A-Za-z]:[\\/]+Users[\\/]+(?!<|%)[^\\/\s"'`)]+[\\/]/.test(fs.readFileSync(path.join(root, name), "utf8")));
assert.deepStrictEqual(withUserPath, []);
