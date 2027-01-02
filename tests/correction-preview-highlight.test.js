"use strict";
const assert = require("node:assert/strict");
const preview = require("../js/preview/chordwiki-preview.js");
global.window = {};
require("../js/core/converter.js");
const converter = global.window.CBFConverter;
delete global.window;

function node(name, cls = "cw-code-token") {
  const classes = new Set([cls]);
  return { textContent: name, classList: { add:k=>classes.add(k), remove:k=>classes.delete(k), contains:k=>classes.has(k) } };
}
function row(...tokens) {
  return { querySelectorAll(selector) {
    return selector === ".correction-code-selected"
      ? tokens.filter(x=>x.classList.contains("correction-code-selected")) : tokens;
  } };
}
const a = node("G/B"), rhythm = node("--", "cw-rhythm-token"), b = node("G/B");
const solid = row(a, rhythm, b);
assert.equal(preview.markCorrectionCode(solid, "[|][G/B][--]あ[G/B]お[|]", 1, converter.isChordSymbol), "G/B");
assert.deepEqual(solid.querySelectorAll(".correction-code-selected"), [b]);
assert.equal(preview.markCorrectionCode(solid, "[|][G/B][--]あ[G/B]お[|]", 0, converter.isChordSymbol), "G/B");
assert.deepEqual(solid.querySelectorAll(".correction-code-selected"), [a]);
assert.equal(preview.markCorrectionCode(solid, "[C][G/B]", 0, converter.isChordSymbol), null);
assert.equal(solid.querySelectorAll(".correction-code-selected").length, 0);
const white = node("○", "cw-rhythm-token"), withWhite = row(white, a);
assert.equal(preview.markCorrectionCode(withWhite, "[○][G/B]", 0, converter.isChordSymbol), "○");
assert.deepEqual(withWhite.querySelectorAll(".correction-code-selected"), [white]);
console.log("PASS: correction preview targets preserve occurrence order and refuse uncertain matches.");
