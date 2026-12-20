"use strict";
// HISTORY-005: the custom Undo of the source/result editors treats one IME composition as one edit.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const source = fs.readFileSync(path.join(__dirname, "..", "js", "formatter", "app.js"), "utf8");
const start = source.indexOf("function installLocalEditorHistory(textarea)");
const end = source.indexOf("[elements.input, elements.output, elements.committedOutput].forEach(installLocalEditorHistory)", start);
assert.ok(start >= 0 && end > start);
const installLocalEditorHistory = new Function(`${source.slice(start, end)}; return installLocalEditorHistory;`)();

class FakeTextarea extends EventTarget {
  constructor(value) { super(); this.value = value; this.selectionStart = this.selectionEnd = value.length; }
  setSelectionRange(from, to) { this.selectionStart = from; this.selectionEnd = to; }
}
const fire = (editor, type, props = {}) => editor.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), props));
const edit = (editor, value, props) => {
  fire(editor, "beforeinput", props);
  editor.value = value;
  editor.setSelectionRange(value.length, value.length);
  fire(editor, "input", props);
};
const compose = (editor, readings, finalText) => {
  const base = editor.value;
  fire(editor, "compositionstart");
  for (const text of [...readings, finalText]) edit(editor, base + text, { isComposing: true });
  fire(editor, "compositionend");
};
const key = (editor, name, props = {}) => fire(editor, "keydown", { key: name, ctrlKey: true, ...props });

const editor = new FakeTextarea("[C]");
installLocalEditorHistory(editor);
edit(editor, "[C]a");
compose(editor, ["k", "か", "かn", "かんじ"], "漢字");
compose(editor, ["う", "うた"], "歌");
assert.equal(editor.value, "[C]a漢字歌");
key(editor, "z"); assert.equal(editor.value, "[C]a漢字", "one Undo removes one confirmed word");
key(editor, "z"); assert.equal(editor.value, "[C]a");
key(editor, "z"); assert.equal(editor.value, "[C]", "ordinary typing keeps its own Undo step");
key(editor, "y"); key(editor, "z", { shiftKey: true });
assert.equal(editor.value, "[C]a漢字", "Redo restores confirmed words, not unconfirmed readings");

compose(editor, ["x"], "");
key(editor, "z"); assert.equal(editor.value, "[C]a", "a cancelled composition adds no Undo step");

fire(editor, "compositionstart");
edit(editor, "[C]aか", { isComposing: true });
assert.equal(key(editor, "z", { isComposing: true }), true, "Ctrl+Z during composition is left to the IME");
assert.equal(editor.value, "[C]aか");

console.log("PASS: HISTORY-005 one IME composition is one Undo step in the source and result editors");
