"use strict";

// #118（HISTORY-001 残件）：退避データの閲覧・復元・通知・削除の安全性（合成データ）。
const assert = require("node:assert/strict");
const historyApi = require("../js/core/history.js");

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

const DAY = 24 * 60 * 60 * 1000;
const now = Date.UTC(2026, 11, 14, 0, 0, 0);
const { HISTORY_KEY, CRASH_KEY, QUARANTINE_PREFIX } = historyApi;
const WORK_KEYS = ["chordWikiBarFormatter.inputText.v1", "chordWikiBarFormatter.committedOutput.v1"];
const setup = (entries) => {
  const storage = new MemoryStorage();
  for (const [key, value] of entries) storage.setItem(key, value);
  WORK_KEYS.forEach((key) => storage.setItem(key, "作業中"));
  const notices = [];
  const store = historyApi.createStore(storage, () => now, { onQuarantine: (n) => notices.push(n) });
  return { storage, store, notices };
};
const snapshotOf = (storage) => new Map(storage.values);

// 通知：退避した瞬間に1回だけ。同じ内容の再退避では出さない。
{
  const { store, notices } = setup([[HISTORY_KEY, JSON.stringify([null, { id: "g", savedAt: now - 1 }])]]);
  store.list(); store.list();
  store.saveHistory({ inputText: "[C]新", historyText: "[C]新" });
  assert.equal(notices.length, 1);
  assert.equal(notices[0].source, HISTORY_KEY);
}

// 閲覧：本文を含む退避データは候補として見え、読めない原文は原文だけ見える。閲覧は何も書き換えない。
const oldBody = { savedAt: now - 30 * DAY, title: "古い曲", inputText: "[C]古い本文", correctionText: "", settings: { a: 1 } };
const crashBodyOnly = JSON.stringify({ inputText: "[G]本文だけ" });
{
  const { storage, store } = setup([
    [QUARANTINE_PREFIX + "h", JSON.stringify({ source: HISTORY_KEY, savedAt: now - DAY, raw: JSON.stringify([null, oldBody]) })],
    [QUARANTINE_PREFIX + "c", JSON.stringify({ source: CRASH_KEY, savedAt: now - DAY, raw: crashBodyOnly })],
    [QUARANTINE_PREFIX + "x", JSON.stringify({ source: HISTORY_KEY, savedAt: now - DAY, raw: '[{"savedAt":' })],
    [QUARANTINE_PREFIX + "broken", "{"]
  ]);
  const before = snapshotOf(storage);
  const items = store.listQuarantine();
  assert.deepEqual(snapshotOf(storage), before, "viewing writes nothing");
  const byKey = Object.fromEntries(items.map((item) => [item.key.slice(QUARANTINE_PREFIX.length), item]));
  assert.equal(byKey.h.candidates.length, 1);
  assert.equal(byKey.h.candidates[0].originalSavedAt, oldBody.savedAt);
  assert.equal(byKey.c.candidates[0].inputText, "[G]本文だけ");
  assert.deepEqual(byKey.x.candidates, []);
  assert.equal(byKey.x.raw, '[{"savedAt":', "unreadable data is still shown as raw text");
  assert.equal(byKey.broken.raw, "{");
}

// 復元：新しい履歴として今の日時で追加する（7日整理で消えない）。作業中の本文・退避データは変えない。
{
  const { storage, store } = setup([
    [QUARANTINE_PREFIX + "h", JSON.stringify({ source: HISTORY_KEY, savedAt: now - DAY, raw: JSON.stringify([oldBody]) })],
    [CRASH_KEY, JSON.stringify({ savedAt: now, inputText: "[C]復旧", correctionText: "", signature: "s", settings: {} })]
  ]);
  const crashBefore = storage.getItem(CRASH_KEY);
  const quarantineBefore = storage.getItem(QUARANTINE_PREFIX + "h");
  assert.equal(store.restoreFromQuarantine(QUARANTINE_PREFIX + "h").saved, true);
  const [restored] = store.list();
  assert.equal(restored.savedAt, now);
  assert.equal(restored.inputText, "[C]古い本文");
  assert.match(restored.title, /^（復旧）古い曲/);
  WORK_KEYS.forEach((key) => assert.equal(storage.getItem(key), "作業中"));
  assert.equal(storage.getItem(CRASH_KEY), crashBefore);
  assert.equal(storage.getItem(QUARANTINE_PREFIX + "h"), quarantineBefore, "set-aside copy is kept");
  // 2回戻しても1件のまま。
  store.restoreFromQuarantine(QUARANTINE_PREFIX + "h");
  assert.equal(store.list().length, 1);
}

