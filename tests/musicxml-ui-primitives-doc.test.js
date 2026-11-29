"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const docsPath = path.join(root, "docs", "UI_PRIMITIVES.md");
assert.equal(fs.existsSync(docsPath), true, "shared UI primitive contract documentation must exist");

const docs = fs.readFileSync(docsPath, "utf8");
for (const requiredSection of [
  "Button",
  "Card",
  "既存クラスとの互換性",
  "移行ルール",
  "React",
  "Tailwind CSS",
  "shadcn/ui",
]) {
  assert.match(docs, new RegExp(requiredSection.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${requiredSection} must be documented`);
}

for (const selector of [
  "ui-button--default",
  "ui-button--primary",
  "ui-button--secondary",
  "ui-button--icon",
  "ui-card__header",
  "ui-card__body",
  "ui-card__footer",
]) {
  assert.match(docs, new RegExp(selector), `${selector} must be included in the contract documentation`);
}

for (const requiredDecision of [
  "P1-P2の再利用判定",
  "Input / Field",
  "Dialog",
  "Table",
  "Navigation",
  "他システムへ持ち出せる部分",
  "コバッター依存として残す部分",
]) {
  assert.match(docs, new RegExp(requiredDecision.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&")), `${requiredDecision} must be documented`);
}

console.log("PASS: shared UI primitive contract documentation is present");
