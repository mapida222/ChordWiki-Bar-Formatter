(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CBFHistoryStore = api;
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const HISTORY_KEY = "chordWikiBarFormatter.history.v1";
  const EDITOR_PREFIX = "chordWikiBarFormatter.editorHistory.v1.";
  const CRASH_KEY = "chordWikiBarFormatter.crashRecovery.v1";
  const RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
  // Damaged data is moved here before anything overwrites it (HISTORY-001).
  const QUARANTINE_PREFIX = "chordWikiBarFormatter.quarantine.v1.";

  const isRecord = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);

  // Returns the entry with a numeric savedAt, or null when it cannot be listed or dated.
  function validEntry(value) {
    if (!isRecord(value) || !["number", "string"].includes(typeof value.savedAt)) return null;
    const savedAt = Number(value.savedAt);
    // 8.64e15 is the largest time a Date can hold; formatting a larger one throws.
    if (!(savedAt > 0 && savedAt <= 8.64e15)) return null;
    return savedAt === value.savedAt ? value : { ...value, savedAt };
  }

  // Every format the app has written has a date, a non-blank body, the correction text, a signature and
  // settings. Anything less is damaged and must not replace the current work.
  function isRestorableCrash(value) {
    const optional = (field, test) => value[field] === undefined || test(value[field]);
    const isText = (item) => typeof item === "string";
    return Boolean(validEntry(value))
      && isText(value.inputText) && value.inputText.trim() !== ""
      && isText(value.correctionText) && isText(value.signature) && isRecord(value.settings)
      && optional("committedOutputText", isText)
      && optional("rowAdoptionModes", Array.isArray)
      && optional("sourceLineIds", Array.isArray)
      && optional("outputOverrides", isRecord);
  }

  // Older formats lack some fields. Keep the current value rather than restoring "nothing" over it.
  // Line-based data only applies when the body is the same text.
  function fillFromCurrent(crash, current) {
    const restored = { ...crash };
    const keep = (field) => { if (restored[field] === undefined) restored[field] = current[field]; };
    keep("committedOutputText");
    if (crash.inputText === current.inputText) {
      ["rowAdoptionModes", "sourceLineIds", "outputOverrides"].forEach(keep);
    }
    if (!Object.keys(restored.settings || {}).length) restored.settings = current.settings;
    return restored;
  }

  function parseStored(raw) {
    try { return { value: JSON.parse(raw) }; }
    catch (_error) { return null; }
  }

  function stableValue(value) {
    if (Array.isArray(value)) return value.map(stableValue);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stableValue(value[key])]));
    }
    return value;
  }

  // Current history entries contain the displayed result. The existing
  // product behavior treats an identical displayed result as one history
  // item, even when its input or settings changed. Keep that signature
  // stable for compatibility with already-saved history.
  function outputSignature(historyText) {
    return JSON.stringify({ historyText: String(historyText) });
  }

  // Older or test-only entries may not contain a displayed result. They
  // cannot be compared by output, so use the complete work-state fallback.
  function workStateSignature(snapshot) {
    return JSON.stringify(stableValue({
      inputText: String(snapshot.inputText || ""),
      correctionText: String(snapshot.correctionText || ""),
      rowAdoptionModes: Array.isArray(snapshot.rowAdoptionModes) ? snapshot.rowAdoptionModes : [],
      sourceLineIds: Array.isArray(snapshot.sourceLineIds) ? snapshot.sourceLineIds : [],
      outputOverrides: snapshot.outputOverrides || {},
      settings: snapshot.settings || {}
    }));
  }

  function signature(snapshot) {
    if (snapshot.historyText != null) return outputSignature(snapshot.historyText);
    return workStateSignature(snapshot);
  }

  function titleValueFromText(text) {
    const match = String(text || "").match(/^\s*\{title\s*:\s*(.*?)\s*\}\s*$/im);
    return match?.[1]?.trim() || "";
  }

  function titleFromText(text, savedAt) {
    const title = titleValueFromText(text);
    if (title) return title;
    return new Intl.DateTimeFormat("ja-JP", {
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit"
    }).format(new Date(savedAt));
  }

  function shouldRestoreCrash(crash, currentSnapshot, currentUpdatedAt = 0) {
    if (!crash) return false;
    if (crash.signature === signature(currentSnapshot)) return true;
    return !Number(currentUpdatedAt) || Number(crash.savedAt) >= Number(currentUpdatedAt);
  }

  // Body fields a person can recognise and reuse. Anything else in damaged data is left in the raw copy.
  const BODY_FIELDS = ["inputText", "historyText", "committedOutputText"];
  const nonBlank = (value) => typeof value === "string" && value.trim() !== "";

  // #118: what can still be offered from one quarantined record. Nothing is written here.
  function recoverCandidates(source, raw) {
    const parsed = parseStored(raw);
    if (!parsed) return [];
    const values = Array.isArray(parsed.value) && source === HISTORY_KEY ? parsed.value : [parsed.value];
    const candidates = [];
    for (const value of values) {
      if (nonBlank(value)) { candidates.push({ inputText: value }); continue; }
      if (!isRecord(value) || !BODY_FIELDS.some((field) => nonBlank(value[field]))) continue;
      const candidate = {};
      for (const field of [...BODY_FIELDS, "correctionText", "title"]) {
        if (typeof value[field] === "string") candidate[field] = value[field];
      }
      if (isRecord(value.settings)) candidate.settings = value.settings;
      const dated = validEntry(value);
      if (dated) candidate.originalSavedAt = dated.savedAt;
      candidates.push(candidate);
    }
    return candidates;
  }

  function createStore(storage, now = () => Date.now(), options = {}) {
    function quarantineItems() {
      return keysStartingWith(QUARANTINE_PREFIX).map((key) => ({ key, item: parseStored(storage.getItem(key))?.value }));
    }

    // Throws when the copy cannot be stored, so the caller leaves the original untouched.
    function quarantine(source, raw) {
      if (quarantineItems().some(({ item }) => item?.source === source && item.raw === raw)) return;
      const id = `${now()}-${Math.random().toString(36).slice(2, 9)}`;
      storage.setItem(QUARANTINE_PREFIX + id, JSON.stringify({ source, savedAt: now(), raw }));
      // #118: tell the page once, at the moment data is set aside. No extra storage key.
      try { options.onQuarantine?.({ key: QUARANTINE_PREFIX + id, source }); } catch (_error) { /* notice only */ }
    }

    function readHistory() {
      let raw = null;
      try { raw = storage.getItem(HISTORY_KEY); } catch (_error) { raw = null; }
      if (!raw) return { entries: [], damaged: null };
      const parsed = parseStored(raw);
      if (!parsed || !Array.isArray(parsed.value)) return { entries: [], damaged: raw };
      const entries = [];
      const invalid = [];
      for (const value of parsed.value) {
        const entry = validEntry(value);
        if (entry) entries.push(entry);
        else invalid.push(value);
      }
      return { entries, damaged: invalid.length ? JSON.stringify(invalid) : null };
    }

    // When storage is full, the oldest entries are dropped one at a time until the rest fit.
    // #120: the page is told how many were dropped, at that moment. The dropping itself is unchanged.
    let lastTrimmed = 0;
    function writeHistory(entries) {
      lastTrimmed = 0;
      const { damaged } = readHistory();
      if (damaged !== null) quarantine(HISTORY_KEY, damaged);
      let remaining = [...entries];
      while (true) {
        try {
          storage.setItem(HISTORY_KEY, JSON.stringify(remaining));
          lastTrimmed = entries.length - remaining.length;
          if (lastTrimmed > 0) {
            try { options.onTrim?.({ dropped: lastTrimmed, kept: remaining.length }); } catch (_error) { /* notice only */ }
          }
          return remaining;
        } catch (error) {
          if (remaining.length <= 1) throw error;
          remaining = remaining.slice(0, -1);
        }
      }
    }

    function prune() {
      const cutoff = now() - RETENTION_MS;
      const { entries: current, damaged } = readHistory();
      let kept = current.filter((entry) => entry.savedAt >= cutoff).sort((a, b) => b.savedAt - a.savedAt);
      if (kept.length !== current.length || damaged !== null) {
        // Listing must keep working when storage is full; saving reports the failure.
        // #120: list what was actually stored, so items dropped for space are not shown as still saved.
        try { kept = writeHistory(kept); } catch (_error) { /* The stored data is left as it was. */ }
      }
      return kept;
    }

    function keysStartingWith(prefix) {
      const keys = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key?.startsWith(prefix)) keys.push(key);
      }
      return keys;
    }

    const editorKeys = () => keysStartingWith(EDITOR_PREFIX);

    function list() {
      const entries = prune();
      for (const key of editorKeys()) {
        // A damaged version is skipped so it cannot hide every other saved version or block deletion.
        const entry = validEntry(parseStored(storage.getItem(key))?.value);
        if (entry) entries.push(entry);
      }
      return entries.sort((a, b) => b.savedAt - a.savedAt);
    }

    function saveEditorHistory(value, song) {
      if (!value.trim()) return;
      const savedAt = now();
      const entries = list();
      const latest = entries.find(entry => entry.editorSong === song);
      if (latest?.historyText === value) return;
      const id = crypto.randomUUID();
      const entry = { id, savedAt, editorOnly: true, editorSong: song,
        title: titleFromText(value, savedAt), historyText: value };
      // Independent keys prevent simultaneous tabs from replacing each other's versions.
      storage.setItem(EDITOR_PREFIX + id, JSON.stringify(entry));
    }

    function saveHistory(snapshot) {
      const entries = prune();
      const entrySignature = signature(snapshot);
      const duplicateIndex = entries.findIndex((entry) => entry.signature === entrySignature);
      if (duplicateIndex >= 0) {
        const current = entries[duplicateIndex];
        const savedAt = now();
        const canEnrich = !current.inputText
          && Boolean(snapshot.inputText)
          && current.initialOutputText == null
          && snapshot.initialOutputText != null;
        const refreshed = {
          ...current,
          savedAt,
          ...(snapshot.inputText != null ? { inputText: String(snapshot.inputText) } : {}),
          ...(snapshot.testInputText != null ? { testInputText: String(snapshot.testInputText) } : {}),
          ...(snapshot.initialOutputText != null ? { initialOutputText: String(snapshot.initialOutputText) } : {}),
          ...(snapshot.idealOutputText != null ? { idealOutputText: String(snapshot.idealOutputText) } : {}),
          ...(snapshot.committedOutputText != null ? { committedOutputText: String(snapshot.committedOutputText) } : {}),
          ...(snapshot.correctionText != null ? { correctionText: String(snapshot.correctionText) } : {}),
          ...(Array.isArray(snapshot.rowAdoptionModes) ? { rowAdoptionModes: snapshot.rowAdoptionModes } : {}),
          ...(Array.isArray(snapshot.sourceLineIds) ? { sourceLineIds: snapshot.sourceLineIds } : {}),
          ...(snapshot.outputOverrides && typeof snapshot.outputOverrides === "object" ? { outputOverrides: snapshot.outputOverrides } : {}),
          ...(snapshot.settings && typeof snapshot.settings === "object" ? { settings: snapshot.settings } : {}),
          ...(canEnrich ? {
            title: String(snapshot.title || "").trim() || current.title,
            idealOutputText: snapshot.idealOutputText == null ? current.historyText : String(snapshot.idealOutputText)
          } : {})
        };
        const nextEntries = [refreshed, ...entries.filter((_entry, index) => index !== duplicateIndex)];
        return {
          saved: true,
          refreshed: true,
          enriched: canEnrich,
          entry: refreshed,
          entries: writeHistory(nextEntries),
          trimmed: lastTrimmed
        };
      }
      const savedAt = now();
      const entry = {
        id: `${savedAt}-${Math.random().toString(36).slice(2, 9)}`,
        savedAt,
        title: String(snapshot.title || "").trim() || titleFromText(snapshot.historyText ?? snapshot.inputText, savedAt),
        inputText: String(snapshot.inputText || ""),
        historyText: snapshot.historyText == null ? undefined : String(snapshot.historyText),
        testInputText: snapshot.testInputText == null ? undefined : String(snapshot.testInputText),
        initialOutputText: snapshot.initialOutputText == null ? undefined : String(snapshot.initialOutputText),
        idealOutputText: snapshot.idealOutputText == null ? undefined : String(snapshot.idealOutputText),
        committedOutputText: snapshot.committedOutputText == null ? undefined : String(snapshot.committedOutputText),
        correctionText: String(snapshot.correctionText || ""),
        rowAdoptionModes: Array.isArray(snapshot.rowAdoptionModes) ? snapshot.rowAdoptionModes : [],
        sourceLineIds: Array.isArray(snapshot.sourceLineIds) ? snapshot.sourceLineIds : [],
        outputOverrides: snapshot.outputOverrides || {},
        settings: snapshot.settings || {},
        signature: entrySignature
      };
      const written = writeHistory([entry, ...entries]);
      return { saved: true, entry, entries: written, trimmed: lastTrimmed };
    }

    // Returns the stored recovery data, or null. Damaged data is moved aside, never restored:
    // restoring it would replace the current work with empty fields.
    function getCrash() {
      let raw = null;
      try { raw = storage.getItem(CRASH_KEY); } catch (_error) { return null; }
      if (!raw) return null;
      const parsed = parseStored(raw);
      if (parsed && parsed.value === null) return null;
      if (parsed && isRestorableCrash(parsed.value)) return parsed.value;
      try {
        quarantine(CRASH_KEY, raw);
        storage.removeItem(CRASH_KEY);
      } catch (_error) { /* Kept in place; saveCrash refuses to overwrite it. */ }
      return null;
    }

    function saveCrash(snapshot) {
      // Moves damaged data aside first, and throws if it cannot, instead of overwriting it.
      if (!getCrash()) {
        const raw = storage.getItem(CRASH_KEY);
        if (raw && raw !== "null") quarantine(CRASH_KEY, raw);
      }
      const savedAt = now();
      const entry = {
        savedAt,
        title: titleFromText(snapshot.inputText, savedAt),
        inputText: String(snapshot.inputText || ""),
        committedOutputText: String(snapshot.committedOutputText || ""),
        correctionText: String(snapshot.correctionText || ""),
        rowAdoptionModes: Array.isArray(snapshot.rowAdoptionModes) ? snapshot.rowAdoptionModes : [],
        sourceLineIds: Array.isArray(snapshot.sourceLineIds) ? snapshot.sourceLineIds : [],
        outputOverrides: snapshot.outputOverrides || {},
        settings: snapshot.settings || {},
        signature: signature(snapshot)
      };
      storage.setItem(CRASH_KEY, JSON.stringify(entry));
      return entry;
    }

    function clearCrash() {
      storage.removeItem(CRASH_KEY);
    }

    function clearHistory() {
      for (const key of editorKeys()) storage.removeItem(key);
      storage.removeItem(HISTORY_KEY);
      for (const { key, item } of quarantineItems()) {
        if (item?.source === HISTORY_KEY) storage.removeItem(key);
      }
      return [];
    }

    // Characters the key and its stored value take up. localStorage keeps them as UTF-16 (2 bytes each).
    const storedLength = (key) => key.length + String(storage.getItem(key) ?? "").length;

    // #118: read-only view of set-aside data, plus editor versions whose date is broken
    // (those stay where they are; they are only listed).
    function listQuarantine() {
      const items = quarantineItems().map(({ key, item }) => {
        const record = isRecord(item) && typeof item.raw === "string" ? item : null;
        return {
          key, kind: "quarantine", source: record?.source ?? null,
          setAsideAt: Number(record?.savedAt) || null, raw: record ? record.raw : storage.getItem(key),
          candidates: record ? recoverCandidates(record.source, record.raw) : [], size: storedLength(key)
        };
      });
      for (const key of editorKeys()) {
        const raw = storage.getItem(key);
        const value = parseStored(raw)?.value;
        if (validEntry(value)) continue;
        const candidate = isRecord(value) && nonBlank(value.historyText)
          ? [{ historyText: value.historyText, editorSong: typeof value.editorSong === "string" ? value.editorSong : "" }] : [];
        items.push({ key, kind: "editorUndated", source: key, setAsideAt: null, raw, candidates: candidate, size: storedLength(key) });
      }
      return items;
    }

    // #118: put a recovered body back as a NEW history item dated now. The current work,
    // the recovery data and the set-aside copy are not touched, so nothing is lost if the choice is wrong.
    function restoreFromQuarantine(key, index = 0) {
      const item = listQuarantine().find((entry) => entry.key === key);
      const candidate = item?.candidates[index];
      if (!candidate) throw new Error("戻せる本文がありません。");
      if (item.kind === "editorUndated") {
        const before = list().length;
        saveEditorHistory(candidate.historyText, candidate.editorSong);
        return { saved: list().length > before };
      }
      const body = candidate.inputText ?? candidate.historyText ?? candidate.committedOutputText;
      // Without the converted text, data holding only the committed score would show an empty preview and
      // share one signature with every other such item, so the committed text stands in for it.
      const historyText = candidate.historyText ?? (candidate.inputText == null ? candidate.committedOutputText : undefined);
      const snapshot = {
        title: `（復旧）${candidate.title || titleValueFromText(body) || "無題"}`,
        inputText: candidate.inputText ?? "",
        historyText,
        committedOutputText: candidate.committedOutputText,
        correctionText: candidate.correctionText,
        settings: candidate.settings
      };
      // saveHistory merges into an item with the same signature. Damaged data must never rewrite a
      // healthy item, so an existing match is reported instead of updated.
      if (prune().some((entry) => entry.signature === signature(snapshot))) return { saved: false, duplicate: true };
      return saveHistory(snapshot);
    }

    // #118: only on the person's explicit request, one key at a time. Nothing is deleted automatically.
    function deleteQuarantine(key) {
      if (!key.startsWith(QUARANTINE_PREFIX) && !key.startsWith(EDITOR_PREFIX)) throw new Error("対象外のキーです。");
      if (key.startsWith(EDITOR_PREFIX) && validEntry(parseStored(storage.getItem(key))?.value)) {
        throw new Error("正常な版は削除しません。");
      }
      storage.removeItem(key);
    }

    return { list, prune, saveHistory, saveEditorHistory, saveCrash, getCrash, clearCrash, clearHistory, signature,
      listQuarantine, restoreFromQuarantine, deleteQuarantine };
  }

  return { createStore, recoverCandidates, outputSignature, workStateSignature, signature, titleValueFromText, titleFromText, shouldRestoreCrash, fillFromCurrent, HISTORY_KEY, CRASH_KEY, QUARANTINE_PREFIX, RETENTION_MS };
}));