// 復元先の履歴と同じ出力が既にあっても、正常な履歴の中身を退避データで書き換えない。
{
  const good = { id: "good", savedAt: now - DAY, title: "正常", inputText: "[C]正しい入力", historyText: "[C]同じ出力",
    correctionText: "4", settings: { ok: true }, signature: historyApi.outputSignature("[C]同じ出力") };
  const damaged = { inputText: "[C]壊れた入力", historyText: "[C]同じ出力" };
  const { store } = setup([
    [HISTORY_KEY, JSON.stringify([good])],
    [QUARANTINE_PREFIX + "d", JSON.stringify({ source: HISTORY_KEY, savedAt: now, raw: JSON.stringify([damaged]) })]
  ]);
  const result = store.restoreFromQuarantine(QUARANTINE_PREFIX + "d");
  assert.equal(result.saved, false);
  const [kept] = store.list();
  assert.equal(kept.inputText, "[C]正しい入力");
  assert.equal(kept.correctionText, "4");
}

// 容量不足で戻せないときは、履歴も退避データも元のまま。
{
  const good = { id: "good", savedAt: now - DAY, title: "正常", inputText: "[C]a", historyText: "[C]a" };
  const { storage, store } = setup([
    [HISTORY_KEY, JSON.stringify([good])],
    [QUARANTINE_PREFIX + "h", JSON.stringify({ source: HISTORY_KEY, savedAt: now, raw: JSON.stringify([oldBody]) })]
  ]);
  const before = snapshotOf(storage);
  storage.full = () => true;
  assert.throws(() => store.restoreFromQuarantine(QUARANTINE_PREFIX + "h"));
  assert.deepEqual(snapshotOf(storage), before);
}

// 日時の壊れた曲別の版：一覧で見え、戻すと新しい版になる。元の版は残す。正常な版は削除できない。
{
  const key = "chordWikiBarFormatter.editorHistory.v1.no-date";
  const raw = JSON.stringify({ id: "no-date", historyText: "{title:曲}\n[C]版", editorSong: "song" });
  const okKey = "chordWikiBarFormatter.editorHistory.v1.ok";
  const { storage, store } = setup([[key, raw], [okKey, JSON.stringify({ id: "ok", savedAt: now - 1, historyText: "x", editorSong: "other" })]]);
  const [item] = store.listQuarantine();
  assert.equal(item.kind, "editorUndated");
  assert.equal(store.restoreFromQuarantine(key).saved, true);
  assert.equal(store.list().filter((entry) => entry.editorSong === "song").length, 1);
  assert.equal(storage.getItem(key), raw);
  assert.throws(() => store.deleteQuarantine(okKey));
  assert.throws(() => store.deleteQuarantine(HISTORY_KEY));
  store.deleteQuarantine(key);
  assert.equal(storage.getItem(key), null);
}

// 確定譜面だけが残る退避データ：一覧の本文として見え、別々の履歴として戻せる（同じsignatureにまとめない）。
{
  const committedA = { savedAt: now - DAY, committedOutputText: "{title:A}\n[C]確定A" };
  const committedB = { savedAt: now - DAY, committedOutputText: "{title:B}\n[G]確定B" };
  const { store } = setup([
    [QUARANTINE_PREFIX + "a", JSON.stringify({ source: HISTORY_KEY, savedAt: now, raw: JSON.stringify([committedA]) })],
    [QUARANTINE_PREFIX + "b", JSON.stringify({ source: HISTORY_KEY, savedAt: now, raw: JSON.stringify([committedB]) })]
  ]);
  const items = store.listQuarantine();
  assert.ok(items.every((item) => item.size > 0), "each item reports how much it stores");
  assert.equal(store.restoreFromQuarantine(QUARANTINE_PREFIX + "a").saved, true);
  assert.equal(store.restoreFromQuarantine(QUARANTINE_PREFIX + "b").saved, true);
  const restored = store.list();
  assert.equal(restored.length, 2);
  assert.deepEqual(restored.map((entry) => entry.historyText).sort(), [committedA.committedOutputText, committedB.committedOutputText].sort());
  assert.ok(restored.every((entry) => entry.title.startsWith("（復旧）")));
}

console.log("PASS: set-aside data can be viewed and returned as a new history item without touching current work");
