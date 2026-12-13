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

// 本文はあっても、日時・signature・設定などが欠けた復旧データは復元に使わない。空の本文も同じ。
const current = {
  inputText: "[C]作業中の本文", correctionText: "4", rowAdoptionModes: ["source"], sourceLineIds: ["line-1"],
  outputOverrides: { "line-1": { text: "手動", baseText: "[C]", suppressed: false } },
  committedOutputText: "確定譜面", settings: { converter: { hyphenUnit: "4" } }
};
const complete = {
  savedAt: now, inputText: "[G]復旧本文", correctionText: "", signature: "s", settings: current.settings
};
const without = (field) => { const copy = { ...complete }; delete copy[field]; return copy; };
for (const damaged of [without("savedAt"), without("signature"), without("settings"), without("correctionText"),
  { inputText: "[G]本文だけ" }, { inputText: "" }, { ...complete, inputText: "" }, { ...complete, inputText: " \n" },
  { ...complete, savedAt: "昨日" }, { ...complete, settings: "x" }, { ...complete, outputOverrides: "x" },
  { ...complete, sourceLineIds: {} }, { ...complete, committedOutputText: 5 }]) {
  const raw = JSON.stringify(damaged);
  const { storage, store } = setup(raw, CRASH_KEY);
  assert.equal(store.getCrash(), null, raw);
  assert.deepEqual(quarantined(storage).map((item) => item.raw), [raw]);
}

// 旧形式（行ID・手動修正・確定譜面がまだ無い形式）は復元でき、無い項目は今の内容を残す。
{
  const legacy = { ...complete, title: "旧形式" };
  const { storage, store } = setup(JSON.stringify(legacy), CRASH_KEY);
  assert.deepEqual(store.getCrash(), legacy);
  assert.equal(quarantined(storage).length, 0);
  assert.equal(historyApi.shouldRestoreCrash(store.getCrash(), current, now - 1), true);
  const merged = historyApi.fillFromCurrent(legacy, current);
  assert.equal(merged.inputText, "[G]復旧本文");
  assert.equal(merged.correctionText, "");
  assert.equal(merged.committedOutputText, "確定譜面", "an older format must not blank the committed score");
  assert.equal(merged.outputOverrides, undefined, "line data of another text is not mixed in");
  const sameText = historyApi.fillFromCurrent({ ...legacy, inputText: current.inputText }, current);
  assert.deepEqual(sameText.outputOverrides, current.outputOverrides);
  assert.deepEqual(sameText.sourceLineIds, current.sourceLineIds);
  assert.deepEqual(sameText.rowAdoptionModes, current.rowAdoptionModes);
  assert.deepEqual(historyApi.fillFromCurrent({ ...legacy, settings: {} }, current).settings, current.settings);
  assert.equal(historyApi.fillFromCurrent({ ...legacy, committedOutputText: "" }, current).committedOutputText, "",
    "a deliberately empty committed score stays empty");
}

// 意図的に本文を空にした後は、古い復旧データで戻さない（アプリは空の本文を復旧データに書かない）。
assert.equal(historyApi.shouldRestoreCrash(complete, { ...current, inputText: "" }, now + 1), false);

// 「使用履歴をすべて削除」は、退避した履歴も消す。
{
  const { storage, store } = setup(JSON.stringify([null, good]));
  store.list();
  store.clearHistory();
  assert.equal(storage.length, 0);
}

console.log("PASS: damaged history is skipped, set aside and never silently lost");
