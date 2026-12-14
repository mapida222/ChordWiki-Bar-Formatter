"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "js", "app.js"), "utf8");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

assert(app.includes("const HISTORY_DELAY_MS = 1 * 60 * 1000;"));
assert.strictEqual((app.match(/saveCurrentHistory\(false, true\)/g) || []).length, 3);
assert(app.includes('$("#copy-output").addEventListener'));
assert(app.includes('$("#copy-final-output").addEventListener'));
assert(app.includes('$("#copy-committed-output").addEventListener'));
assert(html.includes("入力停止から1分後"));
assert(html.includes("コピー成功時"));
assert(html.includes("自動保存します"));
assert(!html.includes("入力停止から10分後"));

// #120（HISTORY-001）：容量不足で古い使用履歴を削ったら件数を通知する。同じ操作の成功通知で消さない。
assert(/onTrim: \(\{ dropped, kept \}\) =>/.test(app), "history store reports dropped items to the page");
assert(app.includes("古い使用履歴を${dropped}件削除しました（残り${kept}件）"));
assert.strictEqual((app.match(/notifySaved\(/g) || []).length, 7, "six success messages plus the helper itself");
// コピー時保存の直後のコピー成功通知が、削った通知を上書きしない（PR #123 実ブラウザ確認の指摘）。
assert.strictEqual((app.match(/saveCurrentHistory\(false, true\); notifySaved\("[^"]+コピーしました。"\)/g) || []).length, 3);
assert(!/saveCurrentHistory\(false, true\); notify\(/.test(app), "no copy path overwrites the notice with a plain notify");
assert(app.includes("使用履歴を保存できませんでした。ブラウザの保存容量を確認してください。"), "the existing failure notice is unchanged");

console.log("PASS: editing-idle and successful-copy history triggers");
