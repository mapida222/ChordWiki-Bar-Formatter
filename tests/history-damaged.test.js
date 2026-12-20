"use strict";

// HISTORY-001: 壊れた履歴があっても正常な履歴を使え、壊れたデータは退避して残す（合成データ）。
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

// #120（HISTORY-001）：容量不足で古い使用履歴を削ったときは、削った件数を知らせる。削る動作は今のまま。
// 上限10万文字の模擬ストレージ。退避データが増えるほど残る件数が減る（#118 コメント 7676695051 と同じ条件）。
{
  const LIMIT = 100000;
  const WORK = [["chordWikiBarFormatter.inputText.v1", "作業中の本文"], ["chordWikiBarFormatter.committedOutput.v1", "確定譜面"]];
  const body = "あ".repeat(10000); // 1件 約2万文字（本文＋同一判定用の署名）
  const old = Array.from({ length: 5 }, (_, i) => ({ id: `h${i}`, savedAt: now - (i + 1) * 1000, title: `曲${i}`,
    inputText: `[C]${i}`, historyText: body + i, signature: historyApi.outputSignature(body + i) }));
  const run = (quarantineChars, onTrim) => {
    const storage = new MemoryStorage();
    WORK.forEach(([key, value]) => storage.setItem(key, value));
    storage.setItem(HISTORY_KEY, JSON.stringify(old));
    if (quarantineChars) storage.setItem(QUARANTINE_PREFIX + "q", "x".repeat(quarantineChars));
    const setItem = storage.setItem.bind(storage);
    storage.setItem = (key, value) => {
      const used = [...storage.values].reduce((sum, [k, v]) => sum + (k === key ? 0 : k.length + v.length), 0);
      if (used + key.length + String(value).length > LIMIT) throw new Error("QuotaExceededError");
      setItem(key, value);
    };
    const store = historyApi.createStore(storage, () => now, onTrim ? { onTrim } : {});
    return { storage, store };
  };
  for (const quarantineChars of [0, 30000, 60000]) {
    const notices = [];
    const { storage, store } = run(quarantineChars, (notice) => notices.push(notice));
    const result = store.saveHistory({ inputText: "[C]新しい曲", historyText: "[C]新しい曲" });
    const kept = store.list();
    assert.equal(result.saved, true);
    assert.equal(kept[0].inputText, "[C]新しい曲", "the newest item is always kept");
    assert.equal(result.trimmed, 6 - kept.length, `${quarantineChars}: count of dropped items`);
    assert.equal(result.trimmed, { 0: 1, 30000: 2, 60000: 4 }[quarantineChars], `${quarantineChars}: dropped items`);
    assert.deepEqual(notices, [{ dropped: result.trimmed, kept: kept.length }], "told once, with the count");
    assert.deepEqual(kept.slice(1).map((entry) => entry.id), old.slice(0, kept.length - 1).map((entry) => entry.id),
      "the oldest items are the ones dropped");
    WORK.forEach(([key, value]) => assert.equal(storage.getItem(key), value, "current work is not touched"));
    assert.equal(storage.getItem(QUARANTINE_PREFIX + "q"), quarantineChars ? "x".repeat(quarantineChars) : null);
  }
  // 容量が足りるときは削らず、知らせない。
  {
    const notices = [];
    const storage = new MemoryStorage();
    storage.setItem(HISTORY_KEY, JSON.stringify(old.slice(0, 2)));
    const store = historyApi.createStore(storage, () => now, { onTrim: (notice) => notices.push(notice) });
    const result = store.saveHistory({ inputText: "[G]空きあり", historyText: "[G]空きあり" });
    assert.equal(result.trimmed, 0);
    assert.equal(store.list().length, 3);
    assert.deepEqual(notices, []);
  }
  // 同じ内容の更新（日時の更新）で削ったときも知らせる。
  {
    const notices = [];
    const { store } = run(60000, (notice) => notices.push(notice));
    const result = store.saveHistory({ historyText: old[4].historyText, inputText: old[4].inputText });
    assert.equal(store.list()[0].id, "h4", "the refreshed item moves to the top and stays");
    assert.equal(result.refreshed, true);
    assert.ok(result.trimmed > 0);
    assert.equal(notices.length, 1);
    assert.equal(notices[0].dropped, result.trimmed);
  }
  // 1件も保存できないときは、今までどおり失敗を返し、削った通知は出さない。保存済みの内容も変えない。
  {
    const notices = [];
    const { storage, store } = run(0, (notice) => notices.push(notice));
    const before = storage.getItem(HISTORY_KEY);
    assert.throws(() => store.saveHistory({ inputText: "い".repeat(LIMIT), historyText: "い".repeat(LIMIT) }), /Quota/);
    assert.deepEqual(notices, []);
    assert.equal(storage.getItem(HISTORY_KEY), before);
  }
  // 期限切れ整理（一覧表示時）の書き直しで削ったときも知らせる。
  {
    const notices = [];
    const storage = new MemoryStorage();
    const expired = { id: "expired", savedAt: now - historyApi.RETENTION_MS - 1000, historyText: "古い" };
    storage.setItem(HISTORY_KEY, JSON.stringify([...old.slice(0, 3), expired]));
    const store = historyApi.createStore(storage, () => now, { onTrim: (notice) => notices.push(notice) });
    const setItem = MemoryStorage.prototype.setItem;
    storage.setItem = function (key, value) {
      if (key === HISTORY_KEY && JSON.parse(value).length > 2) throw new Error("QuotaExceededError");
      setItem.call(this, key, value);
    };
    assert.equal(store.list().length, 2);
    assert.deepEqual(notices, [{ dropped: 1, kept: 2 }], "expired items are not counted; only dropped healthy ones");
  }
  // 通知側の失敗で保存を失敗扱いにしない。
  {
    const { store } = run(60000, () => { throw new Error("notice failed"); });
    assert.equal(store.saveHistory({ inputText: "[Am]通知失敗", historyText: "[Am]通知失敗" }).saved, true);
  }
}

console.log("PASS: damaged history is skipped, set aside and never silently lost");
