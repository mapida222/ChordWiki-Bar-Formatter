"use strict";
const historyApi = require("../js/core/history.js");

class MemoryStorage {
  constructor() { this.values = new Map(); }
  get length() { return this.values.size; }
  key(i) { return Array.from(this.values.keys())[i]; }
  getItem(key) { return this.values.has(key) ? this.values.get(key) : null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

let currentTime = Date.UTC(2026, 6, 14, 12, 0, 0);

// HISTORY-001: one damaged editor version must not hide the others, block new versions or block delete-all.
{
  const assert = require("node:assert/strict");
  const memory = new MemoryStorage();
  const history = historyApi.createStore(memory, () => Date.UTC(2026, 6, 14, 12, 0, 0));
  history.saveEditorHistory("intact", "song");
  memory.setItem("chordWikiBarFormatter.editorHistory.v1.damaged", "{\"historyText\":");
  memory.setItem("chordWikiBarFormatter.editorHistory.v1.not-object", "[1,2]");
  assert.deepEqual(history.list().map((entry) => entry.historyText), ["intact"]);
  history.saveEditorHistory("next", "song");
  assert.equal(history.list().length, 2);
  history.clearHistory();
  assert.equal(memory.length, 0, "delete-all also removes damaged editor versions");
}

const storage = new MemoryStorage();
const store = historyApi.createStore(storage, () => currentTime);
const snapshot = {
  inputText: "{title:履歴テスト}\n[C]歌詞",
  correctionText: "4",
  rowAdoptionModes: ["source"],
  sourceLineIds: ["source-title", "source-music"],
  outputOverrides: { "source-music": { text: "[C]手動", baseText: "[C]歌詞", suppressed: false } },
  settings: { converter: { hyphenUnit: "4" } }
};

{
  const assert = require("node:assert/strict");
  const memory = new MemoryStorage();
  const history = historyApi.createStore(memory, () => currentTime);
  for (let version = 0; version < 101; version++) {
    currentTime++;
    history.saveEditorHistory("score-" + version, "song");
  }
  history.saveEditorHistory("score-100", "song");
  assert.equal(history.list().length, 101);
  history.saveEditorHistory("second song", "other");
  currentTime += historyApi.RETENTION_MS + 1;
  assert.equal(history.list().length, 102);
  const before = history.list();
  memory.setItem = () => { throw new Error("quota"); };
  assert.throws(() => history.saveEditorHistory("score-new", "song"), /quota/);
  assert.deepEqual(history.list(), before);
  history.clearHistory();
  assert.equal(history.list().length, 0);
}

const first = store.saveHistory(snapshot);
if (!first.saved || first.entry.title !== "履歴テスト" || store.list().length !== 1) throw new Error("history save/title failed");
if (first.entry.sourceLineIds[1] !== "source-music" || first.entry.outputOverrides["source-music"]?.text !== "[C]手動") {
  throw new Error("manual output override state was not saved");
}
currentTime += 60 * 1000;
const refreshedFirst = store.saveHistory(snapshot);
if (
  !refreshedFirst.saved
  || !refreshedFirst.refreshed
  || refreshedFirst.entry.id !== first.entry.id
  || refreshedFirst.entry.savedAt !== currentTime
  || store.list().length !== 1
) throw new Error("duplicate history was not refreshed");

const convertedSnapshot = {
  ...snapshot,
  historyText: "{title:変換後履歴}\n[|][C][----]歌詞[|]",
  committedOutputText: "{title:確定譜面}\n|[C]歌詞|"
};
const converted = store.saveHistory(convertedSnapshot);
if (
  !converted.saved
  || converted.entry.historyText !== convertedSnapshot.historyText
  || converted.entry.committedOutputText !== convertedSnapshot.committedOutputText
  || converted.entry.title !== "変換後履歴"
) {
  throw new Error("converted history text was not preserved");
}
currentTime += 60 * 1000;
const refreshedConverted = store.saveHistory({
  ...convertedSnapshot,
  inputText: "別の変換前",
  correctionText: "8",
  committedOutputText: "|[C]更新した確定譜面|",
  settings: { converter: { hyphenUnit: 8 }, theme: "dark" }
});
if (historyApi.signature(convertedSnapshot) !== historyApi.signature({
  ...convertedSnapshot,
  inputText: "入力が異なる",
  correctionText: "別の補正",
  settings: { converter: { hyphenUnit: 16 } }
})) throw new Error("same displayed output must define the same history");
if (
  !refreshedConverted.saved
  || !refreshedConverted.refreshed
  || refreshedConverted.entry.inputText !== "別の変換前"
  || refreshedConverted.entry.correctionText !== "8"
  || refreshedConverted.entry.committedOutputText !== "|[C]更新した確定譜面|"
  || refreshedConverted.entry.settings.theme !== "dark"
  || store.list().length !== 2
) {
  throw new Error("same converted history text was not moved to the top");
}

const differentOutput = store.saveHistory({ ...convertedSnapshot, historyText: "{title:別出力}\n[|][D]別結果[|]" });
if (!differentOutput.saved || store.list().length !== 3) throw new Error("different displayed output must remain separate");

const legacyStorage = new MemoryStorage();
const legacyStore = historyApi.createStore(legacyStorage, () => currentTime);
const legacy = legacyStore.saveHistory({ historyText: "[|][C]旧履歴[|]" });
const enriched = legacyStore.saveHistory({
  historyText: "[|][C]旧履歴[|]",
  inputText: "[C]入力",
  initialOutputText: "[|][C][----]入力[|]",
  idealOutputText: "[|][C]旧履歴[|]",
  correctionText: "4",
  settings: { converter: { hyphenUnit: 4 } }
});
if (
  !legacy.saved
  || !enriched.saved
  || !enriched.enriched
  || legacyStore.list().length !== 1
  || enriched.entry.inputText !== "[C]入力"
  || enriched.entry.initialOutputText !== "[|][C][----]入力[|]"
) throw new Error("legacy history enrichment failed");

const workStateOnly = { inputText: "[C]同じ入力", correctionText: "4", settings: { converter: { hyphenUnit: 4 } } };
if (historyApi.signature(workStateOnly) !== historyApi.signature({ ...workStateOnly, historyText: "[|][C]同じ結果[|]" })) {
  // Once a rendered result exists, it intentionally becomes the identity.
} else {
  throw new Error("work-state fallback must remain distinct from output identity");
}

currentTime += 60 * 1000;
const testDataSnapshot = {
  ...snapshot,
  title: "song-001",
  historyText: "[|][C]理想[|]",
  testInputText: "[C]理想",
  initialOutputText: "[|][C][----]初期[|]",
  idealOutputText: "[|][C]理想[|]"
};
const testDataHistory = store.saveHistory(testDataSnapshot);
if (
  !testDataHistory.saved
  || testDataHistory.entry.title !== "song-001"
  || testDataHistory.entry.testInputText !== testDataSnapshot.testInputText
  || testDataHistory.entry.initialOutputText !== testDataSnapshot.initialOutputText
  || testDataHistory.entry.idealOutputText !== testDataSnapshot.idealOutputText
) throw new Error("test data fields were not preserved in history");

currentTime += 60 * 1000;
const changed = { ...snapshot, inputText: "タイトルなし" };
const second = store.saveHistory(changed);
if (!second.saved || store.list().length !== 5 || second.entry.title === "タイトルなし") throw new Error("changed history/fallback title failed");

currentTime += 60 * 1000;
const movedFirst = store.saveHistory(snapshot);
if (
  !movedFirst.refreshed
  || store.list()[0].id !== first.entry.id
  || store.list()[0].savedAt !== currentTime
  || store.list().length !== 5
) throw new Error("same history was not moved to the top");

store.saveCrash(changed);
const crash = store.getCrash();
if (crash?.inputText !== "タイトルなし") throw new Error("crash save failed");
if (crash?.rowAdoptionModes?.[0] !== "source") throw new Error("crash row adoption mode save failed");
if (crash?.sourceLineIds?.[1] !== "source-music" || crash?.outputOverrides?.["source-music"]?.text !== "[C]手動") throw new Error("crash output override layer save failed");
if (!historyApi.shouldRestoreCrash(crash, changed, currentTime - 1)) throw new Error("current crash should restore");
if (historyApi.shouldRestoreCrash(crash, snapshot, currentTime + 1)) throw new Error("stale crash should not overwrite newer work");
store.clearCrash();
if (store.getCrash() !== null) throw new Error("crash clear failed");

store.clearHistory();
if (store.list().length !== 0 || storage.getItem(historyApi.HISTORY_KEY) !== null) throw new Error("history clear failed");
store.saveHistory(changed);

currentTime += historyApi.RETENTION_MS + 1;
if (store.list().length !== 0) throw new Error("retention pruning failed");
console.log("PASS: history deduplication, titles, crash recovery and 7-day pruning");
