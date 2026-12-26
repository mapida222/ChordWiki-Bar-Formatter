"use strict";
// 自動の行は、行の末尾のコードが括弧つき [( )] なら、その値を 0 にする（手入力の修正値は変えない）。
const assert = require("assert");
const commonFixture = require("./fixtures/converter-common.json");
global.window = global;
require("../js/core/converter.js");

const settings = { ...commonFixture.settings };
const input = "あいうえ[Fm7]おか[Bb7]きくけ[|][(EbM7)]こ";

const auto = CBFConverter.convertChordText(input, settings, []);
assert.match(auto.corrections, /0$/, "末尾の括弧つきコードは0: " + auto.corrections);
assert.doesNotMatch(auto.output.split("[(EbM7)]")[1], /\[[-=>]+\]/, "0のコードの後ろにハイフンを出さない: " + auto.output);

const edited = CBFConverter.convertChordText(input, settings, [auto.corrections.slice(0, -1) + "4"]);
assert.strictEqual(edited.corrections.slice(-1), "4", "手入力の値は変えない");
assert.match(edited.output, /\[\(EbM7\)\]\[----\]/, edited.output);

const plain = CBFConverter.convertChordText("あいうえ[Fm7]おか[Bb7]きくけ[|][EbM7]こ", settings, []);
assert.doesNotMatch(plain.corrections, /0/, "括弧のない末尾は変えない: " + plain.corrections);

const middle = CBFConverter.convertChordText("[(Fm7)]あいうえ[Bb7]きくけ", settings, []);
assert.doesNotMatch(middle.corrections, /0/, "行の途中の括弧つきは変えない: " + middle.corrections);

console.log("PASS: 自動の行末の括弧つきコードは0");
