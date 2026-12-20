"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const source = fs.readFileSync(path.join(__dirname, "../js/formatter/layout-choice.js"), "utf8");
function load({ saved, width, broken = false }) {
  const store = new Map(saved ? [["chordWikiBarFormatter.screenDesign.v1", saved]] : []);
  const fail = () => { throw new Error("storage unavailable"); };
  const context = {
    innerWidth: width,
    localStorage: broken ? { getItem: fail, setItem: fail } : { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) }
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  return { choice: context.CBFLayoutChoice, store };
}

assert.strictEqual(load({ width: 1280 }).choice.enabled, true);
assert.strictEqual(load({ width: 699 }).choice.enabled, false);
assert.strictEqual(load({ width: 1280, saved: "old" }).choice.enabled, false);
assert.strictEqual(load({ width: 1280, saved: "old" }).choice.old, true);
assert.strictEqual(load({ width: 1280, broken: true }).choice.enabled, true);
const { choice, store } = load({ width: 1280 });
choice.save("old");
assert.strictEqual(store.get("chordWikiBarFormatter.screenDesign.v1"), "old");
assert.doesNotThrow(() => load({ width: 1280, broken: true }).choice.save("old"));
console.log("PASS: screen design choice keeps the narrow layout and survives unavailable storage");
