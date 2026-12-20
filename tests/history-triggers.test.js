"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(root, "js", "formatter", "app.js"), "utf8").replace(/\r\n/g, "\n"); // Windows の CRLF 作業ツリーでも同じ照合にする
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
assert.strictEqual((app.match(/notifySaved\(/g) || []).length, 5, "three success messages, the copy helper and the helper itself");
// コピー時保存の直後のコピー成功通知が、削った通知を上書きしない（PR #123 実ブラウザ確認の指摘）。
assert(!/saveCurrentHistory\(false, true\); notify\(/.test(app), "no copy path overwrites the notice with a plain notify");
assert(!/saveCurrentHistory\(false, true\); notifySaved\(/.test(app), "copy paths go through notifyCopied");
assert(app.includes('const HISTORY_SAVE_FAILED_NOTICE = "使用履歴を保存できませんでした。ブラウザの保存容量を確認してください。";'), "the existing failure notice is unchanged");

// #122（HISTORY-001）：コピー時に使用履歴の保存が失敗したら、その通知をコピー成功の通知で消さない。
assert.strictEqual((app.match(/saveCurrentHistory\(false, true\); notifyCopied\("[^"]+コピーしました。"\)/g) || []).length, 3, "all three copy paths use notifyCopied");
assert(/function saveCurrentHistory\(manual = false, silent = false\) \{\n    historySaveFailed = false;/.test(app), "each save attempt starts from a clean state");
assert(/catch \(_error\) \{\n      historySaveFailed = true;\n      notify\(HISTORY_SAVE_FAILED_NOTICE, true\);/.test(app), "a failed save is remembered for the copy notice");
assert(/function notifyCopied\(message\) \{\n    if \(historySaveFailed\) notify\(`\$\{message\}ただし、\$\{HISTORY_SAVE_FAILED_NOTICE\}`, true, 8000\);\n    else notifySaved\(message\);\n  \}/.test(app), "the copy notice carries the save failure as an error");

console.log("PASS: editing-idle and successful-copy history triggers");
