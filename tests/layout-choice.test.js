"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const source = fs.readFileSync(path.join(__dirname, "../js/formatter/layout-choice.js"), "utf8");
function load({ saved, view, broken = false }) {
  const store = new Map(saved ? [["chordWikiBarFormatter.screenDesign.v1", saved]] : []);
  const fail = () => { throw new Error("storage unavailable"); };
  const context = {
    document: { documentElement: { dataset: view ? { cbfView: view } : {} } },
    localStorage: broken ? { getItem: fail, setItem: fail } : { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) }
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  return { choice: context.CBFLayoutChoice, store };
}

assert.strictEqual(load({ view: "new" }).choice.enabled, true);
assert.strictEqual(load({}).choice.enabled, false, "old.html must not turn on the new row editing");
assert.strictEqual(load({ saved: "old" }).choice.old, true);
assert.strictEqual(load({ broken: true }).choice.old, false);
const { choice, store } = load({ view: "new" });
choice.save("old");
assert.strictEqual(store.get("chordWikiBarFormatter.screenDesign.v1"), "old");
assert.doesNotThrow(() => load({ view: "new", broken: true }).choice.save("old"));

// どのページを開くかは、描く前に public/route.js が決める
const route = fs.readFileSync(path.join(__dirname, "../public/route.js"), "utf8");
function go({ saved, width, view, search = "", broken = false }) {
  let moved = null;
  vm.runInNewContext(route, {
    document: { documentElement: { dataset: view ? { cbfView: view } : {} } },
    window: { innerWidth: width },
    location: { search, hash: "", replace: (url) => { moved = url; } },
    localStorage: { getItem: () => { if (broken) throw new Error("storage unavailable"); return saved ?? null; } }
  });
  return moved;
}
assert.strictEqual(go({ width: 1280, view: "new" }), null);
assert.strictEqual(go({ width: 700, view: "new" }), null);
assert.strictEqual(go({ width: 699, view: "new" }), "./old.html");
assert.strictEqual(go({ width: 1280, view: "new", saved: "old" }), "./old.html");
assert.strictEqual(go({ width: 390, view: "new", search: "?import=musicxml" }), "./old.html?import=musicxml", "the query must survive the move");
assert.strictEqual(go({ width: 1280, view: "new", broken: true }), null);
assert.strictEqual(go({ width: 390 }), null);
assert.strictEqual(go({ width: 1280, saved: "old" }), null);
assert.strictEqual(go({ width: 1280 }), "./");
console.log("PASS: screen design choice routes to the matching page and survives unavailable storage");
