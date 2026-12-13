"use strict";

// HISTORY-001: 壊れた履歴があっても正常な履歴を使え、壊れたデータは退避して残す（合成データ）。
const assert = require("node:assert/strict");
const historyApi = require("../js/history.js");

class MemoryStorage {
  constructor() { this.values = new Map(); this.full = () => false; }
  get length() { return this.values.size; }
  key(i) { return Array.from(this.values.keys())[i]; }
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) {
    if (this.full(key)) throw new Error("QuotaExceededError");
    this.values.set(key, String(value));
  }
  removeItem(key) { this.values.delete(key); }
}

const now = Date.UTC(2026, 6, 14, 12, 0, 0);
const { HISTORY_KEY, CRASH_KEY, QUARANTINE_PREFIX } = historyApi;
const good = { id: "good", savedAt: now - 1000, title: "正常", inputText: "[C]歌", historyText: "[C]歌" };
const setup = (raw, key = HISTORY_KEY) => {
  const storage = new MemoryStorage();
  storage.setItem(key, raw);
  return { storage, store: historyApi.createStore(storage, () => now) };
};
const quarantined = (storage) => [...storage.values]
  .filter(([key]) => key.startsWith(QUARANTINE_PREFIX)).map(([, value]) => JSON.parse(value));

// 通常履歴に null・日時なし・不正な日時・配列が混ざっても、正常な項目は読めて保存もできる。
{
  const bad = [null, { id: "no-date", historyText: "日時なし" }, { id: "text-date", savedAt: "昨日" },
    { id: "huge", savedAt: 9e15 }, [1], 5];
  const { storage, store } = setup(JSON.stringify([bad[0], good, ...bad.slice(1)]));
  assert.deepEqual(store.list().map((entry) => entry.id), ["good"]);
  for (const entry of store.list()) new Intl.DateTimeFormat("ja-JP").format(new Date(entry.savedAt));
  assert.equal(quarantined(storage).length, 1, "damaged entries are kept aside once");
  assert.deepEqual(JSON.parse(quarantined(storage)[0].raw), bad);
  assert.equal(store.saveHistory({ inputText: "[G]次", historyText: "[G]次" }).saved, true);
  assert.equal(store.list().length, 2);
  assert.equal(quarantined(storage).length, 1);
}

// 文字列の日時は数値にそろえて使い続ける（表示で例外にしない）。
{
  const { store } = setup(JSON.stringify([{ ...good, savedAt: String(good.savedAt) }]));
  assert.equal(store.list()[0].savedAt, good.savedAt);
}

// 読めない内容・配列でない内容は、上書きする前に原文のまま退避する。
for (const raw of ['[{"savedAt":', '{"savedAt":1}', '"text"']) {
  const { storage, store } = setup(raw);
  assert.equal(store.saveHistory({ inputText: "[C]新", historyText: "[C]新" }).saved, true);
  assert.equal(store.list().length, 1);
  assert.deepEqual(quarantined(storage).map((item) => item.raw), [raw]);
}

// 退避できないときは元のデータを書き換えない。正常な項目の一覧は使える。
{
  const raw = JSON.stringify([null, good]);
  const { storage, store } = setup(raw);
  storage.full = (key) => key.startsWith(QUARANTINE_PREFIX);
  assert.deepEqual(store.list().map((entry) => entry.id), ["good"]);
  assert.throws(() => store.saveHistory({ inputText: "[C]新", historyText: "[C]新" }));
  assert.equal(storage.getItem(HISTORY_KEY), raw);
}

// 日時が壊れた曲別の版は一覧に出さず、そのまま残す。
{
  const key = "chordWikiBarFormatter.editorHistory.v1.no-date";
  const raw = JSON.stringify({ id: "no-date", historyText: "版", editorSong: "song" });
  const { storage, store } = setup(raw, key);
  assert.deepEqual(store.list(), []);
  store.saveEditorHistory("次の版", "song");
  assert.equal(store.list().length, 1);
  assert.equal(storage.getItem(key), raw);
}

// 壊れた復旧データは復元に使わず（作業中の内容を空にしない）、退避して残す。
for (const raw of ["[]", "{}", '{"inputText":5}', "{", '"x"']) {
  const { storage, store } = setup(raw, CRASH_KEY);
  assert.equal(store.getCrash(), null, raw);
  assert.equal(storage.getItem(CRASH_KEY), null);
  assert.deepEqual(quarantined(storage).map((item) => item.raw), [raw]);
}
{
  const { storage, store } = setup("{}", CRASH_KEY);
  storage.full = () => true;
  assert.equal(store.getCrash(), null);
  assert.throws(() => store.saveCrash({ inputText: "[C]" }));
  assert.equal(storage.getItem(CRASH_KEY), "{}", "not moved, not overwritten");
}

// 「使用履歴をすべて削除」は、退避した履歴も消す。
{
  const { storage, store } = setup(JSON.stringify([null, good]));
  store.list();
  store.clearHistory();
  assert.equal(storage.length, 0);
}

console.log("PASS: damaged history is skipped, set aside and never silently lost");
