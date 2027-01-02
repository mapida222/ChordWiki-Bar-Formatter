(function () {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const elements = {
    settingsGrid: $("#settings-grid"), settingsAdvanced: $("#settings-advanced"), settingsAdvancedGrid: $("#settings-advanced-grid"), settingsProfilePicker: $("#settings-profile-picker"), settingsRecommendationValues: $("#settings-recommendation-values"), customProfileNameField: $("#custom-profile-name-field"), customProfileName: $("#custom-profile-name"), settingsPanel: $("#settings-panel"), settingsShell: $("#settings-shell"), settingsBody: $("#settings-body"), settingsToggle: $("#settings-toggle"), settingsExampleToggle: $("#settings-example-toggle"), theme: $("#setting-theme"), fontSelect: $("#setting-editor-font"), fontSizeValue: $("#font-size-value"), scrollSync: $("#scroll-sync"), addedBackground: $("#added-background"), plainEditBars: $("#plain-edit-bars"), finalBarsThrough: $("#final-bars-through"), previewTransposeMain: $("#preview-transpose-main"), previewTransposeMainDown: $("#preview-transpose-main-down"), previewTransposeMainUp: $("#preview-transpose-main-up"), previewSpellingMain: $("#preview-spelling-main"), previewTranspose: $("#preview-transpose"), previewTransposeDown: $("#preview-transpose-down"), previewTransposeUp: $("#preview-transpose-up"), previewSpelling: $("#preview-spelling"), previewDoubleSharp: $("#preview-double-sharp"), previewTheoretical: $("#preview-theoretical"), openScoreWindow: $("#open-score-window"),
    correctionCard: $(".correction-card"), correctionHeading: $(".correction-card .editor-heading"), correctionContext: $(".correction-context-bar"), outputHeading: $(".output-card .editor-heading"), outputSettingsToggle: $("#output-settings-toggle"), outputSettingsMobile: $("#output-settings-mobile"), previewSettingsToggle: $("#preview-settings-toggle"), previewSettingsMobile: $("#preview-settings-mobile"), removalControls: $(".removal-controls"), correction: $("#correction-text"), input: $("#input-text"), output: $("#output-text"), finalOutput: $("#final-output-text"), finalPreview: $("#final-score-preview"), committedOutput: $("#committed-output-text"),
    workspace: $(".workspace"), fontPanel: $(".font-panel"), displaySettingsShell: $("#display-settings-shell"), displaySettingsToggle: $("#display-settings-toggle"), correctionGuide: $(".correction-input-guide"), guideToggleAll: $("#guide-toggle-all"), correctionShell: $("#correction-shell"), inputShell: $("#input-shell"), outputShell: $("#output-shell"), finalOutputShell: $("#final-output-shell"),
    correctionLines: $("#correction-lines"), correctionModes: $("#correction-modes"), correctionGrid: $("#correction-grid"), inputLines: $("#input-lines"), outputLines: $("#output-lines"), finalOutputLines: $("#final-output-lines"), committedOutputLines: $("#committed-output-lines"),
    correctionHighlight: $("#correction-highlight"), inputHighlight: $("#input-highlight"), outputHighlight: $("#output-highlight"), finalOutputHighlight: $("#final-output-highlight"), committedOutputHighlight: $("#committed-output-highlight"),
    correctionCount: $("#correction-count"), correctionPosition: $("#correction-position"), correctionUndo: $("#correction-undo"), correctionRedo: $("#correction-redo"), correctionRefreshLine: $("#correction-refresh-line"), correctionRebuildAll: $("#correction-rebuild-all"), inputCount: $("#input-count"), outputCount: $("#output-count"), finalOutputCount: $("#final-output-count"), committedOutputCount: $("#committed-output-count"), committedOutputShell: $("#committed-output-shell"), committedOutputToggle: $("#committed-output-toggle"), openCommittedPreview: $("#open-committed-preview"), openRealtimeEditor: $("#open-realtime-editor"),
    removalTargets: $("#hyphen-removal-targets"), removalLinked: $("#hyphen-removal-linked"), lyricHyphenMode: $("#lyric-hyphen-mode"), removalSummary: $("#removal-summary"), measureCapacityWarning: $("#measure-capacity-warning"), measureCapacityWarningText: $("#measure-capacity-warning-text"), measureCapacityWarningOpen: $("#measure-capacity-warning-open"), measureCapacityWarningDismiss: $("#measure-capacity-warning-dismiss"),
    statusDetail: $("#status-detail"), toast: $("#toast"), helpDialog: $("#help-dialog"), helpExamplePreview: $("#help-example-preview"), historyDialog: $("#history-dialog"), historyList: $("#history-list"), historyPreviewPanel: $("#history-preview-panel"), historyPreviewTabs: $("#history-preview-tabs"), historyTextPreview: $("#history-text-preview"), historyPreview: $("#history-score-preview"), historyPreviewTitle: $("#history-preview-title"), historyPreviewDate: $("#history-preview-date"), historyRestore: $("#history-restore"), historyCopyReport: $("#history-copy-report"), historyExportBackup: $("#history-export-backup"), historyImportBackup: $("#history-import-backup"), historyBackupFile: $("#history-backup-file"), historyDeleteAll: $("#history-delete-all"), keySettingsDialog: $("#key-settings-dialog"), keySettingsList: $("#key-settings-list"), keySettingsPreview: $("#key-settings-score-preview"), musicXmlHandoffDialog: $("#musicxml-handoff-dialog")
  };
  // 新表示（index.html）は置き場所をHTMLに書いてあるので動かさない
  if (globalThis.CBFLayoutChoice?.enabled !== true) elements.displaySettingsToggle.insertAdjacentElement("afterend", elements.fontPanel);
  const correctionGuideItems = [...document.querySelectorAll(".guide-item")];
  const contextHelpButtons = [...document.querySelectorAll(".context-help-button")];
  let contextHelpHoverTimer;
  let openContextHelpButton = null;
  function closeContextHelp(button = openContextHelpButton) {
    clearTimeout(contextHelpHoverTimer);
    if (!button) return;
    const popover = document.getElementById(button.getAttribute("aria-controls"));
    if (popover) {
      popover.hidden = true;
      if (button.closest(".setting-help")) {
        popover.style.position = "";
        popover.style.top = "";
        popover.style.left = "";
        popover.style.right = "";
        popover.style.width = "";
        popover.style.maxWidth = "";
      }
    }
    button.setAttribute("aria-expanded", "false");
    button.dataset.pinned = "false";
    if (openContextHelpButton === button) openContextHelpButton = null;
  }
  function positionSettingHelpPopover(button, popover) {
    if (!button.closest(".setting-help")) return;
    const buttonRect = button.getBoundingClientRect();
    const margin = 8;
    popover.style.width = "max-content";
    popover.style.maxWidth = `calc(100vw - ${margin * 2}px)`;
    const width = Math.min(popover.scrollWidth, window.innerWidth - (margin * 2));
    popover.style.width = `${width}px`;
    const left = Math.max(margin, Math.min(window.innerWidth - width - margin, buttonRect.right - width));
    popover.style.position = "fixed";
    popover.style.left = `${left}px`;
    popover.style.right = "auto";
    popover.style.top = `${buttonRect.bottom + 5}px`;
    const popoverRect = popover.getBoundingClientRect();
    if (popoverRect.bottom > window.innerHeight - margin && buttonRect.top > popoverRect.height + margin) {
      popover.style.top = `${buttonRect.top - popoverRect.height - 5}px`;
    }
  }
  function showContextHelp(button, pinned = false) {
    if (openContextHelpButton && openContextHelpButton !== button) closeContextHelp(openContextHelpButton);
    const popover = document.getElementById(button.getAttribute("aria-controls"));
    if (!popover) return;
    const keepPinned = pinned || (openContextHelpButton === button && button.dataset.pinned === "true");
    popover.hidden = false;
    positionSettingHelpPopover(button, popover);
    button.setAttribute("aria-expanded", "true");
    button.dataset.pinned = String(keepPinned);
    openContextHelpButton = button;
  }
  function toggleContextHelp(button) {
    clearTimeout(contextHelpHoverTimer);
    if (button.dataset.pinned === "true") closeContextHelp(button);
    else showContextHelp(button, true);
  }
  contextHelpButtons.forEach((button) => {
    const wrapper = button.closest(".context-help");
    wrapper.addEventListener("pointerenter", () => {
      clearTimeout(contextHelpHoverTimer);
      contextHelpHoverTimer = setTimeout(() => {
        if (button.dataset.pinned !== "true") showContextHelp(button);
      }, 650);
    });
    wrapper.addEventListener("pointerleave", () => {
      clearTimeout(contextHelpHoverTimer);
      if (button.dataset.pinned !== "true") closeContextHelp(button);
    });
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleContextHelp(button);
    });
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".context-help")) closeContextHelp();
    if (!elements.displaySettingsShell.classList.contains("display-collapsed")
        && !event.target.closest(".font-panel") && !event.target.closest("#display-settings-toggle")) setDisplaySettingsOpen(false);
  });
  document.addEventListener("pointerdown", (event) => {
    if (!event.target.closest(".context-help")) closeContextHelp();
  }, true);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeContextHelp();
      if (!elements.displaySettingsShell.classList.contains("display-collapsed")) setDisplaySettingsOpen(false);
    }
  });
  function updateGuideToggleAll() {
    if (!elements.guideToggleAll) return;
    const allOpen = correctionGuideItems.length > 0 && correctionGuideItems.every((item) => item.open);
    elements.guideToggleAll.textContent = allOpen ? "すべてを閉じる▲" : "詳細を全て表示▼";
    elements.guideToggleAll.setAttribute("aria-expanded", String(allOpen));
  }
  elements.guideToggleAll?.addEventListener("click", () => {
    const open = !correctionGuideItems.every((item) => item.open);
    correctionGuideItems.forEach((item) => { item.open = open; });
    updateGuideToggleAll();
  });
  correctionGuideItems.forEach((item) => item.addEventListener("toggle", updateGuideToggleAll));
  updateGuideToggleAll();
  const HELP_EXAMPLE_PREVIEW_TEXT = [
    "[|][C]あいうえ[G]お　かき[|][Am][--]く[G][--]け[F][----]こ[|]",
    "[|][E]さしす[Am]せそ　たち[|][F][---]つて[D/F#][-]と[----][|]",
    "なに[|][Gsus4]ぬねの　は[|][G]ひふ[G#dim]へほ[|]"
  ].join("\n");
  function renderHelpMiniScores() {
    if (!window.ChordWikiPreview) return;
    document.querySelectorAll(".help-capability-example").forEach((example) => {
      const preview = example.querySelector(".help-rendered-pair > .help-mini-score:last-child");
      const output = example.querySelector(".help-result-chordpro, .help-chordpro-pair > code:last-child");
      if (preview && output) window.ChordWikiPreview.renderInto(preview, output.textContent);
    });
  }
  if (window.ChordWikiPreview) {
    window.ChordWikiPreview.renderInto(elements.helpExamplePreview, HELP_EXAMPLE_PREVIEW_TEXT);
    renderHelpMiniScores();
  }
  let toastTimer;
  let conversionTimer;
  let pendingCorrectionRefresh = false;
  let pendingCorrectionLineIndices = new Set();
  let pendingSourceLineIndices = new Set();
  let correctionSlotCounts = [];
  let authoredWhiteNoteCounts = [];
  let linkedLineIndex = -1;
  let linkedSlotIndex = -1;
  let linkedCorrectionSelection = false;
  const correctionPreviewTextByRow = new WeakMap();
  let correctionSymbolOffset = -1;
  let correctionCaretMode = "slot";
  let correctionUndoStack = [];
  let correctionRedoStack = [];
  let correctionHistoryValue = "";
  let restoringCorrectionHistory = false;
  let correctionCompositionValue = "";
  let pendingCompositionCommit = "";
  let pendingCompositionCommitAt = 0;
  let restoringPasteScroll = false;
  let pendingWholeSourcePaste = false;
  let scrollSyncEnabled = true;
  let mobileLinkedScrollPaused = false;
  let mobileProgrammaticScroll = false;
  let mobileLastLinkedLine = -1;
  let keyPreviewTargets = [];
  let settingsMode = "compact";
  let settingsExamplesOpen = false;
  let convertedOutput = "";
  let outputManuallyEdited = false;
  let outputHighlightValue = "";
  let outputAddedOffsets = new Set();
  let warningLyricBaseline = null;
  let lastObservedLyrics = null;
  let songChangeWarningEligible = false;
  let manualOutputLines = new Set();
  let sourceLineIds = [];
  let outputOverrides = {};
  // ROW-042 (prototype): the A-10 one-table view of 03 and 04, opened with
  // ?rowEditA10=1. Each row shows whether it follows 自動 or not, and switches
  // between 自動 and 原文 with one press.
  const rowEditA10Enabled = globalThis.CBFLayoutChoice?.enabled === true;
  let rowCheckIndices = new Set();
  let lastGeneratedOutput = "";
  let sourceLineIdSequence = 0;
  let lastAppliedCorrectionLines = [];
  let inferenceFallbackCorrectionLines = [];
  let correctionDisplayStates = [];
  let rowAdoptionModes = [];
  let lastConvertedInputLines = [];
  let removalLinked = true;
  let historyTimer;
  let crashTimer;
  let suppressActivity = false;
  const scoreWindowBridge = CBFScoreWindowState.createBridge(localStorage);
  const scorePreviewChannel = scoreWindowBridge.channel;
  let selectedHistoryEntry = null;
  let historyPreviewMode = "score";
  let keySectionSettings = [];
  const FONT_STORAGE_KEY = "chordWikiBarFormatter.editorFont.v1";
  const FONT_SIZE_STORAGE_KEY = "chordWikiBarFormatter.editorFontSize.v1";
  const SCROLL_SYNC_STORAGE_KEY = "chordWikiBarFormatter.scrollSync.v1";
  const ADDED_BACKGROUND_STORAGE_KEY = "chordWikiBarFormatter.addedBackground.v1";
  const REMOVAL_STORAGE_KEY = "chordWikiBarFormatter.hyphenRemovalTargets.v3";
  const LYRIC_HYPHEN_MODE_STORAGE_KEY = "chordWikiBarFormatter.lyricHyphenMode.v1";
  const LEGACY_HIDE_LYRIC_HYPHENS_STORAGE_KEY = "chordWikiBarFormatter.hideLyricHyphens.v1";
  const INPUT_STORAGE_KEY = "chordWikiBarFormatter.inputText.v1";
  const CORRECTION_STORAGE_KEY = "chordWikiBarFormatter.correctionText.v1";
  const ROW_ADOPTION_MODES_STORAGE_KEY = "chordWikiBarFormatter.rowAdoptionModes.v1";
  const SOURCE_LINE_IDS_STORAGE_KEY = "chordWikiBarFormatter.sourceLineIds.v1";
  const OUTPUT_OVERRIDES_STORAGE_KEY = "chordWikiBarFormatter.outputOverrides.v1";
  const CORRECTION_SYNTAX_VERSION_KEY = "chordWikiBarFormatter.correctionSyntaxVersion";
  // v4: 新表示が旧表示の左列幅を自分の②設定の幅で上書きしていたため、壊れたv3の保存値は読まない
  const LAYOUT_STORAGE_KEY = "chordWikiBarFormatter.editorLayout.v4";
  const DISPLAY_PANEL_STORAGE_KEY = "chordWikiBarFormatter.displayPanelOpen.v4";
  const SETTINGS_EXAMPLES_OPEN_STORAGE_KEY = "chordWikiBarFormatter.settingsExamplesOpen.v1";
  const THEME_STORAGE_KEY = "chordWikiBarFormatter.theme.v1";
  const PLAIN_EDIT_BARS_STORAGE_KEY = "chordWikiBarFormatter.plainEditBars.v1";
  const FINAL_BARS_THROUGH_STORAGE_KEY = "chordWikiBarFormatter.finalBarsThrough.v1";
  const PREVIEW_TRANSPOSE_STORAGE_KEY = "chordWikiBarFormatter.previewTranspose.v2";
  const PREVIEW_SPELLING_STORAGE_KEY = "chordWikiBarFormatter.previewSpelling.v1";
  const PREVIEW_THEORETICAL_STORAGE_KEY = "chordWikiBarFormatter.previewTheoretical.v1";
  const PREVIEW_DOUBLE_SHARP_STORAGE_KEY = "chordWikiBarFormatter.previewDoubleSharp.v1";
  const PREVIEW_KEY_SECTIONS_STORAGE_KEY = "chordWikiBarFormatter.previewKeySections.v1";
  const COMMITTED_OUTPUT_STORAGE_KEY = "chordWikiBarFormatter.committedOutput.v1";
  const COMMITTED_DRAFT_STORAGE_KEY = "chordWikiBarFormatter.committedWindowDraft.v1";
  const MUSICXML_HANDOFF_STORAGE_KEY = "chordWikiBarFormatter.musicxmlHandoff.v1";
  const SCORE_WINDOW_STATE_KEY = scoreWindowBridge.stateKey;
  const REMOVAL_LINKED_STORAGE_KEY = "chordWikiBarFormatter.hyphenRemovalLinked.v1";
  const CURRENT_STATE_UPDATED_AT_KEY = "chordWikiBarFormatter.currentStateUpdatedAt.v1";
  const HISTORY_DELAY_MS = 1 * 60 * 1000;
  const CRASH_DELAY_MS = 5 * 60 * 1000;
  // HISTORY-001 (#118): damaged data is moved aside, never lost. Say so once, at that moment; the count
  // stays visible in the history dialog.
  // HISTORY-001 (#120): when storage is full, the oldest history items are still dropped so the newest can be
  // saved, but never silently. The count is shown at that moment; a success message in the same step keeps it.
  let trimNotice = "";
  const historyStore = CBFHistoryStore.createStore(localStorage, undefined, {
    onQuarantine: () => notify("読めない保存データを見つけたため、消さずに別に残しました。使用履歴の「読めなかった保存データ」で確認できます。", false, 6000),
    onTrim: ({ dropped, kept }) => {
      trimNotice = `ブラウザの保存容量が足りないため、古い使用履歴を${dropped}件削除しました（残り${kept}件）。`;
      notify(trimNotice, true, 8000);
      queueMicrotask(() => { trimNotice = ""; });
    }
  });
  // Success messages after a history write. If that write dropped old items, the notice about it is kept.
  function notifySaved(message, isError = false, duration = 1800) {
    if (trimNotice) notify(`${message}ただし、${trimNotice}`, true, 8000);
    else notify(message, isError, duration);
  }
  // #122: a copy can succeed while saving it to the history fails. Keep that failure in the copy notice.
  const HISTORY_SAVE_FAILED_NOTICE = "使用履歴を保存できませんでした。ブラウザの保存容量を確認してください。";
  let historySaveFailed = false;
  function notifyCopied(message) {
    if (historySaveFailed) notify(`${message}ただし、${HISTORY_SAVE_FAILED_NOTICE}`, true, 8000);
    else notifySaved(message);
  }
  const highlightByEditor = new Map([
    [elements.correction, elements.correctionHighlight],
    [elements.input, elements.inputHighlight],
    [elements.output, elements.outputHighlight],
    [elements.finalOutput, elements.finalOutputHighlight],
    [elements.committedOutput, elements.committedOutputHighlight]
  ]);
  const gutterByEditor = new Map([
    [elements.correction, elements.correctionLines],
    [elements.input, elements.inputLines],
    [elements.output, elements.outputLines],
    [elements.finalOutput, elements.finalOutputLines],
    [elements.committedOutput, elements.committedOutputLines]
  ]);
  elements.output.parentElement.classList.add("diff-visible");
  elements.correction.parentElement.classList.add("linked-position-visible");
  const INITIAL_INPUT = [
    "{title:変換テスト用サンプル}",
    "{subtitle:これは実在する楽曲ではありません}",
    "{c:BPM=100　　4/4拍子　-：8分音符　＝：16分音符　>：8分音符アクセント　≧：16分音符アクセント　○：白玉}",
    "{comment:----------【自動変換後】----------}",
    "{key:C}",
    "[C]ChordPro形式の[G]テキストを貼ると　[Am]自動[G]で小節線[F]と長さ記号を追記します",
    "[E]原曲と異[Am]なる部分は　[F]行修正の[D/F#]数値を変えて",
    "[Gsus4]ハイフン数を[G]合わせます　[G#dim]",
    "",
    "[Am]＝(イコール)表示は*([G#aug]アスタリスク)で、[C/G]＞(アクセント)は[F#m7-5]^(キャレット)で",
    "[F]入力[G]できま[C]す",
    "[F]細かい部分は[G]手動修正が[E7]必[E7/G#]要[Am7]です🙏🏻",
    "[F]編集[G]お疲れ[Csus4]様で[Cadd9]す！（[C]ありが[N.C.]とう！）",
    "",
    "{comment:----------【行修正後】----------}",
    "{key:C}",
    "[C]ChordPro形式の[G]テキストを貼ると　[Am]自動[G]で小節線[F]と長さ記号を追記します",
    "[E]原曲と異[Am]なる部分は　[F]行修正の[D/F#]数値を変えて",
    "[Gsus4]ハイフン数を[G]合わせます　[G#dim]",
    "",
    "[Am]＝(イコール)表示は*([G#aug]アスタリスク)で、[C/G]＞(アクセント)は[F#m7-5]^(キャレット)で",
    "[F]入力[G]できま[C]す",
    "[F]細かい部分は[G]手動修正が[E7]必[E7/G#]要[Am7]です🙏🏻",
    "[F]編集[G]お疲れ[Csus4]様で[Cadd9]す！（[C]ありが[N.C.]とう！）"
  ].join("\n");
  const INITIAL_CORRECTION = ["", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "88448", "3535", "8@4@4", "", "4444", "4s4@4x", "4/^3^3^2/44", "4*s4*3*3*^24"].join("\n");
  const INITIAL_SETTINGS = { measureCapacity: 8, hyphenUnit: 4, hyphenSpacing: 4, shortFractionPrepose: 1, longBeatLyricPlacement: 2, singleCharacterHyphens: 0, showContinuationChord: 0 };
  function consumeMusicXmlHandoff(target = "formatter") {
    if (new URLSearchParams(window.location.search).get("import") !== "musicxml") return null;
    try {
      const payload = JSON.parse(localStorage.getItem(MUSICXML_HANDOFF_STORAGE_KEY) || "null");
      if (!payload || payload.target !== target || typeof payload.text !== "string" || !payload.text.trim()) return null;
      if (!Number.isFinite(Number(payload.createdAt)) || Math.abs(Date.now() - Number(payload.createdAt)) > 10 * 60 * 1000) return null;
      localStorage.removeItem(MUSICXML_HANDOFF_STORAGE_KEY);
      return payload.text;
    } catch (_error) {
      localStorage.removeItem(MUSICXML_HANDOFF_STORAGE_KEY);
      return null;
    }
  }
  function applyMusicXmlHandoff(text) {
    elements.input.value = String(text);
    elements.correction.value = "";
    sourceLineIds = [];
    outputOverrides = {};
    rowAdoptionModes = [];
    localStorage.setItem(INPUT_STORAGE_KEY, elements.input.value);
    localStorage.setItem(CORRECTION_STORAGE_KEY, "");
    localStorage.removeItem(OUTPUT_OVERRIDES_STORAGE_KEY);
    normalizeSourceLineIds();
    syncManualOutputLinesFromOverrides();
    resetCorrectionHistory();
    updateCount(elements.input, elements.inputCount);
    updateLineNumbers(elements.input, elements.inputLines);
    convert({ refreshCorrections: true });
  }
  const CUSTOM_PROFILE_NAME_STORAGE_KEY = "chordWikiBarFormatter.customProfileName.v1";
  const RECOMMENDED_VALUES = {
    fourFour: [0, 2, 4, 8, 16, 24, 32],
    sixEight: [0, 2, 3, 6, 9, 12, 24],
    custom: [0, 2, 3, 4, 6, 8, 9, 12, 16, 24, 32]
  };
  const SETTING_GUIDES = {
    hyphenUnit: (defaultValue) => `コード直後に補うハイフン数です。デフォルト：${defaultValue}。`,
    measureCapacity: (defaultValue) => `1小節分に相当するハイフンの合計数です。デフォルト：${defaultValue}。`,
    hyphenSpacing: () => "長く連続するハイフンを、指定した数ごとに空白で区切ります。0では区切りません。",
    shortFractionPrepose: () => "コード間の長さに端数があるときの、歌詞の位置を選びます。\n　前の拍に寄せる：歌詞を1文字前へ移動（デフォルト）\n　そのまま：歌詞位置を変えない。\n例）前に寄せる：[C][----]あ[B][---]い[|]\n　　そのまま：[C][----]あ[B][---][|]い[|]",
    longBeatLyricPlacement: () => "行修正で長い拍を指定したときの、歌詞の置き方を選びます。\n通常：歌詞を小節内で均等に配置します。\nゆったり：歌詞をコードの近くにまとめて配置します。",
    singleCharacterHyphens: () => "1文字だけで完結する小節に、ハイフンを追記するか選びます。\n　ハイフン追記あり：拍の長さを表示\n　ハイフン追記なし：歌詞だけを表示（デフォルト）。\n例）追記あり：[C][----]あ[----][|]\n　　追記なし：[C]あ[|]",
    showContinuationChord: () => "コードがない小節にもコードを表示する設定です。\n　前のコードを表示：直前のコードを表示\n　小節線だけ表示：コードを表示しない（デフォルト）\n例）表示する：[A]----|[A]----|\n　　表示しない：[A]----|----|"
  };
  function customProfileName() { return localStorage.getItem(CUSTOM_PROFILE_NAME_STORAGE_KEY)?.trim() || "カスタム"; }
  function settingsProfileLabel(profile) {
    return profile === "custom" ? customProfileName() : profile === "sixEight" ? "6/8拍子" : "4/4拍子";
  }
  function defaultRemovalTargets(values = {}) {
    const profile = CBFSettings.inferProfileFromValues(values);
    if (profile === "sixEight") return "3,6";
    if (profile === "fourFour") return "4,8";
    return String(values.hyphenUnit ?? CBFSettings.profileDefaults(profile).hyphenUnit);
  }
  function recommendedValues() { return RECOMMENDED_VALUES[CBFSettings.activeProfile()] || RECOMMENDED_VALUES.custom; }
  const editorFonts = [
    { value: "browser", label: "ブラウザ標準", stack: 'sans-serif, "Yu Gothic UI", Meiryo, "MS Gothic"' },
    { value: "system-ui", label: "system-ui", stack: 'system-ui, "Yu Gothic UI", Meiryo, "MS Gothic", sans-serif' },
    { value: "meiryo", label: "メイリオ / Meiryo", stack: 'Meiryo, "Yu Gothic UI", "MS Gothic", sans-serif' },
    { value: "biz-udp", label: "BIZ UDPゴシック", stack: '"BIZ UDPGothic", "Yu Gothic UI", Meiryo, "MS Gothic", sans-serif' },
    { value: "ms-gothic", label: "MS Gothic", stack: '"MS Gothic", "Yu Gothic UI", Meiryo, sans-serif' },
    { value: "segoe-ui", label: "Segoe UI", stack: '"Segoe UI", "Yu Gothic UI", Meiryo, "MS Gothic", sans-serif' },
    { value: "verdana", label: "Verdana", stack: 'Verdana, "Yu Gothic UI", Meiryo, "MS Gothic", sans-serif' },
    { value: "consolas", label: "Consolas", stack: 'Consolas, "MS Gothic", "Yu Gothic UI", Meiryo, monospace' },
    { value: "courier-new", label: "Courier New", stack: '"Courier New", "MS Gothic", "Yu Gothic UI", Meiryo, monospace' },
    { value: "hiragino-mincho", label: "ヒラギノ明朝", stack: '"Hiragino Mincho ProN", "Yu Mincho", serif' }
  ];

  function applyTheme(value, save = true) {
    const theme = value === "dark-gray" ? "dark" : ["dark", "light"].includes(value) ? value : "light";
    document.documentElement.dataset.theme = theme;
    elements.theme.value = theme;
    if (save) localStorage.setItem(THEME_STORAGE_KEY, theme);
  }

  function applyEditorFont(value) {
    const font = editorFonts.find((item) => item.value === value) || editorFonts[0];
    document.documentElement.style.setProperty("--editor-font", font.stack);
    localStorage.setItem(FONT_STORAGE_KEY, font.value);
  }
  function applyEditorFontSize(value) {
    const size = Math.max(10, Math.min(24, Number(value) || 14));
    document.documentElement.style.setProperty("--editor-font-size", `${size}px`);
    elements.fontSizeValue.value = String(size);
    elements.fontSizeValue.setAttribute("aria-valuetext", `${size}px`);
    $("#font-size-output").textContent = `${size}px`;
    localStorage.setItem(FONT_SIZE_STORAGE_KEY, String(size));
  }
  function cycleEditorFont(direction) {
    const lastIndex = elements.fontSelect.options.length - 1;
    const nextIndex = Math.max(0, Math.min(lastIndex, elements.fontSelect.selectedIndex + direction));
    if (nextIndex === elements.fontSelect.selectedIndex) return;
    elements.fontSelect.selectedIndex = nextIndex;
    applyEditorFont(elements.fontSelect.value);
    updateFontCycleButtons();
  }
  function updateFontCycleButtons() {
    $("#font-previous").disabled = elements.fontSelect.selectedIndex <= 0;
    $("#font-next").disabled = elements.fontSelect.selectedIndex >= elements.fontSelect.options.length - 1;
  }
  function syncPreviewControlMirrors() {
    elements.previewTransposeMain.value = elements.previewTranspose.value;
    elements.previewSpellingMain.value = elements.previewSpelling.value;
  }
  function updatePreviewTransposeButtons() {
    elements.previewTransposeDown.disabled = false;
    elements.previewTransposeUp.disabled = false;
    elements.previewTransposeMainDown.disabled = false;
    elements.previewTransposeMainUp.disabled = false;
  }
  function stepPreviewTranspose(direction, focusButton) {
    const current = Number(elements.previewTranspose.value) || 0;
    const min = window.ChordWikiTranspose.transposeMin;
    const max = window.ChordWikiTranspose.transposeMax;
    const amount = direction < 0 && current <= min ? max : direction > 0 && current >= max ? min : current + direction;
    elements.previewTranspose.value = String(amount);
    elements.previewTranspose.dispatchEvent(new Event("change", { bubbles: true }));
    focusButton.focus();
  }

  function updateSettingsSummary(values) {
    $("#settings-current-summary").textContent = `1小節：${values.measureCapacity} ／ コード直後：${values.hyphenUnit} ／ 区切り：${values.hyphenSpacing}`;
  }
  function renderSettings(values) {
    updateSettingsSummary(values);
    elements.settingsGrid.textContent = "";
    elements.settingsAdvancedGrid.textContent = "";
    const basicKeys = new Set(["measureCapacity", "hyphenUnit", "hyphenSpacing"]);
    const standardValues = new Set([...RECOMMENDED_VALUES.fourFour, ...RECOMMENDED_VALUES.sixEight]);
    // Keep the visible order aligned with the conversion priority:
    // measure/grid -> remainder placement -> long-beat lyric placement -> chord carry-over -> single lyric.
    const settingOrder = ["measureCapacity", "hyphenUnit", "hyphenSpacing", "shortFractionPrepose", "longBeatLyricPlacement", "showContinuationChord", "singleCharacterHyphens"];
    const orderedDefinitions = settingOrder
      .map((key) => CBFSettings.definitions.find((definition) => definition.key === key))
      .filter(Boolean);
    orderedDefinitions.forEach((definition, index) => {
      const field = document.createElement("div");
      field.className = `setting-field${definition.choices ? " setting-field-choice" : ""}`;
      const profileDefault = CBFSettings.profileDefaults(CBFSettings.activeProfile())[definition.key];
      const candidates = recommendedValues().filter((value) => value >= definition.min && value <= definition.max);
      const control = definition.choices
        ? `<div class="setting-value-stepper"><select id="setting-${definition.key}" name="${definition.key}" aria-describedby="help-${definition.key} error-${definition.key}">${definition.choices.map((choice) => `<option value="${choice.value}"${Number(values[definition.key]) === choice.value ? " selected" : ""}>${choice.label}</option>`).join("")}</select></div>`
        : `<select id="setting-${definition.key}" name="${definition.key}" aria-describedby="help-${definition.key} error-${definition.key}">${Array.from({ length: definition.max - definition.min + 1 }, (_, offset) => definition.min + offset).map((value) => `<option value="${value}" class="${standardValues.has(value) ? "setting-option-common" : "setting-option-rare"}"${Number(values[definition.key]) === value ? " selected" : ""}>${value}</option>`).join("")}</select>`;
      const recommendations = definition.choices ? "" : `<datalist id="recommended-${definition.key}">${candidates.map((value) => `<option value="${value}"></option>`).join("")}</datalist>`;
      const bounds = definition.choices ? definition.bounds : `${definition.min}～${definition.max}、デフォルト：${profileDefault}`;
      const guide = SETTING_GUIDES[definition.key]?.(profileDefault) || definition.prompt;
      const guideMarkup = guide.replace(/。(?![\r\n]|$)/gu, "。<br>").replace(/\r?\n/gu, "<br>");
      const exampleMarkup = definition.examples.map((example) => {
        if (example.endsWith("：")) return `<span class="example-subhead">${example}</span>`;
        const arrowIndex = example.indexOf(" → ");
        if (arrowIndex < 0) return `<span>${example}</span>`;
        const label = example.slice(0, arrowIndex);
        const result = example.slice(arrowIndex + 3);
        return `<span class="setting-example-row"><span class="setting-example-label">${label}</span><span class="setting-example-result">→ ${result}</span></span>`;
      }).join("");
      const exampleLabelWidth = Math.max(1, ...definition.examples.map((example) => {
        const arrowIndex = example.indexOf(" → ");
        return arrowIndex < 0 ? 0 : [...example.slice(0, arrowIndex)].length;
      })) + 1;
      field.innerHTML = `<div class="setting-core"><label for="setting-${definition.key}" title="${definition.prompt}"><span class="setting-number">${index + 1}.</span>&nbsp;${definition.label}</label>
          ${control}${recommendations}
          <small id="help-${definition.key}" class="setting-bounds">（${bounds}）</small>
          <small id="error-${definition.key}" class="setting-error" aria-live="polite"></small>
          <span class="setting-help context-help"><button class="context-help-button setting-help-button" type="button" aria-label="${definition.label}の説明" aria-expanded="false" aria-controls="help-popover-${definition.key}">?</button><span id="help-popover-${definition.key}" class="context-help-popover" role="tooltip" hidden><strong class="context-help-title">${definition.label}</strong>${guideMarkup}</span></span>
        </div>
        <div class="setting-example" style="--setting-example-label-width:${exampleLabelWidth}em"><span class="example-description">${guideMarkup}</span>${exampleMarkup}</div>`;
      (basicKeys.has(definition.key) ? elements.settingsGrid : elements.settingsAdvancedGrid).append(field);
    });
  }

  function updateSettingsProfileUI() {
    const profile = CBFSettings.activeProfile();
    elements.settingsProfilePicker?.querySelectorAll("[data-settings-profile]").forEach((button) => {
      if (button.dataset.settingsProfile === "custom") button.textContent = customProfileName();
      button.setAttribute("aria-pressed", String(button.dataset.settingsProfile === profile));
    });
    if (elements.settingsRecommendationValues) elements.settingsRecommendationValues.textContent = recommendedValues().join(", ");
    elements.customProfileNameField.hidden = profile !== "custom";
    elements.customProfileName.value = localStorage.getItem(CUSTOM_PROFILE_NAME_STORAGE_KEY) || "";
  }

  function switchSettingsProfile(profile) {
    const current = validatedSettings();
    const seedValues = current.valid ? current.values : CBFSettings.load();
    const values = CBFSettings.setActiveProfile(profile, seedValues);
    renderSettings(values);
    updateSettingsProfileUI();
    if (removalLinked) {
      elements.removalTargets.value = defaultRemovalTargets(values);
      localStorage.setItem(REMOVAL_STORAGE_KEY, elements.removalTargets.value);
    }
    convert({ refreshCorrections: true });
    markActivity();
    notify(`${settingsProfileLabel(profile)}の設定へ切り替えました。`);
  }

  function rawSettings() { return Object.fromEntries(CBFSettings.definitions.map((item) => [item.key, $(`#setting-${item.key}`).value])); }
  function validatedSettings({ persist = true } = {}) {
    const result = CBFSettings.validate(rawSettings());
    CBFSettings.definitions.forEach((item) => {
      const input = $(`#setting-${item.key}`);
      input.setAttribute("aria-invalid", String(Boolean(result.errors[item.key])));
      $(`#error-${item.key}`).textContent = result.errors[item.key] || "";
    });
    if (result.valid) updateSettingsSummary(result.values);
    if (result.valid && persist) CBFSettings.save(result.values);
    return result;
  }
  function updateSongChangeWarningEligibility() {
    const lyrics = CBFConverter.extractAuthoredLyrics(elements.input.value);
    if (lastObservedLyrics === null) {
      warningLyricBaseline = lyrics;
      lastObservedLyrics = lyrics;
      return songChangeWarningEligible;
    }
    if (lyrics === lastObservedLyrics) return songChangeWarningEligible;
    lastObservedLyrics = lyrics;
    if (!lyrics) {
      songChangeWarningEligible = false;
      return false;
    }
    if (!warningLyricBaseline) {
      warningLyricBaseline = lyrics;
      songChangeWarningEligible = false;
      return false;
    }
    const changed = CBFConverter.authoredLyricChangePercent(warningLyricBaseline, lyrics);
    if (changed !== null && changed >= 90) {
      warningLyricBaseline = lyrics;
      songChangeWarningEligible = true;
    }
    return songChangeWarningEligible;
  }
  function hasExplicitSixEightMeter(text) {
    return /(?:\{[^{}]*\b6\s*\/\s*8\b[^{}]*\}|[（(]\s*6\s*\/\s*8(?:\s*\([^)]*\))?(?:\s*拍子)?\s*[）)])/u.test(String(text || ""));
  }
  function updateMeasureCapacityWarning(values = null) {
    if (!values || !elements.input.value) {
      elements.measureCapacityWarning.hidden = true;
      elements.measureCapacityWarningText.textContent = "";
      syncResultRowAlignment();
      return;
    }
    const songChangeWarning = updateSongChangeWarningEligibility();
    const measureDetails = CBFConverter.analyzeAuthoredMeasureCapacity(elements.input.value, values.measureCapacity, "", true);
    const measureMismatch = measureDetails && measureDetails.detected !== Number(values.measureCapacity) ? measureDetails : null;
    const formatting = CBFConverter.analyzeAuthoredFormatting(elements.input.value, values);
    const explicitSixEight = hasExplicitSixEightMeter(elements.input.value);
    const sixEightSettingsMismatch = explicitSixEight && (
      Number(values.measureCapacity) !== 6 || Number(values.hyphenUnit) !== 3 || Number(values.hyphenSpacing) !== 3
    );
    const mismatch = measureMismatch || measureDetails || { detected: 0, percentage: 0 };
    const hyphenUnitMismatch = formatting.hyphenUnit && formatting.hyphenUnit.detected !== Number(values.hyphenUnit);
    if (!songChangeWarning || (!measureMismatch && !hyphenUnitMismatch && !sixEightSettingsMismatch)) {
      elements.measureCapacityWarning.hidden = true;
      elements.measureCapacityWarningText.textContent = "";
      syncResultRowAlignment();
      return;
    }
    const useSixEightProfile = explicitSixEight || [3, 6, 9, 12].includes(mismatch.detected);
    const suggestedCapacity = explicitSixEight ? 6 : mismatch.detected;
    const standardHyphenSpacing = useSixEightProfile ? 3 : 4;
    elements.measureCapacityWarningText.textContent = measureMismatch && useSixEightProfile
      ? `※変換前で使われている1小節のハイフン数が、初期設定と異なるようです。判定できた小節の約${mismatch.percentage}%が「1小節${mismatch.detected}ハイフン」です。6/8拍子タブへ切り替え、合計${suggestedCapacity}を適用しますか？`
      : measureMismatch
        ? `※変換前で使われている1小節のハイフン数が、初期設定と異なるようです。判定できた小節の約${mismatch.percentage}%が「1小節${mismatch.detected}ハイフン」です。初期設定を${mismatch.detected}に変更しますか？`
        : "※変換前の譜面を解析した結果、現在の初期設定と異なる書式が検出されました。設定を変更しますか？";
    const formattingDetails = [];
    const detail = (label, result, configured) => {
      const detected = result?.detected ?? Number(configured);
      const same = result && detected === Number(configured);
      const evidence = result
        ? `${result.percentage}%${Number.isInteger(result.count) && Number.isInteger(result.candidateCount) ? `、${result.count}/${result.candidateCount}` : ""}${same ? "、現状と同じ" : ""}`
        : "現状と同じ";
      return `${label}：${detected}ハイフン（${evidence}）`;
    };
    const detectedCapacity = measureDetails?.detected ?? (explicitSixEight ? 6 : Number(values.measureCapacity));
    const measureSame = measureDetails && measureDetails.detected === Number(values.measureCapacity);
    const measureEvidence = measureDetails
      ? `${measureDetails.percentage}%${Number.isInteger(measureDetails.measureCount) && Number.isInteger(measureDetails.candidateCount) ? `、${measureDetails.measureCount}/${measureDetails.candidateCount}` : ""}${measureSame ? "、現状と同じ" : ""}`
      : explicitSixEight ? "拍子表記 6/8" : "現状と同じ";
    formattingDetails.push(`1小節：${detectedCapacity}ハイフン（${measureEvidence}）`);
    formattingDetails.push(detail("コード間のハイフン数", formatting.hyphenUnit, values.hyphenUnit));
    formattingDetails.push(`空白区切り後のグループ：拍子標準の${standardHyphenSpacing}ハイフンごとに変更します`);
    if (formattingDetails.length) {
      const actionText = measureMismatch
        ? useSixEightProfile
          ? `6/8拍子タブへ切り替え、合計${suggestedCapacity}を適用しますか？`
          : `初期設定を${mismatch.detected}に変更しますか？`
        : "検出した書式を初期設定へ反映しますか？";
      elements.measureCapacityWarningText.textContent = `※変換前の譜面を解析した結果、現在の初期設定と異なる書式が検出されました。\n\n${formattingDetails.map((detail, index) => `${index + 1}: ${detail}`).join("\n")}\n\n${actionText}`;
    }
    elements.measureCapacityWarningOpen.dataset.detected = measureMismatch || sixEightSettingsMismatch ? String(suggestedCapacity) : "";
    elements.measureCapacityWarningOpen.dataset.formatting = JSON.stringify({
      hyphenUnit: formatting.hyphenUnit?.detected || null,
      hyphenSpacing: standardHyphenSpacing
    });
    elements.measureCapacityWarningOpen.dataset.profile = useSixEightProfile ? "sixEight" : "";
    elements.measureCapacityWarningOpen.textContent = formattingDetails.length > 1
      ? "設定を一括適用"
      : !measureMismatch
      ? "設定を変更"
      : useSixEightProfile
        ? `6/8・${suggestedCapacity}を適用`
        : `${mismatch.detected}に変更`;
    elements.measureCapacityWarning.hidden = false;
    syncResultRowAlignment();
  }
  // A terminal newline separates the last real line from an empty suffix;
  // that suffix is not a user-visible row and must not enlarge gutters or
  // scroll synchronization ranges.
  function lineCount(text) {
    const value = String(text || "").replace(/(?:\r\n|\r|\n)+$/u, "");
    return value ? value.split(/\r\n|\r|\n/).length : 0;
  }
  function updateCount(textarea, target) { target.textContent = `${textarea.value.length}文字 / ${lineCount(textarea.value)}行`; }
  function escapeHtml(text) {
    return text.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
  }
  function colorizeChunk(text, chunkStart, className, activeOffset, addedOffsets) {
    let content = "";
    let plain = "";
    const flushPlain = () => { if (plain) { content += escapeHtml(plain); plain = ""; } };
    for (let index = 0; index < text.length; index += 1) {
      const absoluteIndex = chunkStart + index;
      const character = text[index];
      if (absoluteIndex === activeOffset && !/[\r\n]/.test(character)) {
        flushPlain();
        content += `<span class="active-character">${escapeHtml(character)}</span>`;
      } else if (addedOffsets.has(absoluteIndex)) {
        flushPlain();
        let addedText = character;
        while (index + 1 < text.length && addedOffsets.has(chunkStart + index + 1) && chunkStart + index + 1 !== activeOffset) {
          index += 1;
          addedText += text[index];
        }
        content += `<span class="generated-token">${escapeHtml(addedText)}</span>`;
      } else {
        plain += character;
      }
    }
    flushPlain();
    return className ? `<span class="${className}">${content}</span>` : content;
  }
  function colorizeText(text, activeOffset = -1, addedOffsets = new Set(), linkedTokenOffset = -1) {
    const tokenPattern = /(\{[^{}\r\n]*\}|\[[^\[\]\r\n]*\]|\|)/g;
    let html = "";
    let lastIndex = 0;
    for (const match of text.matchAll(tokenPattern)) {
      html += colorizeChunk(text.slice(lastIndex, match.index), lastIndex, "", activeOffset, addedOffsets);
      const token = match[0];
      let className = "";
      if (token === "|") className = "syntax-bracket";
      else if (/^\{\s*key\s*:/i.test(token)) className = "syntax-key";
      else if (token.startsWith("{")) className = "syntax-directive";
      else {
        const inner = token.slice(1, -1);
        className = inner !== "|" && !/^[\s\-=>≧○]+$/.test(inner) ? "syntax-chord" : "syntax-bracket";
      }
      if (match.index === linkedTokenOffset) className = `${className} linked-code-target`.trim();
      html += colorizeChunk(token, match.index, className, activeOffset, addedOffsets);
      lastIndex = match.index + token.length;
    }
    return html + colorizeChunk(text.slice(lastIndex), lastIndex, "", activeOffset, addedOffsets);
  }
  function alignEditorRule(textarea, gutter) {
    const layer = textarea.parentElement;
    if (!layer.classList.contains("current-line-visible")) return;
    const row = gutter.children[linkedLineIndex];
    const y = row ? row.getBoundingClientRect().bottom - layer.getBoundingClientRect().top - 1 : -1;
    layer.style.setProperty("--current-line-rule", `${y}px`);
  }
  function syncHighlightScroll(textarea) {
    alignEditorRule(textarea, gutterByEditor.get(textarea));
    const highlight = highlightByEditor.get(textarea);
    if (highlight) highlight.style.transform = `translate(${-textarea.scrollLeft}px, ${-textarea.scrollTop}px)`;
  }
  function activeLineIndex(textarea) {
    return textarea.value.slice(0, textarea.selectionStart).split(/\r\n|\r|\n/).length - 1;
  }
  function lineColumnAtSelection(textarea) {
    const before = textarea.value.slice(0, textarea.selectionStart);
    return before.length - Math.max(before.lastIndexOf("\n") + 1, before.lastIndexOf("\r") + 1);
  }
  function correctionSlots(line) {
    return [...line].map((character, index) => /^[0-9a-i@]$/i.test(character) ? { character, index } : null).filter(Boolean);
  }
  function slotIndexAt(textarea, lineIndex, column) {
    const line = textarea.value.split(/\r\n|\r|\n/)[lineIndex] || "";
    if (textarea === elements.correction) {
      const slots = correctionSlots(line);
      if (!slots.length) return -1;
      const found = slots.findIndex((slot) => slot.index >= column);
      return found < 0 ? slots.length - 1 : found;
    }
    const targets = [];
    for (const match of line.matchAll(/\[([^\[\]\r\n]+)\]/g)) {
      if (match[1] === "○" || CBFConverter.isChordSymbol(match[1])) targets.push({ start: match.index, end: match.index + match[0].length });
    }
    if (!targets.length) return -1;
    const containing = targets.findIndex((target) => column >= target.start && column <= target.end);
    if (containing >= 0) return containing;
    let previous = -1;
    targets.forEach((target, index) => { if (target.end <= column) previous = index; });
    return previous >= 0 ? previous : 0;
  }
  function correctionOffsetAt(lineIndex, slotIndex) {
    if (lineIndex < 0 || slotIndex < 0) return -1;
    const lines = elements.correction.value.split(/\r\n|\r|\n/);
    const line = lines[lineIndex] || "";
    const slot = correctionSlots(line)[slotIndex];
    if (!slot) return -1;
    let offset = 0;
    for (let index = 0; index < lineIndex; index += 1) offset += lines[index].length + 1;
    return offset + slot.index;
  }
  function outputCodeOffsetAt(lineIndex, slotIndex) {
    if (lineIndex < 0 || slotIndex < 0) return -1;
    const lines = elements.output.value.split(/\r\n|\r|\n/);
    const line = lines[lineIndex] || "";
    const targets = [...line.matchAll(/\[([^\[\]\r\n]+)\]/g)]
      .filter((match) => match[1] === "○" || CBFConverter.isChordSymbol(match[1]));
    const target = targets[slotIndex];
    if (!target) return -1;
    let offset = 0;
    for (let index = 0; index < lineIndex; index += 1) offset += lines[index].length + 1;
    return offset + target.index;
  }
  function correctionLineOffset(lineIndex) {
    const lines = elements.correction.value.split(/\r\n|\r|\n/);
    let offset = 0;
    for (let index = 0; index < Math.max(0, lineIndex); index += 1) offset += (lines[index] || "").length + 1;
    return offset;
  }
  const AUTO_SCROLL_EDGE_ROWS = 2;
  function lineIsNearVerticalEdge(lineTop, lineHeight, scrollTop, clientHeight) {
    const edgeMargin = Math.min(lineHeight * AUTO_SCROLL_EDGE_ROWS, Math.max(0, (clientHeight - lineHeight) / 2));
    const lineCenter = lineTop + lineHeight / 2;
    return lineCenter < scrollTop + edgeMargin || lineCenter > scrollTop + clientHeight - edgeMargin;
  }
  const AUTO_SCROLL_MAX_ROWS = 2;
  function edgeScrollTopForLine(element, lineTop, lineHeight) {
    const edgeMargin = Math.min(lineHeight * AUTO_SCROLL_EDGE_ROWS, Math.max(0, (element.clientHeight - lineHeight) / 2));
    const lineCenter = lineTop + lineHeight / 2;
    const target = lineCenter < element.scrollTop + edgeMargin
      ? lineCenter - edgeMargin
      : lineCenter - element.clientHeight + edgeMargin;
    const maxDelta = lineHeight * AUTO_SCROLL_MAX_ROWS;
    const limited = element.scrollTop + Math.max(-maxDelta, Math.min(maxDelta, target - element.scrollTop));
    const maxScrollTop = Math.max(0, element.scrollHeight - element.clientHeight);
    return Math.max(0, Math.min(maxScrollTop, limited));
  }
  const horizontalScrollAnimations = new WeakMap();
  function scrollEditorTo(element, position, axis = "top") {
    const scrollProperty = axis === "left" ? "scrollLeft" : "scrollTop";
    const runningAnimation = axis === "left" ? horizontalScrollAnimations.get(element) : null;
    if (Math.abs(position - element[scrollProperty]) < 0.5 && !runningAnimation) return false;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (axis === "left") {
      if (prefersReducedMotion) {
        if (runningAnimation) cancelAnimationFrame(runningAnimation.frame);
        horizontalScrollAnimations.delete(element);
        element.scrollLeft = position;
        return true;
      }
      if (runningAnimation) {
        if (Math.abs(runningAnimation.target - position) < 0.5) return true;
        runningAnimation.from = element.scrollLeft;
        runningAnimation.target = position;
        runningAnimation.startedAt = performance.now();
        return true;
      }
      const animation = { from: element.scrollLeft, target: position, startedAt: performance.now(), duration: 140, frame: 0 };
      const advance = (now) => {
        const maxScrollLeft = Math.max(0, element.scrollWidth - element.clientWidth);
        animation.target = Math.max(0, Math.min(maxScrollLeft, animation.target));
        const progress = Math.min(1, Math.max(0, (now - animation.startedAt) / animation.duration));
        const easedProgress = 1 - Math.pow(1 - progress, 3);
        element.scrollLeft = animation.from + (animation.target - animation.from) * easedProgress;
        if (progress >= 1) {
          element.scrollLeft = animation.target;
          horizontalScrollAnimations.delete(element);
          return;
        }
        animation.frame = requestAnimationFrame(advance);
      };
      horizontalScrollAnimations.set(element, animation);
      animation.frame = requestAnimationFrame(advance);
      return true;
    }
    if (typeof element.scrollTo === "function") {
      element.scrollTo({ [axis]: position, behavior: prefersReducedMotion ? "auto" : "smooth" });
    } else {
      element[scrollProperty] = position;
    }
    return true;
  }
  const cancelHorizontalScrollAnimation = (element) => {
    const animation = horizontalScrollAnimations.get(element);
    if (!animation) return;
    cancelAnimationFrame(animation.frame);
    horizontalScrollAnimations.delete(element);
  };
  function keepCorrectionLineInView(lineIndex) {
    if (window.matchMedia("(max-width: 699px)").matches) return false;
    // A correction paste may update the active slot as part of its input event.
    // Keep that bookkeeping, but do not let it move the viewport captured at
    // the start of the paste.
    if (restoringPasteScroll) return false;
    const computed = getComputedStyle(elements.correction);
    const lineHeight = Number.parseFloat(computed.lineHeight) || 23;
    const paddingTop = Number.parseFloat(computed.paddingTop) || 0;
    const lineTop = paddingTop + Math.max(0, lineIndex) * lineHeight;
    if (!lineIsNearVerticalEdge(lineTop, lineHeight, elements.correction.scrollTop, elements.correction.clientHeight)) return false;
    return scrollEditorTo(elements.correction, edgeScrollTopForLine(elements.correction, lineTop, lineHeight));
  }
  function keepMobileLinkedLineInView(lineIndex) {
    if (!window.matchMedia("(max-width: 699px)").matches || restoringPasteScroll || lineIndex < 0) return;
    const lineChanged = lineIndex !== mobileLastLinkedLine;
    mobileLastLinkedLine = lineIndex;
    if (lineChanged) mobileLinkedScrollPaused = false;
    if (mobileLinkedScrollPaused) return;
    const centerLine = (textarea) => {
      const computed = getComputedStyle(textarea);
      const lineHeight = Number.parseFloat(computed.lineHeight) || 23;
      const paddingTop = Number.parseFloat(computed.paddingTop) || 0;
      const lineTop = paddingTop + lineIndex * lineHeight;
      const safeTop = textarea.scrollTop + lineHeight;
      const safeBottom = textarea.scrollTop + textarea.clientHeight - lineHeight * 2;
      if (lineTop >= safeTop && lineTop <= safeBottom) return;
      textarea.scrollTop = Math.max(0, lineTop - (textarea.clientHeight - lineHeight) / 2);
    };
    mobileProgrammaticScroll = true;
    centerLine(elements.correction);
    centerLine(elements.output);
    requestAnimationFrame(() => { mobileProgrammaticScroll = false; });
  }
  function selectCorrectionSlot(lineIndex, slotIndex) {
    const lines = elements.correction.value.split(/\r\n|\r|\n/);
    const resolvedLine = Math.max(0, Math.min(lines.length - 1, lineIndex));
    const selection = CBFCorrectionInput.slotSelection(lines[resolvedLine] || "", slotIndex);
    linkedLineIndex = resolvedLine;
    linkedSlotIndex = selection?.index ?? -1;
    linkedCorrectionSelection = true;
    correctionCaretMode = "slot";
    const lineOffset = correctionLineOffset(resolvedLine);
    const start = selection ? lineOffset + selection.start : lineOffset;
    const end = selection ? lineOffset + selection.end : lineOffset;
    // Symbol input (^, *, s, x, |) uses this offset.  Keep it aligned with
    // the visible slot selected by arrows, clicks, or completed beat input.
    correctionSymbolOffset = start;
    if (elements.correction.selectionStart !== start || elements.correction.selectionEnd !== end) {
      elements.correction.setSelectionRange(start, end);
    }
    keepLinkedTextLineInView(resolvedLine, elements.correction);
    applyLinkedPosition();
    if (!window.matchMedia("(max-width: 699px)").matches) {
      keepPreviewLineInView();
    }
  }
  function keepLinkedTextLineInView(lineIndex, preferredEditor = null) {
    const editors = preferredEditor === elements.output
      ? [elements.output, elements.correction]
      : [elements.correction, elements.output];
    for (const editor of editors) {
      const moved = editor === elements.correction
        ? keepCorrectionLineInView(lineIndex)
        : keepOutputLineInView(lineIndex);
      if (moved) return true;
    }
    return false;
  }
  function moveCorrectionSlot(key) {
    const lines = elements.correction.value.split(/\r\n|\r|\n/);
    let lineIndex = linkedLineIndex >= 0 ? linkedLineIndex : activeLineIndex(elements.correction);
    let slotIndex = linkedSlotIndex;
    const slots = () => correctionSlots(lines[lineIndex] || "");
    if (key === "ArrowLeft") {
      if (slotIndex > 0) slotIndex -= 1;
      else if (lineIndex > 0) {
        lineIndex -= 1;
        slotIndex = Math.max(0, correctionSlots(lines[lineIndex] || "").length - 1);
      }
    } else if (key === "ArrowRight") {
      if (slotIndex >= 0 && slotIndex < slots().length - 1) slotIndex += 1;
      else if (lineIndex < lines.length - 1) {
        lineIndex += 1;
        slotIndex = 0;
      }
    } else if (key === "ArrowUp") {
      lineIndex = Math.max(0, lineIndex - 1);
    } else if (key === "ArrowDown") {
      lineIndex = Math.min(lines.length - 1, lineIndex + 1);
    } else if (key === "Home") {
      slotIndex = 0;
    } else if (key === "End") {
      slotIndex = Math.max(0, slots().length - 1);
    }
    selectCorrectionSlot(lineIndex, slotIndex);
  }
  function correctionTargetAt(lineIndex, slotIndex) {
    const sourceLine = elements.input.value.split(/\r\n|\r|\n/)[lineIndex] || "";
    const targets = [];
    for (const match of sourceLine.matchAll(/\[([^\[\]\r\n]+)\]/g)) {
      if (match[1] === "○") targets.push("[○]");
      else if (CBFConverter.isChordSymbol(match[1])) targets.push(`[${match[1]}]`);
    }
    return targets[slotIndex] || "対象コードなし";
  }
  function correctionBeatLabel(character) {
    if (character === "@") return "白丸";
    if (/^[0-9]$/.test(character)) return `ハイフン換算${Number(character)}`;
    if (/^[a-g]$/i.test(character)) return `ハイフン換算${character.toLowerCase().charCodeAt(0) - 87}`;
    if (character.toLowerCase() === "h") return "ハイフン換算24";
    if (character.toLowerCase() === "i") return "ハイフン換算32";
    return "長さ未入力";
  }
  function updateCorrectionPosition() {
    if (linkedLineIndex < 0) return;
    const line = elements.correction.value.split(/\r\n|\r|\n/)[linkedLineIndex] || "";
    const slots = correctionSlots(line);
    if (!slots.length) {
      elements.correctionPosition.textContent = `${linkedLineIndex + 1}行目｜修正対象なし`;
      return;
    }
    const resolvedIndex = Math.max(0, Math.min(slots.length - 1, linkedSlotIndex));
    const slot = slots[resolvedIndex];
    elements.correctionPosition.textContent = `${linkedLineIndex + 1}行目｜${resolvedIndex + 1}番目 ${correctionTargetAt(linkedLineIndex, resolvedIndex)}｜${slot.character}＝${correctionBeatLabel(slot.character)}`;
  }
  function applyPreviewActiveLine() {
    const preview = elements.finalPreview;
    preview?.querySelectorAll(".correction-code-selected").forEach(token => token.classList.remove("correction-code-selected"));
    let selectedRow;
    preview?.querySelectorAll("[data-source-line]").forEach((line) => {
      line.classList.toggle("compare-active", Number(line.dataset.sourceLine) === linkedLineIndex);
      if (line.classList.contains("compare-active")) selectedRow = line;
    });
    if (linkedCorrectionSelection && selectedRow) {
      window.ChordWikiPreview?.markCorrectionCode(selectedRow, correctionPreviewTextByRow.get(selectedRow), linkedSlotIndex, CBFConverter.isChordSymbol);
    }
  }
  function keepPreviewLineInView() {
    if (window.matchMedia("(max-width: 699px)").matches || linkedLineIndex < 0) return;
    const active = elements.finalPreview?.querySelector(`[data-source-line="${linkedLineIndex}"]`);
    if (!active) return;
    const preview = elements.finalPreview;
    const lineTop = active.offsetTop;
    const lineHeight = active.offsetHeight || Number.parseFloat(getComputedStyle(preview).lineHeight) || 23;
    if (!lineIsNearVerticalEdge(lineTop, lineHeight, preview.scrollTop, preview.clientHeight)) return;
    scrollEditorTo(preview, edgeScrollTopForLine(preview, lineTop, lineHeight));
  }
  function keepOutputLineInView(lineIndex = linkedLineIndex) {
    if (window.matchMedia("(max-width: 699px)").matches || lineIndex < 0) return false;
    const textarea = elements.output;
    const computed = getComputedStyle(textarea);
    const lineHeight = Number.parseFloat(computed.lineHeight) || 23;
    const paddingTop = Number.parseFloat(computed.paddingTop) || 0;
    const lineTop = paddingTop + lineIndex * lineHeight;
    if (!lineIsNearVerticalEdge(lineTop, lineHeight, textarea.scrollTop, textarea.clientHeight)) return false;
    return scrollEditorTo(textarea, edgeScrollTopForLine(textarea, lineTop, lineHeight));
  }
  function applyLinkedPosition() {
    gutterByEditor.forEach((gutter) => {
      gutter.querySelectorAll("span:not(.line-number-spacer)").forEach((line, index) => line.classList.toggle("active-line", index === linkedLineIndex));
    });
    // ROW-042: the 原文／自動 switch shows on the current row (and on hover).
    if (rowEditA10Enabled) elements.correctionModes?.querySelectorAll(".correction-mode-row").forEach((row, index) => row.classList.toggle("a10-current", index === linkedLineIndex));
    elements.correctionGrid?.querySelectorAll(".correction-grid-row").forEach((row, index) => {
      row.classList.toggle("active-row", index === linkedLineIndex);
      row.classList.toggle("before-active-row", index + 1 === linkedLineIndex);
    });
    gutterByEditor.forEach((gutter, textarea) => {
      const visible = linkedLineIndex >= 0 && linkedLineIndex < Math.max(1, lineCount(textarea.value));
      textarea.parentElement.classList.toggle("current-line-visible", visible);
      alignEditorRule(textarea, gutter);
    });
    updateEditorHighlight(elements.correction, correctionOffsetAt(linkedLineIndex, linkedSlotIndex));
    updateEditorHighlight(elements.output, -1, outputCodeOffsetAt(linkedLineIndex, linkedSlotIndex));
    applyPreviewActiveLine();
    updateCorrectionPosition();
    document.dispatchEvent(new CustomEvent("cbf:linked-position", { detail: { lineIndex: linkedLineIndex, slotIndex: linkedSlotIndex } }));
  }
  function updateActivePosition(textarea, _gutter, activate = false, eventType = "") {
    const shouldAutoFollowActiveLine = eventType === "keyup" || eventType === "input";
    if (activate) {
      linkedCorrectionSelection = textarea === elements.correction;
      linkedLineIndex = activeLineIndex(textarea);
      linkedSlotIndex = slotIndexAt(textarea, linkedLineIndex, lineColumnAtSelection(textarea));
      if (textarea === elements.correction && textarea.selectionEnd - textarea.selectionStart <= 1) {
        if (eventType === "click" || eventType === "focus") {
          correctionSymbolOffset = textarea.selectionStart;
          correctionCaretMode = "slot";
        }
        const correctionLine = textarea.value.split(/\r\n|\r|\n/)[linkedLineIndex] || "";
        const correctionColumn = lineColumnAtSelection(textarea);
        const awaitingWhiteNoteDuration = textarea.selectionStart === textarea.selectionEnd
          && CBFCorrectionInput.needsInsertedWhiteNoteDuration(
            correctionLine,
            correctionColumn,
            correctionSlotCounts[linkedLineIndex] || 0,
            authoredWhiteNoteCounts[linkedLineIndex] || 0
          );
        const selection = awaitingWhiteNoteDuration || correctionCaretMode === "boundary" ? null : CBFCorrectionInput.slotSelection(correctionLine, linkedSlotIndex);
        if (selection) {
          const lineOffset = correctionLineOffset(linkedLineIndex);
          const start = lineOffset + selection.start;
          const end = lineOffset + selection.end;
          if (textarea.selectionStart !== start || textarea.selectionEnd !== end) textarea.setSelectionRange(start, end);
          linkedSlotIndex = selection.index;
        }
      }
    }
    applyLinkedPosition();
    if (activate && shouldAutoFollowActiveLine) {
      keepMobileLinkedLineInView(linkedLineIndex);
      if (!window.matchMedia("(max-width: 699px)").matches) {
        keepLinkedTextLineInView(linkedLineIndex, textarea);
        keepPreviewLineInView();
      }
    }
  }
  function updateEditorHighlight(
    textarea,
    activeOffset = textarea === elements.correction ? correctionOffsetAt(linkedLineIndex, linkedSlotIndex) : -1,
    linkedTokenOffset = textarea === elements.output ? outputCodeOffsetAt(linkedLineIndex, linkedSlotIndex) : -1
  ) {
    const highlight = highlightByEditor.get(textarea);
    if (!highlight) return;
    const addedOffsets = textarea === elements.output && elements.addedBackground.checked
      ? outputAddedOffsets
      : new Set();
    highlight.innerHTML = colorizeText(textarea.value, activeOffset, addedOffsets, linkedTokenOffset);
    syncHighlightScroll(textarea);
  }
  function syncCorrectionScrollbarWidth() {
    const textarea = elements.correction;
    const shell = elements.correctionShell;
    if (!textarea || !shell) return;
    const scrollbarWidth = Math.max(0, textarea.offsetWidth - textarea.clientWidth);
    shell.style.setProperty("--correction-scrollbar-width", `${scrollbarWidth}px`);
  }
  function syncCorrectionModeScroll(scrollTop = elements.correction?.scrollTop || 0) {
    elements.correctionShell?.style.setProperty("--correction-row-scroll-top", `${scrollTop}px`);
    if (!elements.correctionModes) return;
    elements.correctionModes.style.setProperty("--correction-mode-scroll-top", `${scrollTop}px`);
    elements.correctionGrid?.style.setProperty("--correction-grid-scroll-top", `${scrollTop}px`);
  }
  const LINE_NUMBER_TRAILING_ROWS = 2;
  function updateLineNumbers(textarea, gutter) {
    const count = Math.max(1, lineCount(textarea.value));
    const numbers = Array.from({ length: count }, (_, index) => `<span>${index + 1}</span>`).join("");
    const trailingRows = Array.from({ length: LINE_NUMBER_TRAILING_ROWS }, () => '<span class="line-number-spacer" aria-hidden="true"></span>').join("");
    gutter.innerHTML = numbers + trailingRows;
    if (textarea === elements.correction) {
      gutter.scrollTop = 0;
      syncCorrectionModeScroll(textarea.scrollTop);
    } else {
      gutter.scrollTop = textarea.scrollTop;
    }
    if (textarea === elements.correction && elements.correctionGrid) {
      syncCorrectionScrollbarWidth();
      const rows = Array.from({ length: count }, () => '<span></span><span></span>')
        .map((cells) => `<div class="correction-grid-row">${cells}</div>`);
      const trailingRows = Array.from({ length: LINE_NUMBER_TRAILING_ROWS }, () => '<div class="correction-grid-row correction-grid-spacer" aria-hidden="true"><span></span><span></span></div>');
      elements.correctionGrid.innerHTML = rows.concat(trailingRows).join("");
    }
    updateEditorHighlight(textarea);
    applyLinkedPosition();
  }
  const ROW_MODE_LABELS = { auto: "自動", edit: "修正", source: "固定", recovered: "固定", fixed: "固定" };
  function createSourceLineId() {
    if (globalThis.crypto?.randomUUID) return `source-${globalThis.crypto.randomUUID()}`;
    sourceLineIdSequence += 1;
    return `source-${Date.now().toString(36)}-${sourceLineIdSequence.toString(36)}`;
  }
  function normalizeSourceLineIds() {
    sourceLineIds = CBFOutputOverrides.normalizeIds(
      elements.input.value.split(/\r\n|\r|\n/).length,
      sourceLineIds,
      createSourceLineId
    );
  }
  function wholeSourceSelectionSelected() {
    return elements.input.selectionStart === 0 && elements.input.selectionEnd === elements.input.value.length;
  }
  function markWholeSourcePaste(isWholeSource) {
    pendingWholeSourcePaste = Boolean(isWholeSource);
    if (pendingWholeSourcePaste) {
      window.setTimeout(() => { pendingWholeSourcePaste = false; }, 0);
    }
  }
  function pastedTextReplacesSong(previousText, nextText) {
    if (String(previousText || "") === String(nextText || "")) return false;
    const previousLyrics = CBFConverter.extractAuthoredLyrics(previousText);
    const nextLyrics = CBFConverter.extractAuthoredLyrics(nextText);
    if (previousLyrics && nextLyrics) {
      return CBFConverter.authoredLyricChangePercent(previousLyrics, nextLyrics) >= 90;
    }
    return true;
  }
  function resetEditsForPastedSong(lines) {
    clearPendingConversion();
    lastConvertedInputLines = [...lines];
    sourceLineIds = lines.map(() => createSourceLineId());
    outputOverrides = {};
    manualOutputLines.clear();
    outputManuallyEdited = false;
    lastGeneratedOutput = "";
    outputAddedOffsets.clear();
    elements.correction.value = "";
    inferenceFallbackCorrectionLines = [];
    lastAppliedCorrectionLines = [];
    correctionDisplayStates = [];
    rowAdoptionModes = [];
    correctionSlotCounts = [];
    authoredWhiteNoteCounts = [];
    persistOutputLayer();
    persistRowAdoptionModes();
    localStorage.setItem(CORRECTION_STORAGE_KEY, "");
    resetCorrectionHistory();
    updateCorrectionModes();
    scheduleConversion(true);
  }
  function clearPendingConversion() {
    clearTimeout(conversionTimer);
    conversionTimer = undefined;
    pendingCorrectionRefresh = false;
    pendingCorrectionLineIndices.clear();
    pendingSourceLineIndices.clear();
  }
  function persistOutputLayer() {
    localStorage.setItem(SOURCE_LINE_IDS_STORAGE_KEY, JSON.stringify(sourceLineIds));
    localStorage.setItem(OUTPUT_OVERRIDES_STORAGE_KEY, JSON.stringify(outputOverrides));
  }
  function syncManualOutputLinesFromOverrides() {
    manualOutputLines = CBFOutputOverrides.overriddenIndices(sourceLineIds, outputOverrides);
    outputManuallyEdited = manualOutputLines.size > 0;
  }
  function removeOutputOverride(index) {
    const id = sourceLineIds[index];
    if (id && outputOverrides[id]) delete outputOverrides[id];
    syncManualOutputLinesFromOverrides();
    persistOutputLayer();
  }
  function persistRowAdoptionModes() {
    while (rowAdoptionModes.length && !rowAdoptionModes[rowAdoptionModes.length - 1]) rowAdoptionModes.pop();
    localStorage.setItem(ROW_ADOPTION_MODES_STORAGE_KEY, JSON.stringify(rowAdoptionModes));
  }
  function effectiveRowMode(index) {
    return rowAdoptionModes[index] || correctionDisplayStates[index] || "auto";
  }
  const ROW_EDIT_A10_TAG_LABELS = { direct: "直接編集", source: "原文", check: "要確認" };
  // ROW-042: one tag per row. A row whose result the user fixed by hand, or a
  // source row, does not use its row value, so a count mismatch is not shown.
  function rowEditA10Tag(index) {
    const mode = effectiveRowMode(index);
    // A hand-edited result that no row value can express is kept as "fixed";
    // it is still the user's direct edit, not a source row.
    if (((mode === "edit" || mode === "fixed") && manualOutputLines.has(index)) || mode === "recovered") return "direct";
    if (mode === "source" || mode === "fixed") return "source";
    return rowCheckIndices.has(index) ? "check" : "";
  }
  function rowEditA10Rows() {
    const count = Math.max(1, lineCount(elements.correction.value));
    return Array.from({ length: count }, (_, index) => {
      const switchable = correctionSlotCounts[index] > 0;
      return { index, switchable, tag: switchable ? rowEditA10Tag(index) : "" };
    });
  }
  // ROW-042: one press switches a row to 原文 (it starts from the source line,
  // and typing over it makes the row 直接編集) or back to 自動 (the row's own
  // value and hand edit are dropped, so it follows the settings again). Each
  // switch is one step in the ↶ ↷ history of 03.
  function rowEditA10Snapshot(index) {
    const id = sourceLineIds[index];
    return {
      mode: rowAdoptionModes[index] || "",
      override: id && outputOverrides[id] ? JSON.parse(JSON.stringify(outputOverrides[id])) : null,
      correction: editorLine(elements.correction, index)
    };
  }
  function replaceRowEditA10Correction(index, value) {
    const lines = elements.correction.value.split(/\r\n|\r|\n/);
    if (index >= lines.length || lines[index] === value) return;
    lines[index] = value;
    elements.correction.value = lines.join("\n");
    localStorage.setItem(CORRECTION_STORAGE_KEY, elements.correction.value);
  }
  function restoreRowEditA10Snapshot(index, snapshot) {
    const id = sourceLineIds[index];
    rowAdoptionModes[index] = snapshot.mode || undefined;
    if (id) {
      if (snapshot.override) outputOverrides[id] = JSON.parse(JSON.stringify(snapshot.override));
      else delete outputOverrides[id];
    }
    syncManualOutputLinesFromOverrides();
    persistOutputLayer();
    persistRowAdoptionModes();
    replaceRowEditA10Correction(index, snapshot.correction);
    updateCorrectionModes();
    convert({ changedLineIndices: new Set([index]), suppressMeasureCapacityWarning: true });
    correctionHistoryValue = elements.correction.value;
  }
  function switchRowEditA10(index, target) {
    if (!rowEditA10Enabled || !(correctionSlotCounts[index] > 0)) return;
    const before = rowEditA10Snapshot(index);
    if (target === "source") setRowAdoptionMode(index, "source");
    else {
      // 自動 ignores the row's own value; show the automatic value instead so
      // 修正値 matches what the row now follows.
      setRowAdoptionMode(index, "auto");
      replaceRowEditA10Correction(index, inferenceFallbackCorrectionLines[index] || "");
    }
    const after = rowEditA10Snapshot(index);
    correctionUndoStack.push({ rowEditA10: true, index, before, after });
    if (correctionUndoStack.length > 100) correctionUndoStack.shift();
    correctionRedoStack = [];
    correctionHistoryValue = elements.correction.value;
    updateCorrectionHistoryButtons();
    if (target === "source") focusEditorLine(elements.output, index);
  }
  if (rowEditA10Enabled) globalThis.CBFRowEditA10State = { rows: rowEditA10Rows };
  function updateCorrectionModes() {
    if (!elements.correctionModes) return;
    const count = Math.max(1, lineCount(elements.correction.value));
    const rows = Array.from({ length: count }, (_, index) => {
      const state = correctionDisplayStates[index] || "none";
      if (state === "none" && !(correctionSlotCounts[index] > 0)) return '<span class="correction-mode-row" aria-hidden="true"></span>';
      const mode = effectiveRowMode(index);
      const directlyEdited = mode === "edit" && manualOutputLines.has(index);
      const fixed = directlyEdited || mode === "source" || mode === "recovered" || mode === "fixed";
      const displayMode = fixed ? "fixed" : mode;
      const label = fixed ? "固定" : ROW_MODE_LABELS[mode] || ROW_MODE_LABELS.auto;
      const next = mode === "auto" ? "修正" : mode === "edit" ? "固定" : mode === "source" ? "自動" : "修正";
      const detail = directlyEdited ? "変換後を直接編集した内容を保持中。行修正を変更すると修正へ切り替わります" : mode === "recovered" ? "復元した行修正値を表示中。変更するまで変換後を保持します" : mode === "fixed" ? "非対応の表記を保持中。行修正では上書きしません" : `${label}を採用中`;
      if (rowEditA10Enabled) {
        // The tag shows the row's state; the outlined button next to it is the
        // switch. A row that follows 自動 offers 原文, every other row 自動.
        const tag = rowEditA10Tag(index);
        const tagDetail = tag === "check" ? "要確認：行修正の指定数が合いません。" : "";
        const target = mode === "auto" || (mode === "edit" && !manualOutputLines.has(index)) ? "source" : "auto";
        const switchLabel = target === "source" ? "原文" : "自動";
        const switchTitle = target === "source" ? "原文に切り替えて、変換前の行から直せるようにします" : "自動に切り替えます（この行の行修正値と手直しを外します）";
        const current = index === linkedLineIndex ? " a10-current" : "";
        return `<div class="correction-mode-row${current}" data-line="${index}" data-mode="${displayMode}" data-a10-tag="${tag || "auto"}" title="${tagDetail}${detail}">`
          + (tag ? `<span class="a10-tag">${ROW_EDIT_A10_TAG_LABELS[tag]}</span>` : "")
          + `<button type="button" class="a10-switch" data-line="${index}" data-a10-switch="${target}" aria-label="${index + 1}行目を${switchLabel}に切り替え" title="${switchTitle}">${switchLabel}</button></div>`;
      }
      return `<button type="button" class="correction-mode-row" data-line="${index}" data-mode="${displayMode}" aria-label="${index + 1}行目：${detail}。押すと${next}へ切替" title="${detail}（押すと${next}）">${label}</button>`;
    });
    const trailingRows = Array.from({ length: LINE_NUMBER_TRAILING_ROWS }, () => '<span class="correction-mode-row correction-mode-spacer" aria-hidden="true"></span>');
    elements.correctionModes.innerHTML = rows.concat(trailingRows).join("");
    syncCorrectionModeScroll();
    if (rowEditA10Enabled) document.dispatchEvent(new CustomEvent("cbf:row-states"));
  }
  function setRowAdoptionMode(index, mode) {
    if (!(correctionSlotCounts[index] > 0) || !ROW_MODE_LABELS[mode]) return;
    rowAdoptionModes[index] = mode;
    if (mode !== "edit") removeOutputOverride(index);
    persistRowAdoptionModes();
    updateCorrectionModes();
    convert({ changedLineIndices: new Set([index]), suppressMeasureCapacityWarning: true });
    markActivity();
  }
  elements.correctionModes?.addEventListener("click", (event) => {
    if (rowEditA10Enabled) {
      const toggle = event.target.closest("button[data-a10-switch]");
      if (toggle) switchRowEditA10(Number(toggle.dataset.line), toggle.dataset.a10Switch);
      return;
    }
    const button = event.target.closest("button[data-line]");
    if (!button) return;
    const index = Number(button.dataset.line);
    const current = effectiveRowMode(index);
    setRowAdoptionMode(index, current === "auto" ? "edit" : current === "edit" ? "source" : current === "source" ? "auto" : "edit");
  });
  function updateCorrectionHistoryButtons() {
    elements.correctionUndo.disabled = correctionUndoStack.length === 0;
    elements.correctionRedo.disabled = correctionRedoStack.length === 0;
  }
  function resetCorrectionHistory() {
    correctionUndoStack = [];
    correctionRedoStack = [];
    correctionHistoryValue = elements.correction.value;
    updateCorrectionHistoryButtons();
  }
  function syncCorrectionHistoryOnFocus() {
    if (elements.correction.value === correctionHistoryValue) return;
    resetCorrectionHistory();
  }
  function recordCorrectionHistory() {
    if (restoringCorrectionHistory || elements.correction.value === correctionHistoryValue) return;
    correctionUndoStack.push(correctionHistoryValue);
    if (correctionUndoStack.length > 100) correctionUndoStack.shift();
    correctionRedoStack = [];
    correctionHistoryValue = elements.correction.value;
    updateCorrectionHistoryButtons();
  }
  function applyCorrectionHistory(value) {
    const selectionStart = elements.correction.selectionStart;
    const selectionEnd = elements.correction.selectionEnd;
    const scrollTop = elements.correction.scrollTop;
    const scrollLeft = elements.correction.scrollLeft;
    const restoreViewport = () => {
      elements.correction.scrollTop = scrollTop;
      elements.correction.scrollLeft = scrollLeft;
      elements.correctionLines.scrollTop = scrollTop;
      syncCorrectionModeScroll(scrollTop);
      syncHighlightScroll(elements.correction);
    };
    restoringCorrectionHistory = true;
    elements.correction.value = value;
    correctionHistoryValue = value;
    elements.correction.setSelectionRange(Math.min(selectionStart, value.length), Math.min(selectionEnd, value.length));
    elements.correction.dispatchEvent(new Event("input", { bubbles: true }));
    restoringCorrectionHistory = false;
    elements.correction.focus({ preventScroll: true });
    restoreViewport();
    requestAnimationFrame(restoreViewport);
    updateCorrectionPosition();
    updateCorrectionHistoryButtons();
  }
  function undoCorrection() {
    if (!correctionUndoStack.length) return;
    const last = correctionUndoStack[correctionUndoStack.length - 1];
    if (last?.rowEditA10) {
      correctionUndoStack.pop();
      correctionRedoStack.push(last);
      restoreRowEditA10Snapshot(last.index, last.before);
      updateCorrectionHistoryButtons();
      return;
    }
    correctionRedoStack.push(elements.correction.value);
    applyCorrectionHistory(correctionUndoStack.pop());
  }
  function redoCorrection() {
    if (!correctionRedoStack.length) return;
    const next = correctionRedoStack[correctionRedoStack.length - 1];
    if (next?.rowEditA10) {
      correctionRedoStack.pop();
      correctionUndoStack.push(next);
      restoreRowEditA10Snapshot(next.index, next.after);
      updateCorrectionHistoryButtons();
      return;
    }
    correctionUndoStack.push(elements.correction.value);
    applyCorrectionHistory(correctionRedoStack.pop());
  }
  elements.correction.addEventListener("focus", syncCorrectionHistoryOnFocus);
  function installLocalEditorHistory(textarea) {
    const state = {
      value: textarea.value,
      selectionStart: textarea.selectionStart || 0,
      selectionEnd: textarea.selectionEnd || 0,
      undo: [],
      redo: [],
      restoring: false,
      beforeEdit: null,
      beforeComposition: null
    };
    const snapshot = () => ({
      value: state.value,
      selectionStart: state.selectionStart,
      selectionEnd: state.selectionEnd
    });
    const syncExternalValue = () => {
      if (state.value === textarea.value) return;
      state.value = textarea.value;
      state.selectionStart = textarea.selectionStart;
      state.selectionEnd = textarea.selectionEnd;
      state.undo = [];
      state.redo = [];
      state.beforeEdit = null;
    };
    const restore = (next, destination) => {
      if (!next) return;
      destination.push(snapshot());
      state.restoring = true;
      textarea.value = next.value;
      state.value = next.value;
      state.selectionStart = Math.min(next.selectionStart, next.value.length);
      state.selectionEnd = Math.min(next.selectionEnd, next.value.length);
      textarea.setSelectionRange(state.selectionStart, state.selectionEnd);
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      state.restoring = false;
    };
    textarea.addEventListener("focus", syncExternalValue);
    textarea.addEventListener("beforeinput", () => {
      if (state.restoring) return;
      syncExternalValue();
      state.beforeEdit = snapshot();
    });
    const recordEdit = (previous) => {
      state.beforeEdit = null;
      if (previous && previous.value !== textarea.value) {
        state.undo.push(previous);
        if (state.undo.length > 100) state.undo.shift();
        state.redo = [];
      }
      state.value = textarea.value;
      state.selectionStart = textarea.selectionStart;
      state.selectionEnd = textarea.selectionEnd;
    };
    // One IME composition is one edit: unconfirmed readings must not become separate Undo steps.
    textarea.addEventListener("compositionstart", () => {
      syncExternalValue();
      state.beforeComposition = snapshot();
    });
    textarea.addEventListener("compositionend", () => {
      const previous = state.beforeComposition;
      state.beforeComposition = null;
      recordEdit(previous);
    });
    textarea.addEventListener("input", () => {
      if (state.restoring) return;
      recordEdit(state.beforeComposition ? null : state.beforeEdit || snapshot());
    });
    ["keyup", "mouseup", "select"].forEach((eventName) => textarea.addEventListener(eventName, () => {
      if (state.restoring || state.value !== textarea.value) return;
      state.selectionStart = textarea.selectionStart;
      state.selectionEnd = textarea.selectionEnd;
    }));
    textarea.addEventListener("keydown", (event) => {
      if (event.isComposing || !(event.ctrlKey || event.metaKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      const undo = key === "z" && !event.shiftKey;
      const redo = key === "y" || (key === "z" && event.shiftKey);
      if (!undo && !redo) return;
      event.preventDefault();
      event.stopPropagation();
      syncExternalValue();
      if (undo) restore(state.undo.pop(), state.redo);
      else restore(state.redo.pop(), state.undo);
    });
  }
  [elements.input, elements.output, elements.committedOutput].forEach(installLocalEditorHistory);
  function jumpToCorrectionLine(lineNumber) {
    const lines = elements.correction.value.split(/\r\n|\r|\n/);
    const targetIndex = Math.max(0, Math.min(lines.length - 1, lineNumber - 1));
    let offset = 0;
    for (let index = 0; index < targetIndex; index += 1) offset += lines[index].length + 1;
    elements.correction.focus();
    elements.correction.setSelectionRange(offset, offset);
    const lineHeight = Number.parseFloat(getComputedStyle(elements.correction).lineHeight) || 23;
    elements.correction.scrollTop = Math.max(0, targetIndex * lineHeight - elements.correction.clientHeight / 3);
    updateActivePosition(elements.correction, elements.correctionLines, true);
  }
  function editorLine(textarea, lineIndex) {
    return textarea.value.split(/\r\n|\r|\n/)[lineIndex] || "";
  }
  function applyKeyTransitionOnEnter(textarea, event) {
    if (event.key !== "Enter" || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return false;
    const lineNumber = textarea.value.slice(0, textarea.selectionStart).split(/\r\n|\r|\n/).length;
    const result = window.ChordWikiTranspose.applyKeyTransition(textarea.value, lineNumber);
    if (!result.changed) return false;
    event.preventDefault();
    textarea.value = result.text;
    const lines = result.text.split(/\r\n|\r|\n/);
    const nextLineStart = lines.slice(0, result.lineNumber).join("\n").length + 1;
    textarea.setSelectionRange(Math.min(nextLineStart, result.text.length), Math.min(nextLineStart, result.text.length));
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  }
  function replaceCorrectionLine(lineIndex, nextValue) {
    const lines = elements.correction.value.split(/\r\n|\r|\n/);
    while (lines.length <= lineIndex) lines.push("");
    lines[lineIndex] = nextValue;
    elements.correction.value = lines.join("\n");
    elements.correction.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function focusEditorLine(textarea, lineIndex) {
    const lines = textarea.value.split(/\r\n|\r|\n/);
    const target = Math.max(0, Math.min(lines.length - 1, lineIndex));
    const start = lines.slice(0, target).reduce((sum, line) => sum + line.length + 1, 0);
    const end = start + (lines[target] || "").length;
    textarea.focus();
    textarea.setSelectionRange(start, end);
    const lineHeight = Number.parseFloat(getComputedStyle(textarea).lineHeight) || 23;
    textarea.scrollTop = Math.max(0, target * lineHeight - textarea.clientHeight / 3);
  }
  function keepOutputAndRefreshCorrection(lineIndex) {
    const settings = validatedSettings();
    if (!settings.valid) return;
    const outputLine = editorLine(elements.output, lineIndex);
    const inferred = CBFConverter.inferBeatCodeFromRenderedLine(outputLine, inferenceFallbackCorrectionLines[lineIndex] || "", settings.values);
    if (!inferred) {
      const hasTarget = CBFConverter.parseTokens(outputLine).some((token) => token.kind === "chord" || (token.kind === "text" && token.value === "[○]"));
      if (!hasTarget) {
        manualOutputLines.add(lineIndex);
        outputManuallyEdited = true;
        replaceCorrectionLine(lineIndex, "");
        scheduleConversion(false, new Set([lineIndex]));
        updateCorrectionModes();
        notify(`${lineIndex + 1}行目にはコード・白玉がないため、行修正を空欄にしました。`);
        return;
      }
      focusEditorLine(elements.output, lineIndex);
      notify("この変換後行から行修正を作れませんでした。変換後の行を確認してください。", true);
      return;
    }
    manualOutputLines.add(lineIndex);
    outputManuallyEdited = true;
    updateCorrectionModes();
    replaceCorrectionLine(lineIndex, inferred);
    rowAdoptionModes[lineIndex] = "recovered";
    persistRowAdoptionModes();
    scheduleConversion(false, new Set([lineIndex]));
    jumpToCorrectionLine(lineIndex + 1);
    notify(`${lineIndex + 1}行目を変換後に合わせて更新しました。`);
  }
  elements.correctionRefreshLine.addEventListener("click", () => {
    const scrollPositions = captureEditorScrollPositions();
    const lineIndex = linkedLineIndex >= 0 ? linkedLineIndex : activeLineIndex(elements.output);
    keepOutputAndRefreshCorrection(lineIndex);
    restoreEditorScrollPositions(scrollPositions);
  });
  function rebuildCorrectionsFromOutput() {
    const settings = validatedSettings();
    if (!settings.valid) return;
    const outputLines = elements.output.value.split(/\r\n|\r|\n/);
    const rebuilt = outputLines.map((line, index) => CBFConverter.inferBeatCodeFromRenderedLine(
      line,
      inferenceFallbackCorrectionLines[index] || "",
      settings.values
    ) || "");
    const targetRows = rebuilt.filter(Boolean).length;
    const unresolvedRows = outputLines.length - targetRows;
    if (!window.confirm(`変換後の${outputLines.length}行から行修正を復元します。\n現在の行修正値は${targetRows}行分が置き換わります。\n変換後の表示内容は変更しません。`)) return;
    elements.correction.value = rebuilt.join("\n");
    // Let the normal input path save this restoration as one undoable change.
    elements.correction.dispatchEvent(new Event("input", { bubbles: true }));
    correctionSlotCounts = rebuilt.map((code) => CBFCorrectionInput.groups(code).length);
    authoredWhiteNoteCounts = outputLines.map((line) => CBFConverter.parseTokens(line)
      .filter((token) => token.kind === "text" && token.value === "[○]").length);
    // Force this conversion to use the reconstructed values rather than
    // considering them identical to the former automatic fallback.
    inferenceFallbackCorrectionLines = rebuilt.map(() => "");
    lastAppliedCorrectionLines = [...rebuilt];
    manualOutputLines = new Set(outputLines.map((_line, index) => index));
    rowAdoptionModes = rebuilt.map((code) => code ? "recovered" : "none");
    persistRowAdoptionModes();
    updateCorrectionModes();
    scheduleConversion(false, new Set(outputLines.map((_line, index) => index)));
    notify(`変換後から${targetRows}行分の行修正を復元しました。${unresolvedRows ? ` ${unresolvedRows}行は復元できないため空欄です。` : ""}`);
  }
  elements.correctionRebuildAll.addEventListener("click", rebuildCorrectionsFromOutput);
  let supportShown = [];
  let supportTimer = 0;
  function renderSupport(messages, correctionErrors = []) {
    const items = Array.isArray(messages) ? messages : [messages];
    clearTimeout(supportTimer);
    supportShown = items;
    elements.statusDetail.textContent = "";
    items.filter(Boolean).forEach((message) => {
      const row = document.createElement("div");
      row.className = "support-message";
      const text = document.createElement("span");
      text.textContent = message;
      row.append(text);
      correctionErrors.filter((error) => message.includes(error.message)).forEach((error) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "support-jump-button";
        button.textContent = `${error.line}行目を確認`;
        button.addEventListener("click", () => {
          jumpToCorrectionLine(error.line);
          elements.correctionCard.scrollIntoView({ behavior: "smooth", block: "center" });
        });
        row.append(button);
      });
      elements.statusDetail.append(row);
    });
  }
  // 入力中は注意を出さず、入力が止まってから出す（変換から0.7秒後＝打ち終わりの約0.8秒後）。
  // 直して消える注意と「自動整形しました。」は、すぐ反映する。
  function settleSupport(messages, correctionErrors) {
    clearTimeout(supportTimer);
    const kept = supportShown.filter((message) => messages.includes(message));
    const done = messages.length === 1 && messages[0] === "自動整形しました。";
    if (done || kept.length === messages.length) return renderSupport(messages, correctionErrors);
    if (kept.length !== supportShown.length) renderSupport(kept, correctionErrors);
    supportTimer = setTimeout(() => renderSupport(messages, correctionErrors), 700);
  }
  let resultAlignmentFrame;
  function syncResultRowAlignment() {
    cancelAnimationFrame(resultAlignmentFrame);
    resultAlignmentFrame = requestAnimationFrame(() => {
      elements.workspace.style.setProperty("--correction-controls-offset", "0px");
      if (window.matchMedia("(max-width: 699px)").matches) {
        elements.settingsShell.style.removeProperty("--settings-available-height");
        positionFrameResizeEdges();
        return;
      }
      const correctionTop = elements.correctionShell.getBoundingClientRect().top;
      const outputTop = elements.outputShell.getBoundingClientRect().top;
      elements.workspace.style.setProperty("--correction-controls-offset", `${outputTop - correctionTop}px`);
      const settingsAvailableHeight = elements.correctionCard.getBoundingClientRect().top - elements.settingsShell.getBoundingClientRect().top - 10;
      elements.settingsShell.style.setProperty("--settings-available-height", `${Math.max(0, settingsAvailableHeight)}px`);
      positionFrameResizeEdges();
    });
  }
  function parseRemovalTargets(raw) {
    const parts = raw.split(/[,、\s]+/).filter(Boolean);
    if (!parts.length) return [];
    if (parts.some((part) => !/^\d+$/.test(part) || Number(part) < 0 || Number(part) > 32)) return null;
    return [...new Set(parts.map(Number))];
  }
  function updateLyricHyphenControls() {
    const targetMode = elements.lyricHyphenMode.value === "target";
    elements.removalTargets.disabled = !targetMode;
    elements.removalLinked.disabled = !targetMode;
  }
  function transposedPreviewText() {
    if (!window.ChordWikiTranspose) return elements.finalOutput.value;
    return window.ChordWikiTranspose.transposeText(
      elements.finalOutput.value,
      elements.previewTranspose.value,
      elements.previewSpelling.value,
      elements.previewTheoretical.checked,
      [],
      "##"
    );
  }
  // 移調・音名を選んでいる時だけ、画面の譜面と同じ文章をコピーする。選んでいない時は自動の異名同音整理も通さず、元のまま渡す
  function scoreTextForCopy() {
    const unchanged = !(Number.parseInt(elements.previewTranspose.value, 10) || 0) && elements.previewSpelling.value === "preserve";
    return unchanged ? elements.finalOutput.value : transposedPreviewText();
  }
  function scoreWindowPayload(source = "main") {
    return {
      source,
      text: elements.finalOutput.value,
      committedText: elements.committedOutput.value,
      transpose: Number.parseInt(elements.previewTranspose.value, 10) || 0,
      spelling: elements.previewSpelling.value,
      theoretical: elements.previewTheoretical.checked,
      doubleSharp: "##",
      keySections: [],
      barsThrough: elements.finalBarsThrough.checked,
      theme: elements.theme.value,
      editorFont: elements.fontSelect.value,
      editorFontStack: getComputedStyle(document.documentElement).getPropertyValue("--editor-font").trim(),
      editorFontSize: elements.fontSizeValue.value,
      scrollSync: scrollSyncEnabled,
      textColoring: true,
      boldCode: true
    };
  }
  function publishScoreWindow() {
    scoreWindowBridge.publish(scoreWindowPayload());
  }
  function renderFinalPreview() {
    elements.finalPreview.classList.toggle("bars-through", elements.finalBarsThrough.checked);
    // finalOutput already contains the exact, measure-aware hyphen omission
    // result. The score preview must not hide every `----` token by CSS,
    // because split rhythms such as 35/53/335 are intentionally retained.
    elements.finalPreview.classList.remove("omit-long-rhythm");
    if (window.ChordWikiPreview) {
      const previewText = transposedPreviewText();
      window.ChordWikiPreview.renderInto(elements.finalPreview, previewText);
      const previewRows = [...elements.finalPreview.children];
      let previewRowIndex = 0;
      previewText.split(/\r\n|\r|\n/).forEach((sourceLine, sourceLineIndex) => {
        if (/^\s*#/.test(sourceLine)) return;
        const previewRow = previewRows[previewRowIndex++];
        if (previewRow) {
          previewRow.dataset.sourceLine = String(sourceLineIndex);
          correctionPreviewTextByRow.set(previewRow, sourceLine);
        }
      });
    }
    applyPreviewActiveLine();
    publishScoreWindow();
  }
  function showScorePreview() {
    elements.finalOutputShell.classList.add("preview-mode");
    elements.finalPreview.hidden = false;
    renderFinalPreview();
  }
  function renderBars(text, plainBars) {
    return plainBars ? text.replaceAll("[|]", "|") : text;
  }
  function resetOutputAddedOffsets() {
    outputHighlightValue = elements.output.value;
    outputAddedOffsets = new Set(CBFConverter.addedCharacterIndices(elements.input.value, outputHighlightValue));
  }
  function updateMergedOutputAddedOffsets(previousValue, mergedValue, changedLineIndices) {
    const changed = new Set(changedLineIndices || []);
    const remapped = new Set(CBFConverter.remapTrackedCharacterIndices(previousValue, mergedValue, outputAddedOffsets));
    const lineAt = (text, offset) => text.slice(0, offset).split("\n").length - 1;
    const mergedLines = mergedValue.split("\n");
    const sourceLines = elements.input.value.split(/\r\n|\r|\n/);
    const starts = [];
    let offset = 0;
    mergedLines.forEach((line) => { starts.push(offset); offset += line.length + 1; });
    outputAddedOffsets = new Set([...remapped].filter((index) => !changed.has(lineAt(mergedValue, index))));
    changed.forEach((lineIndex) => {
      const added = CBFConverter.addedCharacterIndices(sourceLines[lineIndex] || "", mergedLines[lineIndex] || "");
      added.forEach((index) => outputAddedOffsets.add((starts[lineIndex] || 0) + index));
    });
    outputHighlightValue = mergedValue;
  }
  function updateRenderedOutputs(force = false, changedLineIndices = null) {
    const lyricHyphenMode = ["show", "target", "minimize", "all"].includes(elements.lyricHyphenMode.value)
      ? elements.lyricHyphenMode.value
      : "target";
    const parsedTargets = parseRemovalTargets(elements.removalTargets.value);
    const invalid = lyricHyphenMode === "target" && parsedTargets === null;
    elements.removalTargets.setAttribute("aria-invalid", String(invalid));
    if (invalid) {
      elements.removalSummary.textContent = "0～32をカンマ区切りで入力してください";
      return;
    }
    const targets = lyricHyphenMode === "target" ? parsedTargets : [0];
    localStorage.setItem(REMOVAL_STORAGE_KEY, elements.removalTargets.value.trim());
    if (outputManuallyEdited && !force) {
      elements.finalOutput.value = elements.output.value;
      renderFinalPreview();
      updateCount(elements.output, elements.outputCount);
      updateLineNumbers(elements.output, elements.outputLines);
      updateCount(elements.finalOutput, elements.finalOutputCount);
      updateLineNumbers(elements.finalOutput, elements.finalOutputLines);
      elements.removalSummary.textContent = "手動編集を保持中";
      return;
    }
    const activeSettings = validatedSettings({ persist: false });
    const hyphenSpacing = activeSettings.valid ? activeSettings.values.hyphenSpacing : 0;
    const keepSingleCharacterHyphens = Boolean(activeSettings.valid && activeSettings.values.singleCharacterHyphens);
    const visibilityMode = lyricHyphenMode === "all" ? "all" : lyricHyphenMode === "minimize";
    const result = CBFConverter.renderCompletedOutput(convertedOutput, targets, hyphenSpacing, visibilityMode, keepSingleCharacterHyphens);
    const renderedOutput = renderBars(result.output, elements.plainEditBars.checked);
    const nextOutput = CBFConverter.restoreSourceAdoptedLines(renderedOutput, elements.input.value, rowAdoptionModes);
    lastGeneratedOutput = nextOutput;
    const layeredOutput = CBFOutputOverrides.apply(nextOutput, sourceLineIds, outputOverrides);
    if (changedLineIndices?.size) {
      const previousValue = elements.output.value;
      const mergedValue = outputManuallyEdited
        ? layeredOutput
        : CBFConverter.mergeChangedLines(previousValue, layeredOutput, changedLineIndices);
      elements.output.value = mergedValue;
      elements.finalOutput.value = mergedValue;
      // A row correction and a direct output edit can coexist on the same line.
      // Keep tracking an already-manual line after rebuilding its rhythm.
      outputManuallyEdited = manualOutputLines.size > 0;
      updateMergedOutputAddedOffsets(previousValue, mergedValue, changedLineIndices);
    } else {
      elements.output.value = layeredOutput;
      elements.finalOutput.value = layeredOutput;
      resetOutputAddedOffsets();
    }
    renderFinalPreview();
    updateCount(elements.output, elements.outputCount);
    updateLineNumbers(elements.output, elements.outputLines);
    updateCount(elements.finalOutput, elements.finalOutputCount);
    updateLineNumbers(elements.finalOutput, elements.finalOutputLines);
    elements.removalSummary.textContent = lyricHyphenMode === "minimize"
      ? `歌詞行 ${result.hiddenLyricHyphens}個を省略（3コード以上は保持）`
      : lyricHyphenMode === "all"
      ? `歌詞行 ${result.hiddenLyricHyphens}個をすべて省略`
      : lyricHyphenMode === "show" || targets.length === 0 || targets.includes(0)
      ? "すべて表示"
      : `ハイフン省略：${result.removedHyphens}個（${result.changedMeasures}小節）`;
  }
  // This page opens its dialogs with showModal(), which puts them in the top layer, above any z-index.
  // Show the toast inside the open dialog so it is not hidden behind it; otherwise keep it in the page.
  function toastHost() {
    const open = document.querySelectorAll("dialog[open]");
    return open[open.length - 1] || document.body;
  }
  function notify(message, isError = false, duration = 1800) {
    clearTimeout(toastTimer);
    const host = toastHost();
    if (elements.toast.parentElement !== host) host.append(elements.toast);
    elements.toast.textContent = message;
    elements.toast.className = `toast visible${isError ? " error" : ""}`;
    toastTimer = setTimeout(() => { elements.toast.className = "toast"; }, duration);
  }
  function collectSnapshot() {
    return {
      inputText: elements.input.value,
      correctionText: elements.correction.value,
      rowAdoptionModes: [...rowAdoptionModes],
      sourceLineIds: [...sourceLineIds],
      outputOverrides: CBFOutputOverrides.sanitize(outputOverrides),
      committedOutputText: elements.committedOutput.value,
      settings: {
        settingsProfile: CBFSettings.activeProfile(),
        converter: rawSettings(),
        removalTargets: elements.removalTargets.value,
        removalLinked,
        lyricHyphenMode: elements.lyricHyphenMode.value,
        plainEditBars: elements.plainEditBars.checked,
        finalBarsThrough: elements.finalBarsThrough.checked,
        previewTranspose: Number.parseInt(elements.previewTranspose.value, 10) || 0,
        previewSpelling: elements.previewSpelling.value,
        previewTheoretical: elements.previewTheoretical.checked,
        previewDoubleSharp: "##",
        previewKeySections: keySectionSettings,
        theme: elements.theme.value,
        editorFont: elements.fontSelect.value,
        editorFontSize: elements.fontSizeValue.value,
        scrollSync: elements.scrollSync.checked,
        textColoring: true,
        boldCode: true,
        addedBackground: elements.addedBackground.checked
      }
    };
  }
  function collectHistorySnapshot() {
    const snapshot = collectSnapshot();
    const activeSettings = validatedSettings({ persist: false });
    let initialOutputText = convertedOutput;
    if (activeSettings.valid && elements.input.value) {
      const rowCorrections = elements.correction.value.split(/\r\n|\r|\n/);
      initialOutputText = CBFConverter.convertChordText(
        elements.input.value,
        activeSettings.values,
        rowCorrections
      ).output;
    }
    return {
      ...snapshot,
      historyText: elements.output.value,
      initialOutputText,
      idealOutputText: elements.output.value
    };
  }
  function saveCurrentHistory(manual = false, silent = false) {
    historySaveFailed = false;
    if (!elements.input.value.trim() || !elements.output.value.trim()) {
      if (manual) notify("使用履歴へ追加する変換後テキストがありません。", true);
      return false;
    }
    try {
      const result = historyStore.saveHistory(collectHistorySnapshot());
      if (result.saved) {
        if (!silent) {
          const message = result.enriched
            ? "既存の使用履歴を更新し、先頭へ移動しました。"
            : result.refreshed
            ? "同じ内容の日時を更新し、使用履歴の先頭へ移動しました。"
            : manual
            ? "使用履歴へ追加しました。"
            : "使用履歴へ保存しました。";
          notifySaved(message);
        }
        if (elements.historyDialog.open) renderHistoryList();
        return true;
      }
      if (manual) notify("同じ内容はすでに使用履歴へ保存されています。");
      return false;
    } catch (_error) {
      historySaveFailed = true;
      notify(HISTORY_SAVE_FAILED_NOTICE, true);
      return false;
    }
  }
  function markActivity() {
    if (suppressActivity) return;
    localStorage.setItem(CURRENT_STATE_UPDATED_AT_KEY, String(Date.now()));
    clearTimeout(historyTimer);
    clearTimeout(crashTimer);
    historyTimer = setTimeout(() => {
      saveCurrentHistory();
    }, HISTORY_DELAY_MS);
    crashTimer = setTimeout(() => {
      if (!elements.input.value.trim()) return;
      try { historyStore.saveCrash(collectSnapshot()); }
      catch (_error) { notify("クラッシュ復元データを保存できませんでした。", true); }
    }, CRASH_DELAY_MS);
  }
  function persistFeatureSettings() {
    localStorage.setItem(PLAIN_EDIT_BARS_STORAGE_KEY, String(elements.plainEditBars.checked));
    localStorage.setItem(FINAL_BARS_THROUGH_STORAGE_KEY, String(elements.finalBarsThrough.checked));
    localStorage.setItem(PREVIEW_TRANSPOSE_STORAGE_KEY, elements.previewTranspose.value);
    localStorage.setItem(PREVIEW_SPELLING_STORAGE_KEY, elements.previewSpelling.value);
    localStorage.setItem(PREVIEW_THEORETICAL_STORAGE_KEY, String(elements.previewTheoretical.checked));
    localStorage.setItem(PREVIEW_DOUBLE_SHARP_STORAGE_KEY, "##");
    localStorage.setItem(PREVIEW_KEY_SECTIONS_STORAGE_KEY, JSON.stringify([]));
    localStorage.setItem(REMOVAL_LINKED_STORAGE_KEY, String(removalLinked));
    localStorage.setItem(LYRIC_HYPHEN_MODE_STORAGE_KEY, elements.lyricHyphenMode.value);
  }
  function restoreSnapshot(snapshot) {
    if (!snapshot) return;
    suppressActivity = true;
    const state = snapshot.settings || {};
    const converterSettings = { ...CBFSettings.defaults(), ...(state.converter || {}) };
    const settingsProfile = CBFSettings.PROFILE_KEYS.includes(state.settingsProfile)
      ? state.settingsProfile
      : CBFSettings.activeProfile();
    elements.input.value = String(snapshot.inputText || "");
    elements.correction.value = String(snapshot.correctionText || "");
    sourceLineIds = CBFOutputOverrides.normalizeIds(
      elements.input.value.split(/\r\n|\r|\n/).length,
      Array.isArray(snapshot.sourceLineIds) ? snapshot.sourceLineIds : [],
      createSourceLineId
    );
    outputOverrides = CBFOutputOverrides.sanitize(snapshot.outputOverrides);
    syncManualOutputLinesFromOverrides();
    persistOutputLayer();
    rowAdoptionModes = Array.isArray(snapshot.rowAdoptionModes) ? snapshot.rowAdoptionModes.map((mode) => ROW_MODE_LABELS[mode] ? mode : "") : [];
    persistRowAdoptionModes();
    resetCorrectionHistory();
    elements.committedOutput.value = String(snapshot.committedOutputText || "");
    localStorage.setItem(COMMITTED_OUTPUT_STORAGE_KEY, elements.committedOutput.value);
    updateCount(elements.committedOutput, elements.committedOutputCount);
    updateLineNumbers(elements.committedOutput, elements.committedOutputLines);
    CBFSettings.setActiveProfile(settingsProfile, converterSettings);
    renderSettings(converterSettings);
    updateSettingsProfileUI();
    const validatedConverterSettings = CBFSettings.validate(converterSettings);
    if (validatedConverterSettings.valid) CBFSettings.save(validatedConverterSettings.values);
    removalLinked = state.removalLinked !== false;
    elements.removalLinked.checked = removalLinked;
    elements.removalTargets.value = removalLinked
      ? defaultRemovalTargets(converterSettings)
      : (state.removalTargets ?? String(converterSettings.hyphenUnit));
    elements.lyricHyphenMode.value = ["show", "target", "minimize", "all"].includes(state.lyricHyphenMode)
      ? state.lyricHyphenMode
      : (state.hideLyricHyphens ? "minimize" : "target");
    updateLyricHyphenControls();
    elements.plainEditBars.checked = Boolean(state.plainEditBars);
    elements.finalBarsThrough.checked = Boolean(state.finalBarsThrough);
    elements.previewTranspose.value = String(Math.max(window.ChordWikiTranspose.transposeMin, Math.min(window.ChordWikiTranspose.transposeMax, Number(state.previewTranspose) || 0)));
    elements.previewSpelling.value = ["preserve", "sharp", "flat"].includes(state.previewSpelling) ? state.previewSpelling : "preserve";
    syncPreviewControlMirrors();
    updatePreviewTransposeButtons();
    elements.previewTheoretical.checked = Boolean(state.previewTheoretical);
    keySectionSettings = [];
    // History restores work data and conversion options, not the current
    // viewing environment. Keep theme, font, size, scroll sync and editor
    // display toggles so a day/night workflow is not interrupted.
    showScorePreview();
    persistFeatureSettings();
    localStorage.setItem(INPUT_STORAGE_KEY, elements.input.value);
    localStorage.setItem(CORRECTION_STORAGE_KEY, elements.correction.value);
    correctionSlotCounts = elements.correction.value.split(/\r\n|\r|\n/).map((line) => CBFCorrectionInput.groups(line).length);
    authoredWhiteNoteCounts = correctionSlotCounts.map(() => 0);
    updateCount(elements.input, elements.inputCount);
    updateLineNumbers(elements.input, elements.inputLines);
    convert({ refreshCorrections: false });
    suppressActivity = false;
    markActivity();
  }
  function formatSavedAt(value) {
    return new Intl.DateTimeFormat("ja-JP", {
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit"
    }).format(new Date(value));
  }
  function showDialog(dialog) {
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }
  function closeDialog(dialog) {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  }
  function keySectionSource(section) {
    return elements.finalOutput.value.split(/\r\n|\r|\n/).slice(section.startLine - 1, section.endLine).join("\n");
  }
  function renderKeySectionSettings() {
    const sections = window.ChordWikiTranspose.analyzeKeySections(elements.finalOutput.value);
    elements.keySettingsList.textContent = "";
    sections.forEach((section) => {
      const saved = keySectionSettings[section.index] || {};
      const card = document.createElement("section");
      card.className = "key-section-card";
      card.dataset.sectionIndex = String(section.index);
      const mode = ["default", "simple", "key", "sharp", "flat"].includes(saved.mode) ? saved.mode : "default";
      card.innerHTML = `<div class="key-section-summary"><strong>${section.explicit ? `Key: ${escapeHtml(section.key)}` : "キー指定なし"}</strong><span>${section.startLine}～${section.endLine}行</span></div>
        <select class="key-section-mode" aria-label="${section.startLine}行目からの音名ルール">
          <option value="default"${mode === "default" ? " selected" : ""}>基本設定に従う</option><option value="simple"${mode === "simple" ? " selected" : ""}>かんたん表記</option><option value="key"${mode === "key" ? " selected" : ""}>キー準拠</option><option value="sharp"${mode === "sharp" ? " selected" : ""}>♯系を優先</option><option value="flat"${mode === "flat" ? " selected" : ""}>♭系を優先</option>
        </select>
        ${section.explicit ? `<div class="key-section-key-tools"><span>譜面内の {key:${escapeHtml(section.key)}} を使用</span></div>` : `<div class="key-section-key-tools"><input class="key-section-manual" type="text" value="${escapeHtml(saved.key || "")}" placeholder="C / Am / Cb"><button class="text-button key-estimate" type="button">キーを推定</button><div class="key-estimate-candidates">未確定時はかんたん表記になります</div></div>`}`;
      elements.keySettingsList.append(card);
    });
    renderKeySettingsPreview();
  }
  function draftKeySectionSettings() {
    return [...elements.keySettingsList.querySelectorAll(".key-section-card")].map((card) => ({
      mode: card.querySelector(".key-section-mode").value,
      key: card.querySelector(".key-section-manual")?.value.trim() || ""
    }));
  }
  function addKeySectionPreviewDirectives(text, sections, draftSections) {
    const lines = String(text || "").replace(/\r\n?|\r/g, "\n").split("\n");
    [...sections].sort((left, right) => right.startLine - left.startLine).forEach((section) => {
      const draft = draftSections[section.index] || {};
      if (section.explicit || draft.mode !== "key" || !draft.key) return;
      lines.splice(Math.max(0, section.startLine - 1), 0, `{key:${draft.key.replace(/[{}]/g, "")}}`);
    });
    return lines.join("\n");
  }
  function renderKeySettingsPreview() {
    const sections = window.ChordWikiTranspose.analyzeKeySections(elements.finalOutput.value);
    const draftSections = draftKeySectionSettings();
    const transposed = window.ChordWikiTranspose.transposeText(elements.finalOutput.value, elements.previewTranspose.value, elements.previewSpelling.value, elements.previewTheoretical.checked, draftSections, "##");
    const text = addKeySectionPreviewDirectives(transposed, sections, draftSections);
    elements.keySettingsPreview.classList.toggle("bars-through", elements.finalBarsThrough.checked);
    window.ChordWikiPreview.renderInto(elements.keySettingsPreview, text);
    keyPreviewTargets = [];
    const model = window.ChordWikiPreview.parse(text);
    const children = [...elements.keySettingsPreview.children];
    const insertedBefore = sections.map((section) => sections.filter((candidate) => candidate.startLine <= section.startLine && !candidate.explicit && draftSections[candidate.index]?.mode === "key" && draftSections[candidate.index]?.key).length);
    let childIndex = 0;
    sections.forEach((section, sectionIndex) => {
      const previewLine = section.startLine + insertedBefore[sectionIndex];
      for (let lineIndex = 0; lineIndex < previewLine - 1; lineIndex += 1) {
        if (model.lines[lineIndex]?.kind !== "hidden") childIndex += 1;
      }
      const target = children[childIndex];
      if (target) {
        target.dataset.keySectionIndex = String(section.index);
        target.classList.add("key-preview-section-start");
        keyPreviewTargets.push({ index: section.index, element: target });
      }
      childIndex = 0;
    });
    syncKeySectionLink();
  }
  function setActiveKeySection(index) {
    elements.keySettingsList.querySelectorAll(".key-section-card").forEach((card) => {
      card.classList.toggle("is-active", Number(card.dataset.sectionIndex) === index);
    });
    keyPreviewTargets.forEach((target) => target.element.classList.toggle("is-active", target.index === index));
  }
  function syncKeySectionLink() {
    if (!keyPreviewTargets.length) return;
    const top = elements.keySettingsPreview.scrollTop + 24;
    const current = [...keyPreviewTargets].reverse().find((target) => target.element.offsetTop <= top);
    if (current) setActiveKeySection(current.index);
  }
  function addKeyDirectivesToText(text, sections, draftSections) {
    const lines = String(text || "").replace(/\r\n?|\r/g, "\n").split("\n");
    [...sections].sort((left, right) => right.startLine - left.startLine).forEach((section) => {
      const draft = draftSections[section.index] || {};
      if (section.explicit || draft.mode !== "key" || !draft.key) return;
      lines.splice(Math.max(0, section.startLine - 1), 0, `{key:${draft.key.replace(/[{}]/g, "")}}`);
    });
    return lines.join("\n");
  }
  function applyKeySectionSettings() {
    const sections = window.ChordWikiTranspose.analyzeKeySections(elements.finalOutput.value);
    const next = draftKeySectionSettings();
    for (const card of elements.keySettingsList.querySelectorAll(".key-section-card")) {
      const index = Number(card.dataset.sectionIndex);
      const section = sections[index];
      const mode = card.querySelector(".key-section-mode").value;
      const key = card.querySelector(".key-section-manual")?.value.trim() || "";
      if (!section.explicit && !key && ["key", "sharp", "flat"].includes(mode)) {
        notify(`${section.startLine}～${section.endLine}行のキーを指定または推定してください。`, true);
        return;
      }
      next[index] = { mode, key };
    }
    const keyedOutput = addKeyDirectivesToText(elements.finalOutput.value, sections, next);
    const directivesAdded = keyedOutput !== elements.finalOutput.value;
    if (directivesAdded) {
      elements.output.value = keyedOutput;
      elements.finalOutput.value = keyedOutput;
      lastGeneratedOutput = keyedOutput;
      outputManuallyEdited = true;
      updateCount(elements.output, elements.outputCount);
      updateLineNumbers(elements.output, elements.outputLines);
      updateCount(elements.finalOutput, elements.finalOutputCount);
      updateLineNumbers(elements.finalOutput, elements.finalOutputLines);
    }
    keySectionSettings = directivesAdded ? [] : next;
    persistFeatureSettings();
    renderFinalPreview();
    closeDialog(elements.keySettingsDialog);
    markActivity();
    notify("キー別設定を適用しました。");
  }
  function historyExcerpt(text) {
    const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n")
      .filter((line) => line.trim() && !/^\s*\{(?:title|t|subtitle|st|comment|c|comment_italic|ci|key)\s*:/i.test(line))
      .map((line) => line.replace(/\[[^\[\]\r\n]*\]/g, "").trim())
      .filter(Boolean);
    return lines.slice(0, 2).join("\n") || "本文の入力はありません";
  }
  function savedHistoryText(entry) {
    return typeof entry.historyText === "string" ? entry.historyText : null;
  }
  function historyPreviewText(entry) {
    const savedText = savedHistoryText(entry);
    if (savedText !== null) return savedText;
    const state = entry.settings || {};
    const converterCandidate = { ...CBFSettings.defaults(), ...(state.converter || {}) };
    const validated = CBFSettings.validate(converterCandidate);
    const converterSettings = validated.valid ? validated.values : CBFSettings.defaults();
    const rowCorrections = String(entry.correctionText || "").split(/\r\n|\r|\n/);
    const converted = CBFConverter.convertChordText(String(entry.inputText || ""), converterSettings, rowCorrections);
    const adopted = CBFConverter.restoreSourceAdoptedLines
      ? CBFConverter.restoreSourceAdoptedLines(converted.output, String(entry.inputText || ""), entry.rowAdoptionModes || [])
      : converted.output;
    return CBFOutputOverrides.apply(adopted, entry.sourceLineIds || [], entry.outputOverrides || {});
  }
  function restoreHistoryWorkState(entry) {
    if (entry.editorOnly) entry = { ...entry, inputText: entry.historyText, committedOutputText: entry.historyText };
    restoreSnapshot(entry);
    const savedText = savedHistoryText(entry);
    if (savedText !== null) {
      const generatedLines = elements.output.value.split(/\r\n|\r|\n/);
      const restoredText = savedText;
      const restoredLines = restoredText.split(/\r\n|\r|\n/);
      const lineMapping = CBFConverter.alignLineIndices(generatedLines, restoredLines);
      manualOutputLines = new Set();
      restoredLines.forEach((line, index) => {
        const generatedIndex = lineMapping[index];
        if (generatedIndex < 0 || line !== generatedLines[generatedIndex]) manualOutputLines.add(index);
      });
      if (!entry.outputOverrides) {
        outputOverrides = CBFOutputOverrides.capture(
          lastGeneratedOutput,
          restoredText,
          sourceLineIds,
          CBFConverter.alignLineIndices
        );
        syncManualOutputLinesFromOverrides();
        persistOutputLayer();
      }
      elements.output.value = restoredText;
      elements.finalOutput.value = restoredText;
      outputManuallyEdited = manualOutputLines.size > 0;
      resetOutputAddedOffsets();
      updateEditorHighlight(elements.output);
      updateEditorHighlight(elements.finalOutput);
      renderFinalPreview();
      updateCount(elements.output, elements.outputCount);
      updateLineNumbers(elements.output, elements.outputLines);
      updateCount(elements.finalOutput, elements.finalOutputCount);
      updateLineNumbers(elements.finalOutput, elements.finalOutputLines);
      updateCorrectionModes();
    }
    elements.input.focus();
  }
  function clearHistoryPreview() {
    selectedHistoryEntry = null;
    elements.historyPreviewTitle.textContent = "履歴を選択してください";
    elements.historyPreviewDate.textContent = "一覧をクリックすると、ここに全体プレビューを表示します。";
    elements.historyRestore.disabled = true;
    elements.historyPreviewTabs.hidden = false;
    elements.historyTextPreview.textContent = "";
    elements.historyTextPreview.hidden = true;
    elements.historyPreview.hidden = false;
    elements.historyPreview.classList.remove("bars-through");
    elements.historyPreview.innerHTML = '<p class="history-preview-empty">履歴を選択すると、譜面全体を確認できます。</p>';
    setHistoryPreviewMode(historyPreviewMode);
  }
  function setHistoryPreviewMode(mode) {
    historyPreviewMode = ["input", "output", "score"].includes(mode) ? mode : "score";
    elements.historyPreviewTabs.querySelectorAll("[data-history-preview-mode]").forEach((button) => {
      button.setAttribute("aria-selected", String(button.dataset.historyPreviewMode === historyPreviewMode));
    });
    const showText = historyPreviewMode !== "score";
    elements.historyTextPreview.hidden = !showText;
    elements.historyPreview.hidden = showText;
    if (!selectedHistoryEntry) return;
    if (historyPreviewMode === "input") {
      elements.historyTextPreview.innerHTML = colorizeText(String(selectedHistoryEntry.inputText || ""));
    } else if (historyPreviewMode === "output") {
      elements.historyTextPreview.innerHTML = colorizeText(historyPreviewText(selectedHistoryEntry));
    } else if (window.ChordWikiPreview) {
      window.ChordWikiPreview.renderInto(elements.historyPreview, historyPreviewText(selectedHistoryEntry));
    }
  }
  function showHistoryPreview(entry, selectedButton) {
    selectedHistoryEntry = entry;
    elements.historyList.querySelectorAll(".history-item").forEach((button) => {
      const selected = button === selectedButton;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    elements.historyPreviewTitle.textContent = entry.title;
    elements.historyPreviewDate.textContent = formatSavedAt(entry.savedAt);
    elements.historyRestore.disabled = false;
    elements.historyPreviewTabs.hidden = false;
    elements.historyPreview.classList.toggle("bars-through", Boolean(entry.settings?.finalBarsThrough));
    setHistoryPreviewMode(historyPreviewMode);
  }
  const DAMAGED_SOURCE_LABELS = {
    [CBFHistoryStore.HISTORY_KEY]: "使用履歴",
    [CBFHistoryStore.CRASH_KEY]: "自動復元データ"
  };
  function damagedSourceLabel(item) {
    if (item.kind === "editorUndated") return "リアルタイム編集の版（日時不明）";
    return DAMAGED_SOURCE_LABELS[item.source] || "不明な保存データ";
  }
  function damagedCandidateText(candidate) {
    return candidate.inputText ?? candidate.historyText ?? candidate.committedOutputText ?? "";
  }
  // localStorage keeps text as UTF-16, two bytes per character.
  const storedKilobytes = (characters) => Math.max(1, Math.ceil(characters * 2 / 1024));
  function showDamagedPreview(item, candidate) {
    selectedHistoryEntry = null;
    elements.historyList.querySelectorAll(".history-item").forEach((button) => {
      button.classList.remove("selected");
      button.setAttribute("aria-pressed", "false");
    });
    elements.historyPreviewTitle.textContent = `読めなかった保存データ（${damagedSourceLabel(item)}）`;
    elements.historyPreviewDate.textContent = [
      item.setAsideAt ? `別に残した日時：${formatSavedAt(item.setAsideAt)}` : "",
      candidate?.originalSavedAt ? `元の保存日時：${formatSavedAt(candidate.originalSavedAt)}` : "",
      candidate ? "使用履歴へ追加すると、内容を確認してから「保存時の状態を復元」で戻せます。" : "本文を取り出せないため、残っている原文だけを表示しています。"
    ].filter(Boolean).join("　");
    elements.historyRestore.disabled = true;
    elements.historyPreviewTabs.hidden = true;
    elements.historyPreview.hidden = true;
    elements.historyTextPreview.hidden = false;
    elements.historyTextPreview.textContent = candidate ? damagedCandidateText(candidate) : String(item.raw ?? "");
  }
  function restoreDamagedItem(item, index) {
    let result;
    try {
      result = historyStore.restoreFromQuarantine(item.key, index);
    } catch (_error) {
      notify("使用履歴へ追加できませんでした。ブラウザの保存容量を確認してください。", true);
      return;
    }
    if (!result.saved) {
      notify("同じ内容の使用履歴がすでにあります。");
      return;
    }
    renderHistoryList();
    const id = result.entry?.id;
    const added = [...elements.historyList.querySelectorAll(".history-item")]
      .find((button) => id ? button.dataset.historyId === id : true);
    if (added) added.click();
    notifySaved("読めなかった保存データの本文を、新しい使用履歴として追加しました。内容を確認してから復元できます。", false, 4000);
  }
  function deleteDamagedItem(item) {
    if (!window.confirm("この読めなかった保存データを削除します。削除すると元に戻せません。よろしいですか？")) return;
    try {
      historyStore.deleteQuarantine(item.key);
    } catch (error) {
      notify(error?.message || "削除できませんでした。", true);
      return;
    }
    renderHistoryList();
    notify("読めなかった保存データを1件削除しました。");
  }
  function renderDamagedSection() {
    const items = historyStore.listQuarantine();
    if (!items.length) return;
    const section = document.createElement("details");
    section.className = "history-damaged";
    section.id = "history-damaged";
    const summary = document.createElement("summary");
    const totalCharacters = items.reduce((sum, item) => sum + (item.size || 0), 0);
    summary.textContent = `読めなかった保存データ（${items.length}件・約${storedKilobytes(totalCharacters)} KB）`;
    const note = document.createElement("p");
    note.className = "history-damaged-note";
    note.textContent = "壊れていて読めなかった保存データです。自動では削除しません。本文が取り出せるものは、新しい使用履歴として追加できます。作業中の内容は変わりません。";
    section.append(summary, note);
    items.forEach((item) => {
      const row = document.createElement("div");
      row.className = "history-damaged-item";
      row.dataset.quarantineKey = item.key;
      const meta = document.createElement("p");
      meta.className = "history-damaged-meta";
      meta.textContent = [
        damagedSourceLabel(item),
        item.setAsideAt ? formatSavedAt(item.setAsideAt) : "",
        `約${storedKilobytes(item.size || 0)} KB`
      ].filter(Boolean).join("・");
      row.append(meta);
      const candidates = item.candidates.length ? item.candidates : [null];
      candidates.forEach((candidate, index) => {
        const line = document.createElement("div");
        line.className = "history-damaged-candidate";
        const excerpt = document.createElement("span");
        excerpt.className = "history-excerpt";
        excerpt.textContent = candidate ? historyExcerpt(damagedCandidateText(candidate)) : "本文を取り出せません（原文のみ）";
        const view = document.createElement("button");
        view.type = "button";
        view.className = "history-secondary-button";
        view.dataset.damagedAction = "view";
        view.textContent = "内容を確認";
        view.addEventListener("click", () => showDamagedPreview(item, candidate));
        line.append(excerpt, view);
        if (candidate) {
          const add = document.createElement("button");
          add.type = "button";
          add.className = "history-secondary-button";
          add.dataset.damagedAction = "restore";
          add.textContent = "使用履歴へ追加";
          add.addEventListener("click", () => restoreDamagedItem(item, index));
          line.append(add);
        }
        row.append(line);
      });
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "history-delete-button history-damaged-delete";
      remove.dataset.damagedAction = "delete";
      remove.textContent = "削除";
      remove.addEventListener("click", () => deleteDamagedItem(item));
      row.append(remove);
      section.append(row);
    });
    elements.historyList.prepend(section);
  }
  function renderHistoryList() {
    elements.historyList.textContent = "";
    clearHistoryPreview();
    const entries = historyStore.list();
    elements.historyDeleteAll.disabled = entries.length === 0;
    // After list(), which may have just moved damaged data aside.
    renderDamagedSection();
    if (!entries.length) {
      const empty = document.createElement("p");
      empty.className = "history-empty";
      empty.textContent = "保存された使用履歴はありません。";
      elements.historyList.append(empty);
      return;
    }
    const counts = new Map();
    const archive = document.createElement("details");
    const summary = document.createElement("summary");
    archive.append(summary);
    let archived = 0;
    entries.forEach((entry) => {
      const song = entry.editorSong || (entry.editorOnly
        ? "title:" + (CBFHistoryStore.titleValueFromText(entry.historyText) || "無題") : null);
      const count = song ? (counts.get(song) || 0) + 1 : 0;
      if (song) counts.set(song, count);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "history-item";
      const date = document.createElement("span");
      date.className = "history-date";
      date.textContent = formatSavedAt(entry.savedAt);
      const title = document.createElement("span");
      title.className = "history-title";
      title.textContent = entry.title;
      const excerpt = document.createElement("span");
      excerpt.className = "history-excerpt";
      excerpt.textContent = historyExcerpt(historyPreviewText(entry));
      button.setAttribute("aria-pressed", "false");
      if (entry.id) button.dataset.historyId = entry.id;
      button.append(date, title, excerpt);
      button.addEventListener("click", () => showHistoryPreview(entry, button));
      if (count > 100) {
        archived++;
        archive.append(button);
      } else elements.historyList.append(button);
    });
    if (archived) {
      summary.textContent = `退避した履歴（${archived}件）`;
      elements.historyList.append(archive);
    }
  }
  async function writeClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    const helper = document.createElement("textarea");
    helper.value = text; helper.style.position = "fixed"; helper.style.opacity = "0";
    document.body.append(helper); helper.select();
    const ok = document.execCommand("copy"); helper.remove();
    if (!ok) throw new Error("copy failed");
  }
  async function readClipboard() {
    if (navigator.clipboard?.readText) return navigator.clipboard.readText();
    throw new Error("clipboard read unavailable");
  }
  const pasteScrollEditors = [elements.correction, elements.input, elements.output, elements.finalOutput, elements.committedOutput];
  function captureEditorScrollPositions() {
    return pasteScrollEditors.map((editor) => ({ editor, top: editor.scrollTop, left: editor.scrollLeft }));
  }
  function restoreEditorScrollPositions(positions) {
    restoringPasteScroll = true;
    // Browsers reveal the new caret after the paste event. Restore the viewport
    // after that native movement and after the input/highlight handlers finish.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      positions.forEach(({ editor, top, left }) => {
        editor.scrollTop = top;
        editor.scrollLeft = left;
        const gutter = gutterByEditor.get(editor);
        if (gutter) gutter.scrollTop = top;
        if (editor === elements.correction) syncCorrectionModeScroll(top);
        syncHighlightScroll(editor);
      });
      requestAnimationFrame(() => { restoringPasteScroll = false; });
    }));
  }
  function preserveEditorScrollOnPaste() {
    restoreEditorScrollPositions(captureEditorScrollPositions());
  }
  pasteScrollEditors.forEach((editor) => editor.addEventListener("paste", preserveEditorScrollOnPaste));
  function currentFileSnapshot() {
    const snapshot = collectHistorySnapshot();
    snapshot.title = CBFHistoryStore.titleFromText(snapshot.inputText, Date.now());
    return snapshot;
  }
  function safeFileBaseName(name, fallback) {
    const title = CBFBackupData.titleForFileName(name);
    return String(title || fallback).replace(/[\\/:*?"<>|]/g, "_").slice(0, 80) || fallback;
  }
  function downloadBackup(snapshot) {
    const backup = CBFBackupData.create(snapshot);
    const blob = new Blob([`${JSON.stringify(backup, null, 2)}\n`], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${CBFBackupData.dateForFileName()}_${safeFileBaseName(snapshot.title, "backup")}.backup.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
  async function importBackupFile(file) {
    if (!file) return null;
    if (file.size > 20 * 1024 * 1024) throw new Error("20MBを超えるファイルは読み込めません。");
    return CBFBackupData.toSnapshot(CBFBackupData.parse(await file.text()));
  }
  function convert({ refreshCorrections = false, preserveUserEdits = false, changedLineIndices = null, sourceChangedLineIndices = null, suppressMeasureCapacityWarning = false, settle = false } = {}) {
    const settings = validatedSettings();
    if (!settings.valid) {
      updateMeasureCapacityWarning();
      renderSupport("設定に範囲外または数値以外の項目があります。");
      return;
    }
    if (!elements.input.value) {
      updateMeasureCapacityWarning();
      convertedOutput = "";
      inferenceFallbackCorrectionLines = [];
      correctionDisplayStates = [];
      elements.correction.value = "";
      correctionSlotCounts = [];
      authoredWhiteNoteCounts = [];
      resetCorrectionHistory();
      outputManuallyEdited = false;
      manualOutputLines.clear();
      sourceLineIds = [];
      outputOverrides = {};
      rowCheckIndices = new Set();
      lastGeneratedOutput = "";
      persistOutputLayer();
      rowAdoptionModes = [];
      persistRowAdoptionModes();
      lastConvertedInputLines = [""];
      updateRenderedOutputs(true);
      elements.correctionCount.textContent = `${lineCount(elements.correction.value)}行`;
      updateLineNumbers(elements.correction, elements.correctionLines);
      updateCorrectionModes();
      localStorage.setItem(CORRECTION_STORAGE_KEY, elements.correction.value);
      renderSupport("入力内容はリアルタイムで右側へ反映されます。");
      return;
    }
    if (suppressMeasureCapacityWarning) {
      elements.measureCapacityWarning.hidden = true;
      elements.measureCapacityWarningText.textContent = "";
      syncResultRowAlignment();
    } else {
      updateMeasureCapacityWarning(settings.values);
    }
    const sourceChanged = new Set(sourceChangedLineIndices || []);
    const currentInputLines = elements.input.value.split(/\r\n|\r|\n/);
    const currentCorrectionLines = elements.correction.value.split(/\r\n|\r|\n/);
    const rowCorrections = refreshCorrections
      ? []
      : currentCorrectionLines.map((line, index) => {
        const musicStructureChanged = sourceChanged.has(index)
          && !CBFConverter.sameMusicStructure(lastConvertedInputLines[index] || "", currentInputLines[index] || "");
        if (musicStructureChanged && rowAdoptionModes[index] !== "source") return "";
        const previousAppliedCorrection = (lastAppliedCorrectionLines[index] || "").trim();
        if (line === (inferenceFallbackCorrectionLines[index] || "")
          && (!previousAppliedCorrection || line === previousAppliedCorrection)) return "";
        return line;
      });
    const manualSources = [];
    const previousCorrections = [...lastAppliedCorrectionLines];
    const result = CBFConverter.convertChordText(elements.input.value, settings.values, rowCorrections, manualSources, previousCorrections, rowAdoptionModes);
    convertedOutput = result.output;
    correctionDisplayStates = result.correctionStates || [];
    rowCheckIndices = new Set((result.correctionErrors || []).map(({ line }) => line - 1));
    inferenceFallbackCorrectionLines = String(result.automaticCorrections || result.corrections).split(/\r\n|\r|\n/);
    syncManualOutputLinesFromOverrides();
    if (refreshCorrections || sourceChanged.size) {
      elements.correction.value = result.corrections;
      if (refreshCorrections) resetCorrectionHistory();
      else {
        correctionHistoryValue = elements.correction.value;
        updateCorrectionHistoryButtons();
      }
    }
    correctionSlotCounts = result.correctionSlotCounts;
    authoredWhiteNoteCounts = result.authoredWhiteNoteCounts;
    localStorage.setItem(CORRECTION_STORAGE_KEY, elements.correction.value);
    updateRenderedOutputs(true, changedLineIndices);
    lastAppliedCorrectionLines = String(result.appliedCorrections || result.corrections).split(/\r\n|\r|\n/);
    lastConvertedInputLines = elements.input.value.split(/\r\n|\r|\n/);
    elements.correctionCount.textContent = `${lineCount(elements.correction.value)}行`;
    updateLineNumbers(elements.correction, elements.correctionLines);
    updateCorrectionModes();
    if (settle) settleSupport(result.warnings, result.correctionErrors || []);
    else renderSupport(result.warnings, result.correctionErrors || []);
  }
  function scheduleConversion(refreshCorrections = false, changedLineIndices = null, sourceChangedLineIndices = null) {
    clearTimeout(supportTimer);
    pendingCorrectionRefresh ||= refreshCorrections;
    if (changedLineIndices) changedLineIndices.forEach((lineIndex) => pendingCorrectionLineIndices.add(lineIndex));
    if (sourceChangedLineIndices) sourceChangedLineIndices.forEach((lineIndex) => pendingSourceLineIndices.add(lineIndex));
    clearTimeout(conversionTimer);
    conversionTimer = setTimeout(() => {
      const refresh = pendingCorrectionRefresh;
      const sourceChanged = refresh ? null : new Set(pendingSourceLineIndices);
      const changed = refresh ? null : new Set([...pendingCorrectionLineIndices, ...pendingSourceLineIndices]);
      pendingCorrectionRefresh = false;
      pendingCorrectionLineIndices.clear();
      pendingSourceLineIndices.clear();
      convert({
        refreshCorrections: refresh,
        preserveUserEdits: !refresh,
        changedLineIndices: changed?.size ? changed : null,
        sourceChangedLineIndices: sourceChanged?.size ? sourceChanged : null,
        settle: true
      });
    }, 100);
  }

  function schedulePrioritySettingConversion() {
    clearTimeout(conversionTimer);
    pendingCorrectionRefresh = false;
    pendingCorrectionLineIndices.clear();
    pendingSourceLineIndices.clear();
    conversionTimer = setTimeout(() => {
      const inputLineCount = elements.input.value ? elements.input.value.split(/\r\n|\r|\n/).length : 0;
      const changed = new Set();
      for (let index = 0; index < inputLineCount; index += 1) {
        if (!manualOutputLines.has(index)) changed.add(index);
      }
      if (changed.size) convert({ preserveUserEdits: true, changedLineIndices: changed, settle: true });
      else validatedSettings();
    }, 100);
  }

  elements.settingsBody.addEventListener("input", (event) => {
    if (event.target.id === "setting-hyphenUnit" && removalLinked) {
      elements.removalTargets.value = defaultRemovalTargets(rawSettings());
      localStorage.setItem(REMOVAL_STORAGE_KEY, elements.removalTargets.value);
    }
    if (["setting-hyphenSpacing", "setting-shortFractionPrepose", "setting-longBeatLyricPlacement", "setting-showContinuationChord"].includes(event.target.id)) schedulePrioritySettingConversion();
    else scheduleConversion(true);
    markActivity();
  });
  CBFNumericEntry.attach(elements.settingsBody);
  elements.settingsBody.addEventListener("change", (event) => {
    if (event.target.matches("#settings-grid select, #settings-advanced-grid select")) event.target.dispatchEvent(new Event("input", { bubbles: true }));
  });
  document.addEventListener("click", (event) => {
    const button = event.target.closest?.(".setting-help-button");
    if (!button) return;
    event.stopPropagation();
    toggleContextHelp(button);
  });
  elements.settingsBody.addEventListener("click", (event) => {
    const button = event.target.closest("[data-setting-cycle]");
    if (!button) return;
    const definition = CBFSettings.definitions.find((item) => item.key === button.dataset.settingKey);
    if (!definition) return;
    const input = $(`#setting-${definition.key}`);
    const direction = Number(button.dataset.settingCycle);
    if (definition.choices) {
      const nextIndex = Math.max(0, Math.min(input.options.length - 1, input.selectedIndex + direction));
      if (nextIndex === input.selectedIndex) return;
      input.selectedIndex = nextIndex;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.focus();
      return;
    }
    const candidates = recommendedValues().filter((value) => value >= definition.min && value <= definition.max);
    const current = Number(input.value);
    const next = direction > 0
      ? candidates.find((value) => !Number.isFinite(current) || value > current)
      : [...candidates].reverse().find((value) => !Number.isFinite(current) || value < current);
    if (next === undefined) return;
    input.value = String(next);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
  });
  elements.settingsProfilePicker?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-settings-profile]");
    if (!button || button.dataset.settingsProfile === CBFSettings.activeProfile()) return;
    switchSettingsProfile(button.dataset.settingsProfile);
  });
  function commitCustomProfileName() {
    const value = elements.customProfileName.value.trim();
    if (value) localStorage.setItem(CUSTOM_PROFILE_NAME_STORAGE_KEY, value);
    else localStorage.removeItem(CUSTOM_PROFILE_NAME_STORAGE_KEY);
    updateSettingsProfileUI();
    markActivity();
    notify("カスタム名を反映しました。");
  }
  elements.customProfileName.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    commitCustomProfileName();
  });
  elements.theme.addEventListener("change", () => { applyTheme(elements.theme.value); publishScoreWindow(); markActivity(); });
  elements.fontSelect.addEventListener("change", () => { applyEditorFont(elements.fontSelect.value); updateFontCycleButtons(); publishScoreWindow(); markActivity(); });
  $("#font-previous").addEventListener("click", () => { cycleEditorFont(-1); publishScoreWindow(); markActivity(); });
  $("#font-next").addEventListener("click", () => { cycleEditorFont(1); publishScoreWindow(); markActivity(); });
  elements.fontSizeValue.addEventListener("input", () => { applyEditorFontSize(elements.fontSizeValue.value); publishScoreWindow(); markActivity(); });
  elements.scrollSync.addEventListener("change", () => {
    scrollSyncEnabled = elements.scrollSync.checked;
    localStorage.setItem(SCROLL_SYNC_STORAGE_KEY, String(scrollSyncEnabled));
    publishScoreWindow();
    markActivity();
  });
  elements.addedBackground.addEventListener("change", () => {
    localStorage.setItem(ADDED_BACKGROUND_STORAGE_KEY, String(elements.addedBackground.checked));
    updateEditorHighlight(elements.output);
    markActivity();
  });
  elements.plainEditBars.addEventListener("change", () => { persistFeatureSettings(); updateRenderedOutputs(); markActivity(); });
  elements.finalBarsThrough.addEventListener("change", () => { persistFeatureSettings(); renderFinalPreview(); markActivity(); });
  function refreshGlobalKeySettings() {
    persistFeatureSettings();
    renderFinalPreview();
    if (elements.keySettingsDialog.open) renderKeySettingsPreview();
    markActivity();
  }
  elements.previewTranspose.addEventListener("change", () => { syncPreviewControlMirrors(); updatePreviewTransposeButtons(); refreshGlobalKeySettings(); });
  elements.previewTransposeMain.addEventListener("change", () => {
    elements.previewTranspose.value = elements.previewTransposeMain.value;
    elements.previewTranspose.dispatchEvent(new Event("change", { bubbles: true }));
  });
  elements.previewTransposeDown.addEventListener("click", () => stepPreviewTranspose(-1, elements.previewTransposeDown));
  elements.previewTransposeUp.addEventListener("click", () => stepPreviewTranspose(1, elements.previewTransposeUp));
  elements.previewTransposeMainDown.addEventListener("click", () => stepPreviewTranspose(-1, elements.previewTransposeMainDown));
  elements.previewTransposeMainUp.addEventListener("click", () => stepPreviewTranspose(1, elements.previewTransposeMainUp));
  elements.previewSpelling.addEventListener("change", () => { syncPreviewControlMirrors(); refreshGlobalKeySettings(); });
  elements.previewSpellingMain.addEventListener("change", () => {
    elements.previewSpelling.value = elements.previewSpellingMain.value;
    elements.previewSpelling.dispatchEvent(new Event("change", { bubbles: true }));
  });
  elements.previewTheoretical.addEventListener("change", refreshGlobalKeySettings);
  function applyScoreWindowControls(payload) {
    if (!payload || payload.source !== "score-window") return;
    elements.previewTranspose.value = String(Math.max(window.ChordWikiTranspose.transposeMin, Math.min(window.ChordWikiTranspose.transposeMax, Number(payload.transpose) || 0)));
    elements.previewSpelling.value = ["preserve", "sharp", "flat"].includes(payload.spelling) ? payload.spelling : "preserve";
    syncPreviewControlMirrors();
    updatePreviewTransposeButtons();
    elements.previewTheoretical.checked = Boolean(payload.theoretical);
    if (Array.isArray(payload.keySections)) keySectionSettings = payload.keySections;
    elements.finalBarsThrough.checked = Boolean(payload.barsThrough);
    persistFeatureSettings();
    renderFinalPreview();
  }
  if (scorePreviewChannel) {
    scorePreviewChannel.addEventListener("message", (event) => {
      if (event.data?.type === "score-controls") applyScoreWindowControls(event.data.payload);
      if (event.data?.type === "committed-text") {
        if (typeof event.data.baseText !== "string" || event.data.baseText !== elements.committedOutput.value) return;
        const text = String(event.data.text || "");
        if (text === elements.committedOutput.value) return;
        elements.committedOutput.value = text;
        localStorage.setItem(COMMITTED_OUTPUT_STORAGE_KEY, text);
        updateCount(elements.committedOutput, elements.committedOutputCount);
        updateLineNumbers(elements.committedOutput, elements.committedOutputLines);
        publishScoreWindow();
      }
    });
  }
  window.addEventListener("storage", (event) => {
    if (event.key !== SCORE_WINDOW_STATE_KEY || !event.newValue) return;
    try { applyScoreWindowControls(JSON.parse(event.newValue)); } catch (_error) { /* ignore invalid cross-window data */ }
  });
  window.addEventListener("message", (event) => {
    const sameOrigin = event.origin === window.location.origin
      || (event.origin === "null" && window.location.origin === "null");
    if (!sameOrigin || !event.data) return;
    if (event.data.type === "score-controls") {
      applyScoreWindowControls(event.data.payload);
      return;
    }
    if (event.data.type === "committed-text") {
      if (typeof event.data.baseText !== "string" || event.data.baseText !== elements.committedOutput.value) return;
      const text = String(event.data.text || "");
      if (text !== elements.committedOutput.value) {
        elements.committedOutput.value = text;
        localStorage.setItem(COMMITTED_OUTPUT_STORAGE_KEY, text);
        updateCount(elements.committedOutput, elements.committedOutputCount);
        updateLineNumbers(elements.committedOutput, elements.committedOutputLines);
        publishScoreWindow();
      }
      return;
    }
    if (event.data.type !== "score-request" || !event.source) return;
    const targetOrigin = event.origin === "null" ? "*" : event.origin;
    event.source.postMessage({ type: "score-state", payload: scoreWindowBridge.current(scoreWindowPayload()) }, targetOrigin);
  });
  elements.openScoreWindow?.addEventListener("click", () => {
    publishScoreWindow();
  });
  window.addEventListener("focus", publishScoreWindow);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) publishScoreWindow();
  });
  $("#help-open").addEventListener("click", () => {
    if (typeof elements.helpDialog.showModal === "function") elements.helpDialog.showModal();
    else elements.helpDialog.setAttribute("open", "");
  });
  $("#help-close").addEventListener("click", () => elements.helpDialog.close());
  elements.helpDialog.addEventListener("click", (event) => {
    if (event.target === elements.helpDialog) elements.helpDialog.close();
  });
  $("#history-save").addEventListener("click", () => saveCurrentHistory(true));
  // Open first: listing may move damaged data aside, and its notice must appear above the dialog.
  $("#history-open").addEventListener("click", () => { showDialog(elements.historyDialog); renderHistoryList(); });
  $("#preview-key-settings").addEventListener("click", () => { renderKeySectionSettings(); showDialog(elements.keySettingsDialog); });
  $("#key-settings-close").addEventListener("click", () => closeDialog(elements.keySettingsDialog));
  $("#key-settings-apply").addEventListener("click", applyKeySectionSettings);
  $("#key-settings-reset").addEventListener("click", () => {
    if (!window.confirm("すべてのキー別設定をクリアします。よろしいですか？")) return;
    keySectionSettings = [];
    persistFeatureSettings();
    renderKeySectionSettings();
    renderFinalPreview();
  });
  elements.keySettingsDialog.addEventListener("click", (event) => { if (event.target === elements.keySettingsDialog) closeDialog(elements.keySettingsDialog); });
  elements.keySettingsPreview.addEventListener("scroll", syncKeySectionLink, { passive: true });
  elements.keySettingsList.addEventListener("click", (event) => {
    const card = event.target.closest(".key-section-card");
    if (!card) return;
    if (!event.target.closest("select, input, button")) {
      const target = keyPreviewTargets.find((candidate) => candidate.index === Number(card.dataset.sectionIndex));
      if (target) {
        elements.keySettingsPreview.scrollTo({ top: Math.max(0, target.element.offsetTop - 18), behavior: "smooth" });
        setActiveKeySection(Number(card.dataset.sectionIndex));
      }
    }
    if (event.target.closest(".key-estimate")) {
      const sections = window.ChordWikiTranspose.analyzeKeySections(elements.finalOutput.value);
      const candidates = window.ChordWikiTranspose.estimateKeys(keySectionSource(sections[Number(card.dataset.sectionIndex)]), 3);
      const target = card.querySelector(".key-estimate-candidates");
      target.innerHTML = candidates.length ? candidates.map((candidate) => `<button type="button" data-estimate-key="${escapeHtml(candidate.key)}">${escapeHtml(candidate.label)}で使う（${candidate.confidence}）</button>`).join("") : "コードから候補を推定できませんでした";
      return;
    }
    const candidate = event.target.closest("[data-estimate-key]");
    if (candidate) {
      card.querySelector(".key-section-manual").value = candidate.dataset.estimateKey;
      card.querySelector(".key-section-mode").value = "key";
      renderKeySettingsPreview();
    }
  });
  elements.keySettingsList.addEventListener("input", renderKeySettingsPreview);
  elements.keySettingsList.addEventListener("change", renderKeySettingsPreview);
  const headerNotice = $(".header-notice");
  document.addEventListener("click", (event) => {
    if (headerNotice?.open && !headerNotice.contains(event.target)) headerNotice.open = false;
  });
  $("#history-close").addEventListener("click", () => closeDialog(elements.historyDialog));
  elements.historyDialog.addEventListener("click", (event) => { if (event.target === elements.historyDialog) closeDialog(elements.historyDialog); });
  elements.historyPreviewTabs.addEventListener("click", (event) => {
    const button = event.target.closest("[data-history-preview-mode]");
    if (button) setHistoryPreviewMode(button.dataset.historyPreviewMode);
  });
  elements.historyRestore.addEventListener("click", () => {
    if (!selectedHistoryEntry) return;
    const currentSnapshot = collectSnapshot();
    const differs = currentSnapshot.inputText !== String(selectedHistoryEntry.inputText || "")
      || currentSnapshot.correctionText !== String(selectedHistoryEntry.correctionText || "")
      || currentSnapshot.committedOutputText !== String(selectedHistoryEntry.committedOutputText || "")
      || elements.output.value !== historyPreviewText(selectedHistoryEntry)
      || JSON.stringify(currentSnapshot.rowAdoptionModes) !== JSON.stringify(selectedHistoryEntry.rowAdoptionModes || [])
      || JSON.stringify(currentSnapshot.settings) !== JSON.stringify(selectedHistoryEntry.settings || {});
    if (differs && (elements.input.value.trim() || elements.output.value.trim())
        && !window.confirm("現在の作業内容と設定を、履歴を保存した時の状態で上書きします。よろしいですか？")) return;
    restoreHistoryWorkState(selectedHistoryEntry);
    closeDialog(elements.historyDialog);
    notify("履歴を保存した時の作業状態を復元しました。");
  });
  elements.historyCopyReport.addEventListener("click", async () => {
    try {
      await writeClipboard(CBFIssueReport.create(currentFileSnapshot()));
      notify("不具合報告用テキストをコピーしました。報告先へ貼り付けてください。");
    } catch (error) {
      notify(error?.message || "不具合報告用テキストをコピーできませんでした。", true);
    }
  });
  elements.historyExportBackup.addEventListener("click", () => {
    try {
      downloadBackup(currentFileSnapshot());
      notify("バックアップ用JSONをエクスポートしました。");
    } catch (error) {
      notify(error?.message || "バックアップ用JSONをエクスポートできませんでした。", true);
    }
  });
  elements.historyImportBackup.addEventListener("click", () => elements.historyBackupFile.click());
  elements.historyBackupFile.addEventListener("change", async () => {
    const [file] = elements.historyBackupFile.files || [];
    try {
      const snapshot = await importBackupFile(file);
      if (!snapshot) return;
      const result = historyStore.saveHistory(snapshot);
      renderHistoryList();
      const importedButton = elements.historyList.querySelector(".history-item");
      if (importedButton) importedButton.click();
      notifySaved(result?.refreshed
        ? "同じバックアップを更新し、使用履歴の先頭へ移動しました。"
        : "バックアップを使用履歴へ読み込みました。内容を確認してから復元できます。");
    } catch (error) {
      notify(error?.message || "バックアップ用JSONを読み込めませんでした。", true);
    } finally {
      elements.historyBackupFile.value = "";
    }
  });
  elements.historyDeleteAll.addEventListener("click", () => {
    if (!historyStore.list().length) return;
    if (!window.confirm("保存された使用履歴をすべて削除します。よろしいですか？")) return;
    historyStore.clearHistory();
    renderHistoryList();
    notify("使用履歴を削除しました。");
  });
  $("#insert-input-sample").addEventListener("click", () => {
    if (elements.input.value.trim() && !window.confirm("入力中の内容をサンプルで上書きします。よろしいですか？")) return;
    clearPendingConversion();
    CBFSettings.setActiveProfile("fourFour");
    CBFSettings.save(INITIAL_SETTINGS, "fourFour");
    renderSettings(INITIAL_SETTINGS);
    updateSettingsProfileUI();
    elements.lyricHyphenMode.value = "target";
    elements.removalTargets.value = "4,8";
    removalLinked = false;
    elements.removalLinked.checked = false;
    elements.plainEditBars.checked = false;
    updateLyricHyphenControls();
    localStorage.setItem(REMOVAL_STORAGE_KEY, "4,8");
    persistFeatureSettings();
    elements.input.value = INITIAL_INPUT;
    const sampleLines = elements.input.value.split(/\r\n|\r|\n/);
    sourceLineIds = sampleLines.map(() => createSourceLineId());
    outputOverrides = {};
    lastGeneratedOutput = "";
    outputAddedOffsets.clear();
    persistOutputLayer();
    lastConvertedInputLines = [...sampleLines];
    elements.correction.value = INITIAL_CORRECTION;
    correctionSlotCounts = INITIAL_CORRECTION.split("\n").map((line) => CBFCorrectionInput.groups(line).length);
    authoredWhiteNoteCounts = correctionSlotCounts.map(() => 0);
    rowAdoptionModes = INITIAL_CORRECTION.split("\n").map((line) => line ? "edit" : "");
    correctionDisplayStates = rowAdoptionModes.map((mode) => mode ? "edit" : "none");
    lastAppliedCorrectionLines = [];
    inferenceFallbackCorrectionLines = [];
    manualOutputLines.clear();
    outputManuallyEdited = false;
    persistRowAdoptionModes();
    localStorage.setItem(INPUT_STORAGE_KEY, elements.input.value);
    localStorage.setItem(CORRECTION_STORAGE_KEY, elements.correction.value);
    updateCount(elements.input, elements.inputCount);
    updateLineNumbers(elements.input, elements.inputLines);
    updateLineNumbers(elements.correction, elements.correctionLines);
    resetCorrectionHistory();
    convert({ refreshCorrections: false });
    elements.input.focus();
    markActivity();
    notify("入力サンプルを貼り付けました。");
  });
  $("#add-input-brackets").addEventListener("click", () => {
    if (!elements.input.value) return notify("[]を追加する変換前テキストがありません。", true);
    const result = CBFInputBrackets.addMissingBrackets(elements.input.value);
    if (!result.addedCount) return notify("[]を追加する対象はありませんでした。");
    const selectionStart = elements.input.selectionStart;
    elements.input.setRangeText(result.text, 0, elements.input.value.length, "end");
    elements.input.setSelectionRange(Math.min(selectionStart, elements.input.value.length), Math.min(selectionStart, elements.input.value.length));
    elements.input.dispatchEvent(new Event("input", { bubbles: true }));
    elements.input.focus();
    notify(`${result.addedCount}か所へ[]を追加しました。`);
  });
  let pendingNativeBeatReplacement = null;
  elements.correction.addEventListener("input", (event) => {
    if (pendingNativeBeatReplacement) {
      const pending = pendingNativeBeatReplacement;
      pendingNativeBeatReplacement = null;
      elements.correction.value = pending.value;
      elements.correction.setSelectionRange(pending.start, pending.end);
      [...pending.characters].forEach((character) => replaceActiveCorrectionBeat(character));
      return;
    }
    const insertedBeat = CBFCorrectionInput.singleInsertedBeat(correctionHistoryValue, elements.correction.value);
    if (insertedBeat) {
      const currentBeforeInsertion = elements.correction.value.slice(0, insertedBeat.index);
      const lineIndex = currentBeforeInsertion.split(/\r\n|\r|\n/).length - 1;
      const currentLine = elements.correction.value.split(/\r\n|\r|\n/)[lineIndex] || "";
      const insertedWhiteNotes = Math.max(0, (currentLine.match(/@/g) || []).length - (authoredWhiteNoteCounts[lineIndex] || 0));
      const allowedSlots = (correctionSlotCounts[lineIndex] || 0) + insertedWhiteNotes;
      if (allowedSlots > 0 && CBFCorrectionInput.groups(currentLine).length > allowedSlots) {
        const previousLine = correctionHistoryValue.split(/\r\n|\r|\n/)[lineIndex] || "";
        const lineStart = correctionLineOffset(lineIndex);
        const relativeIndex = insertedBeat.index - lineStart;
        const beats = CBFCorrectionInput.beatCharacters(previousLine);
        let slotIndex = beats.findIndex((beat) => beat.index >= relativeIndex);
        if (slotIndex < 0) slotIndex = Math.max(0, beats.length - 1);
        elements.correction.value = correctionHistoryValue;
        selectCorrectionSlot(lineIndex, slotIndex);
        replaceActiveCorrectionBeat(insertedBeat.character);
        return;
      }
    }
    const nativeCharacters = CBFCorrectionInput.normalizeBeatInputSequence(event.data);
    const nativeSymbols = CBFCorrectionInput.normalizeBoundarySymbolSequence(event.data);
    if (
      nativeCharacters
      && ["insertText", "insertCompositionText"].includes(event.inputType)
      && correctionHistoryValue !== elements.correction.value
    ) {
      elements.correction.value = correctionHistoryValue;
      selectCorrectionSlot(
        linkedLineIndex >= 0 ? linkedLineIndex : 0,
        linkedSlotIndex >= 0 ? linkedSlotIndex : 0
      );
      [...nativeCharacters].forEach((character) => replaceActiveCorrectionBeat(character));
      return;
    }
    if (
      nativeSymbols
      && ["insertText", "insertCompositionText"].includes(event.inputType)
      && correctionHistoryValue !== elements.correction.value
    ) {
      elements.correction.value = correctionHistoryValue;
      [...nativeSymbols].forEach((symbol) => {
        const value = elements.correction.value;
        const offset = Math.max(0, Math.min(value.length, correctionSymbolOffset));
        const lineStart = Math.max(value.lastIndexOf("\n", offset - 1), value.lastIndexOf("\r", offset - 1)) + 1;
        const nextLf = value.indexOf("\n", offset);
        const nextCr = value.indexOf("\r", offset);
        const lineEndCandidates = [nextLf, nextCr].filter((position) => position >= 0);
        const lineEnd = lineEndCandidates.length ? Math.min(...lineEndCandidates) : value.length;
        applyBoundarySymbol(symbol, value, lineStart, lineEnd);
      });
      return;
    }
    if (
      event.data
      && ["insertText", "insertCompositionText"].includes(event.inputType)
      && !nativeCharacters
      && !nativeSymbols
      && correctionHistoryValue !== elements.correction.value
    ) {
      elements.correction.value = correctionHistoryValue;
      selectCorrectionSlot(
        linkedLineIndex >= 0 ? linkedLineIndex : 0,
        linkedSlotIndex >= 0 ? linkedSlotIndex : 0
      );
      const fullWidth = CBFCorrectionInput.fullWidthCharacters(event.data);
      notify(
        fullWidth
          ? `行修正で使えない全角文字「${fullWidth}」は入力できません。半角で入力してください。`
          : "行修正で使えない文字は入力できません。",
        true
      );
      return;
    }
    const caret = elements.correction.selectionStart;
    const previousCorrectionLines = correctionHistoryValue.split(/\r\n|\r|\n/);
    const normalized = elements.correction.value.split(/\r\n|\r|\n/).map((line, index) => {
      const baseLimit = correctionSlotCounts[index] || 0;
      const authoredWhiteNotes = authoredWhiteNoteCounts[index] || 0;
      return CBFCorrectionInput.normalizeLine(line, baseLimit, authoredWhiteNotes);
    }).join("\n");
    if (normalized !== elements.correction.value) {
      elements.correction.value = normalized;
      elements.correction.setSelectionRange(Math.min(caret, normalized.length), Math.min(caret, normalized.length));
      notify("行修正で使えない文字を取り除きました。", true);
    }
    recordCorrectionHistory();
    elements.correctionCount.textContent = `${lineCount(elements.correction.value)}行`;
    updateLineNumbers(elements.correction, elements.correctionLines);
    localStorage.setItem(CORRECTION_STORAGE_KEY, elements.correction.value);
    const correctionLines = elements.correction.value.split(/\r\n|\r|\n/);
    const changedLineIndices = new Set();
    const count = Math.max(correctionLines.length, lastAppliedCorrectionLines.length);
    for (let index = 0; index < count; index += 1) {
      if ((correctionLines[index] || "") !== (lastAppliedCorrectionLines[index] || "")) changedLineIndices.add(index);
    }
    correctionLines.forEach((line, index) => {
      if (line !== (previousCorrectionLines[index] || "") && correctionSlotCounts[index] > 0) {
        rowAdoptionModes[index] = "edit";
      }
    });
    persistRowAdoptionModes();
    updateCorrectionModes();
    scheduleConversion(false, changedLineIndices);
    updateActivePosition(elements.correction, elements.correctionLines, true, "input");
    markActivity();
  });
  function replaceCorrectionText(start, end, replacement, caret) {
    elements.correction.setRangeText(replacement, start, end, "end");
    elements.correction.setSelectionRange(caret, caret);
    elements.correction.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function applyBoundarySymbol(key, value, lineStart, lineEnd) {
    if (correctionSymbolOffset < lineStart || correctionSymbolOffset > lineEnd) return false;
    const edit = CBFCorrectionInput.boundarySymbolEdit(
      value.slice(lineStart, lineEnd),
      correctionSymbolOffset - lineStart,
      key
    );
    if (!edit) return false;
    if (edit.error === "duplicate-bar-anchor") {
      notify("行修正の小節頭記号|は1行に1個までです。/は複数指定できます。", true);
      return true;
    }
    if (edit.error === "invalid-sync-boundary") {
      notify("sは行頭、または2つの長さ指定の間へ入力してください。", true);
      return true;
    }
    const editStart = lineStart + edit.start;
    const editEnd = lineStart + edit.end;
    correctionSymbolOffset = lineStart + edit.caret;
    correctionCaretMode = "boundary";
    // Boundary symbols update the active slot too. Preserve every viewport so
    // that a | or / entered in a lower row never jumps the editor to that row.
    restoreEditorScrollPositions(captureEditorScrollPositions());
    replaceCorrectionText(editStart, editEnd, edit.replacement, correctionSymbolOffset);
    return true;
  }
  function replaceActiveCorrectionBeat(inputCharacter) {
    const character = CBFCorrectionInput.normalizeBeatInputCharacter(inputCharacter);
    if (!character) return false;
    correctionCaretMode = "slot";
    const start = elements.correction.selectionStart;
    const end = elements.correction.selectionEnd;
    const value = elements.correction.value;
    const lineStart = Math.max(value.lastIndexOf("\n", start - 1), value.lastIndexOf("\r", start - 1)) + 1;
    const nextLf = value.indexOf("\n", start);
    const nextCr = value.indexOf("\r", start);
    const lineEndCandidates = [nextLf, nextCr].filter((position) => position >= 0);
    const lineEnd = lineEndCandidates.length ? Math.min(...lineEndCandidates) : value.length;
    const lineIndex = value.slice(0, lineStart).split(/\r\n|\r|\n/).length - 1;
    const line = value.slice(lineStart, lineEnd);
    const rawRelativeStart = start - lineStart;
    const rawRelativeEnd = end - lineStart;
    const awaitingWhiteNoteDuration = character !== "@"
      && CBFCorrectionInput.needsInsertedWhiteNoteDuration(line, rawRelativeStart, correctionSlotCounts[lineIndex] || 0, authoredWhiteNoteCounts[lineIndex] || 0);
    const afterPickupBoundary = correctionCaretMode === "boundary"
      && /\/[x\^*0-9a-i@?]*$/i.test(line.slice(0, rawRelativeStart));
    // The visible slot selection is authoritative. A browser may briefly
    // collapse the hidden textarea selection between key events; using that
    // caret would target the following beat and appear to skip one slot.
    const selectedSlot = !awaitingWhiteNoteDuration && correctionCaretMode === "slot" && linkedLineIndex === lineIndex
      ? CBFCorrectionInput.slotSelection(line, linkedSlotIndex)
      : null;
    const relativeStart = selectedSlot?.start ?? rawRelativeStart;
    const relativeEnd = selectedSlot?.end ?? rawRelativeEnd;
    const edit = afterPickupBoundary
      ? { start: relativeStart, end: relativeStart, replacement: character, caret: relativeStart + 1 }
      : character === "@"
      ? CBFCorrectionInput.whiteNoteEdit(line, relativeStart, relativeEnd)
      : awaitingWhiteNoteDuration
        ? { start: relativeStart, end: relativeStart, replacement: character, caret: relativeStart + 1 }
        : CBFCorrectionInput.smartBeatEdit(line, relativeStart, relativeEnd, character);
    if (!edit) return false;
    let nextCaret = lineStart + edit.caret;
    nextCaret = CBFCorrectionInput.caretAfterLineEdit(value, lineEnd, nextCaret, character === "@");
    replaceCorrectionText(lineStart + edit.start, lineStart + edit.end, edit.replacement, nextCaret);
    correctionSymbolOffset = nextCaret;
    if (character === "@") {
      elements.correction.setSelectionRange(nextCaret, nextCaret);
      linkedLineIndex = lineIndex;
      applyLinkedPosition();
    } else if (selectedSlot) {
      const correctionLines = elements.correction.value.split(/\r\n|\r|\n/);
      const editedLine = correctionLines[lineIndex] || "";
      const editedLineSlotCount = CBFCorrectionInput.groups(editedLine).length;
      if (selectedSlot.index + 1 < editedLineSlotCount) selectCorrectionSlot(lineIndex, selectedSlot.index + 1);
      else {
        const nextLineIndex = CBFCorrectionInput.nextLineWithBeatSlot(correctionLines, lineIndex);
        if (nextLineIndex >= 0) selectCorrectionSlot(nextLineIndex, 0);
        else selectCorrectionSlot(lineIndex, Math.max(0, editedLineSlotCount - 1));
      }
    }
    return true;
  }
  const correctionSymbolButtons = [...document.querySelectorAll("[data-correction-symbol]")];
  correctionSymbolButtons.forEach((button) => {
    button.addEventListener("pointerdown", (event) => event.preventDefault());
    button.addEventListener("click", () => {
      const symbol = button.dataset.correctionSymbol || "";
      if (linkedLineIndex < 0 || correctionSymbolOffset < 0) {
        elements.correction.focus();
        notify("先に行修正の数字または数字の間を選んでください。", true);
        return;
      }
      if (symbol === "@" || /^[a-i]$/.test(symbol)) {
        replaceActiveCorrectionBeat(symbol);
        elements.correction.focus({ preventScroll: true });
        return;
      }
      const value = elements.correction.value;
      const offset = Math.max(0, Math.min(value.length, correctionSymbolOffset));
      const lineStart = Math.max(value.lastIndexOf("\n", offset - 1), value.lastIndexOf("\r", offset - 1)) + 1;
      const nextLf = value.indexOf("\n", offset);
      const nextCr = value.indexOf("\r", offset);
      const lineEndCandidates = [nextLf, nextCr].filter((position) => position >= 0);
      const lineEnd = lineEndCandidates.length ? Math.min(...lineEndCandidates) : value.length;
      applyBoundarySymbol(symbol, value, lineStart, lineEnd);
      elements.correction.focus({ preventScroll: true });
    });
  });
  document.querySelectorAll("[data-correction-move]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => event.preventDefault());
    button.addEventListener("click", () => {
      moveCorrectionSlot(button.dataset.correctionMove || "");
      elements.correction.focus({ preventScroll: true });
    });
  });
  document.querySelectorAll("[data-correction-backspace]").forEach((button) => {
    button.addEventListener("pointerdown", (event) => event.preventDefault());
    button.addEventListener("click", () => {
      const start = elements.correction.selectionStart;
      const end = elements.correction.selectionEnd;
      if (start !== end) replaceCorrectionText(start, end, "", start);
      else if (start > 0 && !/[\r\n]/.test(elements.correction.value[start - 1])) replaceCorrectionText(start - 1, start, "", start - 1);
      elements.correction.focus({ preventScroll: true });
    });
  });
  const outputAssistButtons = [...document.querySelectorAll("[data-output-insert], [data-output-move], [data-output-backspace]")];
  const caretSegmenter = typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;
  let textMeasureElement = null;
  const moveCaretByCharacter = (value, position, direction) => {
    if (caretSegmenter) {
      for (const segment of caretSegmenter.segment(value)) {
        const segmentEnd = segment.index + segment.segment.length;
        if (direction === "left" && segmentEnd >= position) return segment.index;
        if (direction === "right" && segment.index <= position && segmentEnd > position) return segmentEnd;
      }
      return direction === "left" ? 0 : value.length;
    }
    if (direction === "left" && position > 0) {
      const previous = value.charCodeAt(position - 1);
      const beforePrevious = value.charCodeAt(position - 2);
      return previous >= 0xdc00 && previous <= 0xdfff && beforePrevious >= 0xd800 && beforePrevious <= 0xdbff
        ? position - 2
        : position - 1;
    }
    if (direction === "right" && position < value.length) {
      const current = value.charCodeAt(position);
      const next = value.charCodeAt(position + 1);
      return current >= 0xd800 && current <= 0xdbff && next >= 0xdc00 && next <= 0xdfff
        ? position + 2
        : position + 1;
    }
    return position;
  };
  const revealEditorAhead = (editor, direction) => {
    const caret = editor.selectionDirection === "backward" ? editor.selectionStart : editor.selectionEnd;
    const value = editor.value;
    const lineStart = Math.max(value.lastIndexOf("\n", caret - 1), value.lastIndexOf("\r", caret - 1)) + 1;
    const linePrefix = value.slice(lineStart, caret);
    const style = window.getComputedStyle(editor);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    let measuredPrefixWidth;
    if (context) {
      context.font = style.font || `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      measuredPrefixWidth = context.measureText(linePrefix).width + linePrefix.length * (Number.parseFloat(style.letterSpacing) || 0);
    } else {
      if (!textMeasureElement) {
        textMeasureElement = document.createElement("span");
        Object.assign(textMeasureElement.style, {
          position: "fixed",
          left: "-100000px",
          top: "0",
          visibility: "hidden",
          whiteSpace: "pre",
          width: "max-content",
          pointerEvents: "none",
        });
        textMeasureElement.setAttribute("aria-hidden", "true");
        document.body.append(textMeasureElement);
      }
      textMeasureElement.style.font = style.font || `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      textMeasureElement.style.letterSpacing = style.letterSpacing;
      textMeasureElement.style.fontKerning = style.fontKerning;
      textMeasureElement.style.tabSize = style.tabSize;
      textMeasureElement.textContent = linePrefix;
      measuredPrefixWidth = textMeasureElement.getBoundingClientRect().width;
    }
    const paddingLeft = Number.parseFloat(style.paddingLeft) || 0;
    const caretX = paddingLeft + measuredPrefixWidth;
    const maxScrollLeft = Math.max(0, editor.scrollWidth - editor.clientWidth);
    const viewportWidth = editor.clientWidth;
    if (!viewportWidth) return;
    const scrollStep = viewportWidth / 6;
    const activeAnimation = horizontalScrollAnimations.get(editor);
    const segmentScrollLeft = activeAnimation ? activeAnimation.target : editor.scrollLeft;
    const caretViewportX = caretX - segmentScrollLeft;
    let targetScrollLeft = segmentScrollLeft;
    if (direction === "right" && caretViewportX >= viewportWidth * 3 / 5) {
      const stepCount = Math.max(1, Math.ceil((caretViewportX - viewportWidth * 3 / 5) / scrollStep));
      targetScrollLeft += scrollStep * stepCount;
    } else if (direction === "left" && caretViewportX <= viewportWidth * 2 / 5) {
      const stepCount = Math.max(1, Math.ceil((viewportWidth * 2 / 5 - caretViewportX) / scrollStep));
      targetScrollLeft -= scrollStep * stepCount;
    }
    targetScrollLeft = Math.max(0, Math.min(maxScrollLeft, targetScrollLeft));
    if (Math.abs(targetScrollLeft - segmentScrollLeft) >= 0.5) scrollEditorTo(editor, targetScrollLeft, "left");
  };
  const moveOutputCursor = (direction) => {
    const value = elements.output.value;
    const preservedScrollTop = elements.output.scrollTop;
    const preservedScrollLeft = elements.output.scrollLeft;
    const position = elements.output.selectionEnd;
    const lineStart = Math.max(value.lastIndexOf("\n", position - 1), value.lastIndexOf("\r", position - 1)) + 1;
    const nextLineBreak = value.slice(position).search(/\r\n|\r|\n/);
    const lineEnd = nextLineBreak < 0 ? value.length : position + nextLineBreak;
    let nextPosition = position;
    if (direction === "left") nextPosition = Math.max(0, position - 1);
    if (direction === "right") nextPosition = Math.min(value.length, position + 1);
    if (direction === "up" || direction === "down") {
      const column = position - lineStart;
      if (direction === "up" && lineStart > 0) {
        const previousBreakStart = value[lineStart - 2] === "\r" && value[lineStart - 1] === "\n"
          ? lineStart - 2
          : lineStart - 1;
        const previousEnd = previousBreakStart;
        const previousStart = Math.max(value.lastIndexOf("\n", previousBreakStart - 1), value.lastIndexOf("\r", previousBreakStart - 1)) + 1;
        nextPosition = Math.min(previousStart + column, previousEnd);
      }
      if (direction === "down" && lineEnd < value.length) {
        const nextStart = lineEnd + (value[lineEnd] === "\r" && value[lineEnd + 1] === "\n" ? 2 : 1);
        const afterNextBreak = value.slice(nextStart).search(/\r\n|\r|\n/);
        const nextEnd = afterNextBreak < 0 ? value.length : nextStart + afterNextBreak;
        nextPosition = Math.min(nextStart + column, nextEnd);
      }
    }
    elements.output.setSelectionRange(nextPosition, nextPosition);
    elements.output.focus({ preventScroll: true });
    if (["up", "down"].includes(direction)) {
      requestAnimationFrame(() => {
        const caretLineStart = Math.max(value.lastIndexOf("\n", nextPosition - 1), value.lastIndexOf("\r", nextPosition - 1)) + 1;
        const lineIndex = value.slice(0, caretLineStart).split(/\r\n|\r|\n/).length - 1;
        const style = window.getComputedStyle(elements.output);
        const lineHeight = Number.parseFloat(style.lineHeight) || 23;
        const paddingTop = Number.parseFloat(style.paddingTop) || 0;
        const lineTop = paddingTop + lineIndex * lineHeight;
        if (!lineIsNearVerticalEdge(lineTop, lineHeight, elements.output.scrollTop, elements.output.clientHeight)) {
          elements.output.scrollTop = preservedScrollTop;
          elements.output.scrollLeft = preservedScrollLeft;
          return;
        }
        elements.output.scrollTop = Math.max(0, lineTop - (elements.output.clientHeight - lineHeight) / 2);
        elements.output.scrollLeft = preservedScrollLeft;
      });
    } else requestAnimationFrame(() => revealEditorAhead(elements.output, direction));
  };
  elements.output.addEventListener("keydown", (event) => {
    if (applyKeyTransitionOnEnter(elements.output, event)) return;
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    moveOutputCursor(event.key === "ArrowLeft" ? "left" : event.key === "ArrowRight" ? "right" : event.key === "ArrowUp" ? "up" : "down");
  });
  elements.input.addEventListener("keydown", (event) => {
    if (applyKeyTransitionOnEnter(elements.input, event)) return;
    if (!["ArrowLeft", "ArrowRight"].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.keyCode === 229) return;
    const editor = elements.input;
    const direction = event.key === "ArrowLeft" ? "left" : "right";
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    let nextStart = start;
    let nextEnd = end;
    let selectionDirection = editor.selectionDirection;
    if (event.shiftKey) {
      const anchor = start === end ? start : selectionDirection === "backward" ? end : start;
      const focus = start === end ? end : selectionDirection === "backward" ? start : end;
      const nextFocus = moveCaretByCharacter(editor.value, focus, direction);
      nextStart = Math.min(anchor, nextFocus);
      nextEnd = Math.max(anchor, nextFocus);
      selectionDirection = nextFocus < anchor ? "backward" : "forward";
    } else if (start !== end) {
      nextStart = direction === "left" ? start : end;
      nextEnd = nextStart;
      selectionDirection = "none";
    } else {
      nextStart = moveCaretByCharacter(editor.value, end, direction);
      nextEnd = nextStart;
      selectionDirection = "none";
    }
    event.preventDefault();
    editor.setSelectionRange(nextStart, nextEnd, selectionDirection);
    editor.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      revealEditorAhead(editor, direction);
    });
  });
  const preserveEditorHorizontalScroll = (editor) => {
    const scrollLeft = editor.scrollLeft;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (editor.scrollLeft === scrollLeft) return;
      editor.scrollLeft = scrollLeft;
      syncHighlightScroll(editor);
    }));
  };
  [elements.input, elements.output].forEach((editor) => {
    ["pointerdown", "wheel", "input"].forEach((eventName) => {
      editor.addEventListener(eventName, () => cancelHorizontalScrollAnimation(editor), { passive: eventName === "wheel" });
    });
    editor.addEventListener("keydown", (event) => {
      if (!["ArrowUp", "ArrowDown"].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
      preserveEditorHorizontalScroll(editor);
    });
  });
  outputAssistButtons.forEach((button) => {
    button.addEventListener("pointerdown", (event) => event.preventDefault());
    button.addEventListener("click", () => {
      if (button.hasAttribute("data-output-backspace")) {
        const start = elements.output.selectionStart;
        const end = elements.output.selectionEnd;
        if (start !== end) elements.output.setRangeText("", start, end, "end");
        else if (start > 0) elements.output.setRangeText("", start - 1, start, "end");
        elements.output.dispatchEvent(new Event("input", { bubbles: true }));
        elements.output.focus({ preventScroll: true });
        return;
      }
      const inserted = button.dataset.outputInsert;
      if (inserted) {
        const start = elements.output.selectionStart;
        const end = elements.output.selectionEnd;
        elements.output.setRangeText(inserted, start, end, "end");
        elements.output.setSelectionRange(start + inserted.length, start + inserted.length);
        elements.output.dispatchEvent(new Event("input", { bubbles: true }));
        elements.output.focus({ preventScroll: true });
        return;
      }
      moveOutputCursor(button.dataset.outputMove || "");
    });
  });
  elements.correction.addEventListener("beforeinput", (event) => {
    if (!["insertText", "insertCompositionText"].includes(event.inputType)) return;
    const normalizedCharacters = CBFCorrectionInput.normalizeBeatInputSequence(event.data);
    const characters = event.inputType === "insertCompositionText"
      ? CBFCorrectionInput.incrementalCompositionBeatInput(correctionCompositionValue, normalizedCharacters)
      : normalizedCharacters;
    if (event.inputType === "insertCompositionText") correctionCompositionValue = normalizedCharacters;
    const symbols = CBFCorrectionInput.normalizeBoundarySymbolSequence(event.data);
    if (event.inputType === "insertText" && !event.isComposing
        && CBFCorrectionInput.isRecentInputCommit(pendingCompositionCommit, pendingCompositionCommitAt, characters)) {
      pendingCompositionCommit = "";
      pendingCompositionCommitAt = 0;
      if (event.cancelable) event.preventDefault();
      else {
        pendingNativeBeatReplacement = {
          value: elements.correction.value,
          start: elements.correction.selectionStart,
          end: elements.correction.selectionEnd,
          characters: ""
        };
      }
      return;
    }
    if (symbols && event.cancelable) {
      event.preventDefault();
      [...symbols].forEach((symbol) => {
        const value = elements.correction.value;
        const offset = Math.max(0, Math.min(value.length, correctionSymbolOffset));
        const lineStart = Math.max(value.lastIndexOf("\n", offset - 1), value.lastIndexOf("\r", offset - 1)) + 1;
        const nextLf = value.indexOf("\n", offset);
        const nextCr = value.indexOf("\r", offset);
        const lineEndCandidates = [nextLf, nextCr].filter((position) => position >= 0);
        const lineEnd = lineEndCandidates.length ? Math.min(...lineEndCandidates) : value.length;
        applyBoundarySymbol(symbol, value, lineStart, lineEnd);
      });
      return;
    }
    if (!characters) return;
    if (event.cancelable) {
      event.preventDefault();
      [...characters].forEach((character) => replaceActiveCorrectionBeat(character));
      return;
    }
    pendingNativeBeatReplacement = {
      value: elements.correction.value,
      start: elements.correction.selectionStart,
      end: elements.correction.selectionEnd,
      characters
    };
  });
  elements.correction.addEventListener("compositionstart", () => {
    correctionCompositionValue = "";
    pendingCompositionCommit = "";
    pendingCompositionCommitAt = 0;
  });
  elements.correction.addEventListener("compositionend", (event) => {
    pendingCompositionCommit = CBFCorrectionInput.normalizeBeatInputSequence(event.data) || correctionCompositionValue;
    pendingCompositionCommitAt = Date.now();
    correctionCompositionValue = "";
  });
  elements.correction.addEventListener("paste", (event) => {
    const pastedText = event.clipboardData?.getData("text/plain");
    if (typeof pastedText !== "string") return;
    event.preventDefault();
    const value = elements.correction.value;
    const selectionStart = elements.correction.selectionStart;
    const selectionEnd = elements.correction.selectionEnd;
    const selectedText = value.slice(selectionStart, selectionEnd);
    if (!/[\r\n]/.test(pastedText) && !/[\r\n]/.test(selectedText)) {
      const lineStart = Math.max(value.lastIndexOf("\n", selectionStart - 1), value.lastIndexOf("\r", selectionStart - 1)) + 1;
      const nextLf = value.indexOf("\n", selectionStart);
      const nextCr = value.indexOf("\r", selectionStart);
      const lineEndCandidates = [nextLf, nextCr].filter((position) => position >= 0);
      const lineEnd = lineEndCandidates.length ? Math.min(...lineEndCandidates) : value.length;
      const pasted = CBFCorrectionInput.overwritePastedLine(
        value.slice(lineStart, lineEnd),
        selectionStart - lineStart,
        selectionEnd - lineStart,
        pastedText
      );
      elements.correction.setRangeText(pasted.text, lineStart, lineEnd, "end");
      elements.correction.setSelectionRange(lineStart + pasted.caret, lineStart + pasted.caret);
      elements.correction.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    const currentSettings = validatedSettings({ persist: false });
    if (currentSettings.valid) updateMeasureCapacityWarning(currentSettings.values);
    const pasted = CBFCorrectionInput.overwritePastedRows(value, selectionStart, pastedText, correctionSlotCounts.length);
    elements.correction.value = pasted.value;
    elements.correction.setSelectionRange(pasted.caret, pasted.caret);
    elements.correction.dispatchEvent(new Event("input", { bubbles: true }));
    if (pasted.truncatedRows > 0) notify(`貼り付け先がない末尾${pasted.truncatedRows}行は追加しませんでした。`, true);
  });
  elements.correction.addEventListener("keydown", (event) => {
    if (document.activeElement !== elements.correction) return;
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) redoCorrection();
      else undoCorrection();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "y") {
      event.preventDefault();
      redoCorrection();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    // During IME composition, beforeinput is the single source of truth.
    // Handling the same physical key here would advance two row-edit slots.
    if (event.isComposing || event.keyCode === 229) return;
    const start = elements.correction.selectionStart;
    const end = elements.correction.selectionEnd;
    const value = elements.correction.value;
    if (!event.shiftKey && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      moveCorrectionSlot(event.key);
      return;
    }
    if (event.key === "Enter") {
      // Row corrections are structurally one row per converted-output row.
      // Enter navigates instead of creating an extra, unpaired correction row.
      event.preventDefault();
      moveCorrectionSlot("ArrowDown");
      return;
    }
    if (/^[x\^*s|\\\/]$/i.test(event.key)) {
      const lineStart = Math.max(value.lastIndexOf("\n", start - 1), value.lastIndexOf("\r", start - 1)) + 1;
      const nextLf = value.indexOf("\n", start);
      const nextCr = value.indexOf("\r", start);
      const lineEndCandidates = [nextLf, nextCr].filter((position) => position >= 0);
      const lineEnd = lineEndCandidates.length ? Math.min(...lineEndCandidates) : value.length;
      if (applyBoundarySymbol(event.key, value, lineStart, lineEnd)) {
        event.preventDefault();
        return;
      }
    }
    if (event.key === "Backspace") {
      event.preventDefault();
      if (start !== end) {
        const lineStart = Math.max(value.lastIndexOf("\n", start - 1), value.lastIndexOf("\r", start - 1)) + 1;
        const nextLf = value.indexOf("\n", start);
        const nextCr = value.indexOf("\r", start);
        const lineEndCandidates = [nextLf, nextCr].filter((position) => position >= 0);
        const lineEnd = lineEndCandidates.length ? Math.min(...lineEndCandidates) : value.length;
        const clear = end <= lineEnd ? CBFCorrectionInput.deletionEdit(value.slice(lineStart, lineEnd), start - lineStart, end - lineStart) : null;
        if (clear) replaceCorrectionText(lineStart + clear.start, lineStart + clear.end, clear.replacement, lineStart + clear.caret);
        else {
          const replacement = value.slice(start, end).replace(/[^\r\n]/g, "");
          replaceCorrectionText(start, end, replacement, start);
        }
      } else if (start > 0 && !/[\r\n]/.test(value[start - 1])) {
        replaceCorrectionText(start - 1, start, "", start - 1);
      }
      return;
    }
    if (event.key === "Delete") {
      event.preventDefault();
      if (start !== end) {
        const lineStart = Math.max(value.lastIndexOf("\n", start - 1), value.lastIndexOf("\r", start - 1)) + 1;
        const nextLf = value.indexOf("\n", start);
        const nextCr = value.indexOf("\r", start);
        const lineEndCandidates = [nextLf, nextCr].filter((position) => position >= 0);
        const lineEnd = lineEndCandidates.length ? Math.min(...lineEndCandidates) : value.length;
        const clear = end <= lineEnd ? CBFCorrectionInput.deletionEdit(value.slice(lineStart, lineEnd), start - lineStart, end - lineStart) : null;
        if (clear) replaceCorrectionText(lineStart + clear.start, lineStart + clear.end, clear.replacement, lineStart + clear.caret);
        else {
          const replacement = value.slice(start, end).replace(/[^\r\n]/g, "");
          replaceCorrectionText(start, end, replacement, start);
        }
      } else if (start < value.length && !/[\r\n]/.test(value[start])) {
        replaceCorrectionText(start, start + 1, "", start);
      }
      return;
    }
    if (/^[sn]$/i.test(event.key)) {
      event.preventDefault();
      const lineStart = Math.max(value.lastIndexOf("\n", start - 1), value.lastIndexOf("\r", start - 1)) + 1;
      const nextLf = value.indexOf("\n", start);
      const nextCr = value.indexOf("\r", start);
      const lineEndCandidates = [nextLf, nextCr].filter((position) => position >= 0);
      const lineEnd = lineEndCandidates.length ? Math.min(...lineEndCandidates) : value.length;
      const line = value.slice(lineStart, lineEnd);
      if (event.key.toLowerCase() === "n") {
        replaceCorrectionText(lineStart, lineEnd, "n", lineStart + 1);
        return;
      }
      const relativeStart = start - lineStart;
      const relativeEnd = end - lineStart;
      const removal = CBFCorrectionInput.syncopationRemovalEdit(line, relativeStart, relativeEnd);
      if (removal) {
        replaceCorrectionText(lineStart + removal.start, lineStart + removal.end, removal.replacement, lineStart + removal.caret);
        return;
      }
      const before = line.slice(0, relativeStart);
      const after = line.slice(relativeEnd);
      const hasPreviousValue = /[0-9a-i@]/i.test(before);
      const hasFollowingValue = /[0-9a-i@]/i.test(after);
      const selectedBeat = relativeEnd - relativeStart === 1 && /^[0-9a-i@]$/i.test(line.slice(relativeStart, relativeEnd));
      if (selectedBeat && (hasFollowingValue || relativeEnd === line.length)) {
        replaceCorrectionText(end, end, "s", end + 1);
      } else if (hasPreviousValue && (hasFollowingValue || relativeStart === line.length)) {
        replaceCorrectionText(start, end, "s", start + 1);
      } else if (!line.trim() || line.trim().toLowerCase() === "n" || !hasPreviousValue) {
        replaceCorrectionText(lineStart, lineEnd, "s", lineStart + 1);
      } else notify("sは行頭、または2つの長さ指定の間へ入力してください。", true);
      return;
    }
    if (/^[x\^*]$/i.test(event.key)) {
      const lineStart = Math.max(value.lastIndexOf("\n", start - 1), value.lastIndexOf("\r", start - 1)) + 1;
      const nextLf = value.indexOf("\n", start);
      const nextCr = value.indexOf("\r", start);
      const lineEndCandidates = [nextLf, nextCr].filter((position) => position >= 0);
      const lineEnd = lineEndCandidates.length ? Math.min(...lineEndCandidates) : value.length;
      if (end > start) {
        const selectedBeat = value.slice(start, end).search(/[0-9a-i@]/i);
        if (selectedBeat >= 0) {
          const insertionPoint = event.key.toLowerCase() === "x" ? start + selectedBeat + 1 : start + selectedBeat;
          event.preventDefault();
          replaceCorrectionText(insertionPoint, insertionPoint, event.key.toLowerCase(), insertionPoint + 1);
          return;
        }
      } else if (start === lineEnd) {
        const insertion = CBFCorrectionInput.modifierInsertionAtLineEnd(value.slice(lineStart, lineEnd), event.key);
        if (insertion) {
          event.preventDefault();
          replaceCorrectionText(lineStart + insertion.start, lineStart + insertion.end, insertion.replacement, lineStart + insertion.caret);
          return;
        }
      }
    }
    if (event.key === "|") {
      event.preventDefault();
      const lineStart = Math.max(value.lastIndexOf("\n", start - 1), value.lastIndexOf("\r", start - 1)) + 1;
      const nextLf = value.indexOf("\n", start);
      const nextCr = value.indexOf("\r", start);
      const lineEndCandidates = [nextLf, nextCr].filter((position) => position >= 0);
      const lineEnd = lineEndCandidates.length ? Math.min(...lineEndCandidates) : value.length;
      const line = value.slice(lineStart, lineEnd);
      if (line.includes("|")) {
        notify("行修正の小節頭記号|は1行に1個だけ指定できます。", true);
        return;
      }
      replaceCorrectionText(start, start, "|", start + 1);
      return;
    }
    if (/^[j-mo-rt-wyz]$/i.test(event.key)) {
      event.preventDefault();
      notify("長さはa～g（10～16）、h（24）、i（32）で指定してください。", true);
      return;
    }
    // Beats are intentionally handled only by beforeinput/input. This gives
    // full-width IME input and numpad input the exact same single route.
    if (/^[0-9a-i@]$/i.test(event.key)) return;
    if (event.key.length === 1 && !event.isComposing) {
      event.preventDefault();
      notify("行修正で使えない文字は入力できません。", true);
    }
  });
  elements.correctionUndo.addEventListener("click", undoCorrection);
  elements.correctionRedo.addEventListener("click", redoCorrection);
  elements.input.addEventListener("paste", () => {
    markWholeSourcePaste(wholeSourceSelectionSelected());
  });
  elements.input.addEventListener("input", () => {
    localStorage.setItem(INPUT_STORAGE_KEY, elements.input.value);
    updateCount(elements.input, elements.inputCount);
    updateLineNumbers(elements.input, elements.inputLines);
    const currentLines = elements.input.value.split(/\r\n|\r|\n/);
    const wasWholeSourcePaste = pendingWholeSourcePaste;
    pendingWholeSourcePaste = false;
    const previousSource = lastConvertedInputLines.join("\n");
    // A full paste of the edited result already contains its manual changes.
    // Reusing the old overrides can delete a different blank row or duplicate an inserted row.
    const adoptsEditedOutput = wasWholeSourcePaste && outputManuallyEdited
      && elements.input.value !== previousSource
      && (elements.input.value === elements.output.value || elements.input.value === scoreTextForCopy());
    if (adoptsEditedOutput || (wasWholeSourcePaste && pastedTextReplacesSong(previousSource, elements.input.value))) {
      resetEditsForPastedSong(currentLines);
      markActivity();
      return;
    }
    if (currentLines.length !== lastConvertedInputLines.length) {
      const previousLines = [...lastConvertedInputLines];
      const mapping = CBFConverter.alignMusicLineIndices(previousLines, currentLines);
      sourceLineIds = CBFOutputOverrides.remapIds(mapping, sourceLineIds, createSourceLineId);
      outputOverrides = CBFOutputOverrides.prune(sourceLineIds, outputOverrides);
      syncManualOutputLinesFromOverrides();
      persistOutputLayer();
      const chordCounts = (lines) => lines.map((line) => CBFConverter.parseTokens(line).filter((token) => token.kind === "chord").length);
      const previousChordCounts = chordCounts(previousLines);
      const currentChordCounts = chordCounts(currentLines);
      const synchronizeLineBreaks = (values) => CBFCorrectionInput.synchronizeLineBreakLayout(
        previousLines.join("\n"),
        currentLines.join("\n"),
        values,
        previousChordCounts,
        currentChordCounts
      );
      const lineBreakSync = synchronizeLineBreaks(elements.correction.value.split(/\r\n|\r|\n/));
      const lineBreakOnly = Boolean(lineBreakSync);
      const redistributeCorrections = (values) => synchronizeLineBreaks(values)?.corrections || null;
      const remapArray = (values, fallback) => currentLines.map((_line, index) => {
        const previousIndex = mapping[index];
        return previousIndex >= 0 ? values[previousIndex] ?? fallback : fallback;
      });
      const remapText = (value) => remapArray(String(value || "").split(/\r\n|\r|\n/), "").join("\n");
      const previousCorrectionLines = elements.correction.value.split(/\r\n|\r|\n/);
      const redistributedCorrections = lineBreakSync?.corrections || null;
      const remapCorrectionArray = (values, fallback = "") => {
        const redistributed = redistributeCorrections(values);
        return currentLines.map((_line, index) => {
          if (lineBreakOnly && redistributed?.preserved[index]) return redistributed.lines[index];
          const previousIndex = mapping[index];
          if (previousIndex >= 0) return values[previousIndex] ?? fallback;
          return redistributed?.preserved[index] ? redistributed.lines[index] : fallback;
        });
      };
      const previousOutputLines = elements.output.value.split(/\r\n|\r|\n/);
      const previousManualOutputLines = new Set(manualOutputLines);
      const changedLines = new Set();
      currentLines.forEach((line, index) => {
        const previousIndex = mapping[index];
        if (previousIndex < 0 || line !== previousLines[previousIndex]) changedLines.add(index);
      });
      changedLines.forEach((index) => {
        const id = sourceLineIds[index];
        if (id) delete outputOverrides[id];
      });
      syncManualOutputLinesFromOverrides();
      persistOutputLayer();
      elements.correction.value = remapCorrectionArray(previousCorrectionLines).join("\n");
      inferenceFallbackCorrectionLines = remapCorrectionArray(inferenceFallbackCorrectionLines);
      lastAppliedCorrectionLines = remapCorrectionArray(lastAppliedCorrectionLines);
      correctionSlotCounts = currentLines.map((_line, index) => {
        if (lineBreakOnly && redistributedCorrections?.preserved[index]) return CBFCorrectionInput.groups(redistributedCorrections.lines[index]).length;
        const previousIndex = mapping[index];
        if (previousIndex >= 0) return correctionSlotCounts[previousIndex] || 0;
        return redistributedCorrections?.preserved[index] ? CBFCorrectionInput.groups(redistributedCorrections.lines[index]).length : 0;
      });
      authoredWhiteNoteCounts = lineBreakOnly
        ? currentLines.map((line) => CBFConverter.parseTokens(line).filter((token) => token.kind === "text" && token.value === "[○]").length)
        : remapArray(authoredWhiteNoteCounts, 0);
      correctionDisplayStates = currentLines.map((_line, index) => {
        const previousIndex = mapping[index];
        if (previousIndex >= 0) return correctionDisplayStates[previousIndex] || "none";
        return redistributedCorrections?.preserved[index] ? "edit" : "none";
      });
      rowAdoptionModes = currentLines.map((_line, index) => {
        const previousIndex = mapping[index];
        if (previousIndex >= 0) return rowAdoptionModes[previousIndex] || "";
        return redistributedCorrections?.preserved[index] && redistributedCorrections.lines[index] ? "edit" : "";
      });
      manualOutputLines = new Set();
      const remappedOutputLines = CBFOutputOverrides.remapUnchangedOutputLines(
        previousLines,
        currentLines,
        previousOutputLines,
        mapping
      ).split("\n");
      mapping.forEach((previousIndex, index) => {
        if (previousIndex >= 0 && !changedLines.has(index) && previousManualOutputLines.has(previousIndex)) manualOutputLines.add(index);
      });
      elements.output.value = remappedOutputLines.join("\n");
      outputHighlightValue = elements.output.value;
      outputAddedOffsets.clear();
      correctionUndoStack = correctionUndoStack.map(remapText);
      correctionRedoStack = correctionRedoStack.map(remapText);
      correctionHistoryValue = remapText(correctionHistoryValue);
      lastConvertedInputLines = currentLines.map((line, index) => {
        const previousIndex = mapping[index];
        if (previousIndex >= 0) return previousLines[previousIndex] || "";
        return redistributedCorrections?.preserved[index] ? line : "";
      });
      persistRowAdoptionModes();
      localStorage.setItem(CORRECTION_STORAGE_KEY, elements.correction.value);
      updateCorrectionHistoryButtons();
      updateCorrectionModes();
      scheduleConversion(false, null, changedLines);
    }
    else {
      normalizeSourceLineIds();
      syncManualOutputLinesFromOverrides();
      persistOutputLayer();
      const changedLines = new Set();
      currentLines.forEach((line, index) => { if (line !== (lastConvertedInputLines[index] || "")) changedLines.add(index); });
      changedLines.forEach((index) => {
        const id = sourceLineIds[index];
        if (id) delete outputOverrides[id];
        const musicStructureChanged = !CBFConverter.sameMusicStructure(lastConvertedInputLines[index] || "", currentLines[index] || "");
        if (musicStructureChanged && rowAdoptionModes[index] !== "source") rowAdoptionModes[index] = "auto";
      });
      syncManualOutputLinesFromOverrides();
      persistOutputLayer();
      persistRowAdoptionModes();
      updateCorrectionModes();
      scheduleConversion(false, null, changedLines);
    }
    markActivity();
  });
  $("#paste-input").addEventListener("click", async () => {
    try {
      const start = elements.input.selectionStart;
      const end = elements.input.selectionEnd;
      const replacesWholeSource = start === 0 && end === elements.input.value.length;
      const text = await readClipboard();
      const scrollPositions = captureEditorScrollPositions();
      elements.input.setRangeText(text, start, end, "end");
      markWholeSourcePaste(replacesWholeSource);
      elements.input.dispatchEvent(new Event("input", { bubbles: true }));
      requestAnimationFrame(() => scheduleConversion(false));
      elements.input.focus();
      restoreEditorScrollPositions(scrollPositions);
      notify("変換前へ貼り付けました。");
    } catch (_error) {
      elements.input.focus();
      notify("ブラウザの許可が必要です。変換前で Ctrl+V を押してください。", true);
    }
  });
  $("#copy-output").addEventListener("click", async () => {
    if (!elements.output.value) return notify("コピーする結果がありません。", true);
    try { await writeClipboard(elements.output.value); saveCurrentHistory(false, true); notifyCopied("変換結果をコピーしました。"); }
    catch (_error) { notify("コピーできませんでした。結果を選択してコピーしてください。", true); elements.output.select(); }
  });
  elements.output.addEventListener("input", () => {
    const previousValue = outputHighlightValue;
    outputAddedOffsets = new Set(CBFConverter.remapTrackedCharacterIndices(previousValue, elements.output.value, outputAddedOffsets));
    outputHighlightValue = elements.output.value;
    const previousLines = previousValue.split("\n");
    const currentLines = elements.output.value.split("\n");
    const changedLineIndices = new Set();
    if (previousLines.length === currentLines.length) {
      currentLines.forEach((line, index) => { if (line !== previousLines[index]) changedLineIndices.add(index); });
    } else currentLines.forEach((_line, index) => changedLineIndices.add(index));
    changedLineIndices.forEach((index) => {
      if (correctionSlotCounts[index] > 0) rowAdoptionModes[index] = "edit";
    });
    persistRowAdoptionModes();
    const correctionLines = elements.correction.value.split(/\r\n|\r|\n/);
    const settings = validatedSettings({ persist: false });
    if (settings.valid && previousLines.length !== currentLines.length) {
      const lineMapping = CBFConverter.alignLineIndices(previousLines, currentLines);
      const previousManualLines = new Set(manualOutputLines);
      const previousFallbackLines = [...inferenceFallbackCorrectionLines];
      const previousSlotCounts = [...correctionSlotCounts];
      const previousWhiteNoteCounts = [...authoredWhiteNoteCounts];
      const currentOutputSlotCounts = currentLines.map((line) => CBFConverter.parseTokens(line)
        .filter((token) => token.kind === "chord" || (token.kind === "text" && token.value === "[○]")).length);
      const lineBreakSync = CBFCorrectionInput.synchronizeLineBreakLayout(
        previousLines.join("\n"),
        currentLines.join("\n"),
        correctionLines,
        previousSlotCounts,
        currentOutputSlotCounts
      );
      const lineBreakOnly = Boolean(lineBreakSync);
      const redistributedCorrections = lineBreakSync?.corrections || null;
      const nextCorrectionLines = [];
      const nextFallbackLines = [];
      const nextSlotCounts = [];
      const nextWhiteNoteCounts = [];
      const nextManualLines = new Set();
      currentLines.forEach((line, lineIndex) => {
        const previousIndex = lineMapping[lineIndex];
        const redistributedCorrection = redistributedCorrections?.preserved[lineIndex]
          ? redistributedCorrections.lines[lineIndex]
          : null;
        const mappedCorrection = redistributedCorrection ?? (previousIndex >= 0 ? correctionLines[previousIndex] || "" : "");
        const mappedFallback = previousIndex >= 0 ? previousFallbackLines[previousIndex] || mappedCorrection : "";
        const inferred = redistributedCorrection !== null
          ? redistributedCorrection
          : previousIndex >= 0
          ? mappedCorrection
          : CBFConverter.recoverBeatCodeFromRenderedLine(line, mappedFallback, settings.values) || "";
        nextCorrectionLines[lineIndex] = inferred;
        nextFallbackLines[lineIndex] = inferred || mappedFallback;
        nextSlotCounts[lineIndex] = redistributedCorrection !== null
          ? CBFCorrectionInput.groups(redistributedCorrection).length
          : previousIndex >= 0
          ? previousSlotCounts[previousIndex] || 0
          : CBFCorrectionInput.groups(inferred).length;
        nextWhiteNoteCounts[lineIndex] = lineBreakOnly
          ? CBFConverter.parseTokens(line).filter((token) => token.kind === "text" && token.value === "[○]").length
          : previousIndex >= 0 ? previousWhiteNoteCounts[previousIndex] || 0 : 0;
        if (previousIndex < 0 || previousManualLines.has(previousIndex)) nextManualLines.add(lineIndex);
      });
      elements.correction.value = nextCorrectionLines.join("\n");
      inferenceFallbackCorrectionLines = nextFallbackLines;
      correctionSlotCounts = nextSlotCounts;
      authoredWhiteNoteCounts = nextWhiteNoteCounts;
      lastAppliedCorrectionLines = [...nextCorrectionLines];
      manualOutputLines = nextManualLines;
    } else if (settings.valid) {
      changedLineIndices.forEach((lineIndex) => {
        const enteredCode = correctionLines[lineIndex] || "";
        const fallbackCode = enteredCode || inferenceFallbackCorrectionLines[lineIndex] || "";
        const inferred = CBFConverter.recoverBeatCodeFromRenderedLine(currentLines[lineIndex], fallbackCode, settings.values);
        if (inferred && (enteredCode || inferred !== inferenceFallbackCorrectionLines[lineIndex])) {
          correctionLines[lineIndex] = inferred;
          lastAppliedCorrectionLines[lineIndex] = inferred;
          inferenceFallbackCorrectionLines[lineIndex] = inferred;
        } else if (!inferred) {
          const protectedCode = CBFConverter.protectUnsupportedCorrectionSlots(fallbackCode, currentLines[lineIndex]);
          correctionLines[lineIndex] = protectedCode;
          lastAppliedCorrectionLines[lineIndex] = protectedCode;
          inferenceFallbackCorrectionLines[lineIndex] = protectedCode;
          rowAdoptionModes[lineIndex] = "fixed";
        }
      });
      elements.correction.value = correctionLines.join("\n");
    }
    if (previousLines.length === currentLines.length) changedLineIndices.forEach((lineIndex) => manualOutputLines.add(lineIndex));

    // A manual output line break can occasionally be combined with another
    // edit, so the strict line-break redistributor above cannot prove a pure
    // split. Never leave orphan correction rows in that case: preserve every
    // line that can still be matched, infer only genuinely new rows, and drop
    // only rows that no longer have a result-line counterpart.
    const alignedCorrectionLines = elements.correction.value.split(/\r\n|\r|\n/);
    if (alignedCorrectionLines.length !== currentLines.length) {
      const lineMapping = CBFConverter.alignLineIndices(previousLines, currentLines);
      const previousManualLines = new Set(manualOutputLines);
      const previousFallbackLines = [...inferenceFallbackCorrectionLines];
      const previousSlotCounts = [...correctionSlotCounts];
      const currentOutputSlotCounts = currentLines.map((line) => CBFConverter.parseTokens(line)
        .filter((token) => token.kind === "chord" || (token.kind === "text" && token.value === "[○]")).length);
      const splitSync = CBFCorrectionInput.synchronizeLineBreakLayout(
        previousLines.join("\n"),
        currentLines.join("\n"),
        alignedCorrectionLines,
        previousSlotCounts,
        currentOutputSlotCounts
      )?.corrections;
      const nextCorrections = [];
      const nextFallbacks = [];
      const nextSlots = [];
      const nextManualLines = new Set();
      currentLines.forEach((line, lineIndex) => {
        const previousIndex = lineMapping[lineIndex];
        const redistributed = splitSync?.preserved[lineIndex] ? splitSync.lines[lineIndex] : null;
        const mapped = redistributed ?? (previousIndex >= 0 ? alignedCorrectionLines[previousIndex] || "" : "");
        const fallback = previousIndex >= 0 ? previousFallbackLines[previousIndex] || mapped : mapped;
        const inferred = (redistributed ?? mapped) || CBFConverter.recoverBeatCodeFromRenderedLine(line, fallback, settings.values) || "";
        nextCorrections.push(inferred);
        nextFallbacks.push(inferred || fallback);
        nextSlots.push(redistributed !== null
          ? CBFCorrectionInput.groups(redistributed).length
          : previousIndex >= 0 ? previousSlotCounts[previousIndex] || 0 : CBFCorrectionInput.groups(inferred).length);
        if (previousIndex < 0 || previousManualLines.has(previousIndex)) nextManualLines.add(lineIndex);
      });
      elements.correction.value = nextCorrections.join("\n");
      inferenceFallbackCorrectionLines = nextFallbacks;
      correctionSlotCounts = nextSlots;
      lastAppliedCorrectionLines = [...nextCorrections];
      manualOutputLines = nextManualLines;
    }
    outputManuallyEdited = manualOutputLines.size > 0;
    localStorage.setItem(CORRECTION_STORAGE_KEY, elements.correction.value);
    elements.correctionCount.textContent = `${lineCount(elements.correction.value)}行`;
    updateLineNumbers(elements.correction, elements.correctionLines);
    updateCorrectionModes();
    elements.finalOutput.value = elements.output.value;
    renderFinalPreview();
    updateCount(elements.output, elements.outputCount);
    updateLineNumbers(elements.output, elements.outputLines);
    updateCount(elements.finalOutput, elements.finalOutputCount);
    updateLineNumbers(elements.finalOutput, elements.finalOutputLines);
    outputOverrides = CBFOutputOverrides.capture(
      lastGeneratedOutput,
      elements.output.value,
      sourceLineIds,
      CBFConverter.alignLineIndices
    );
    syncManualOutputLinesFromOverrides();
    persistOutputLayer();
    updateCorrectionModes();
    markActivity();
  });
  elements.removalTargets.addEventListener("input", () => {
    removalLinked = false;
    elements.removalLinked.checked = false;
    persistFeatureSettings();
    updateRenderedOutputs();
    markActivity();
  });
  elements.removalLinked.addEventListener("change", () => {
    removalLinked = elements.removalLinked.checked;
    if (removalLinked) {
      elements.removalTargets.value = defaultRemovalTargets(rawSettings());
      localStorage.setItem(REMOVAL_STORAGE_KEY, elements.removalTargets.value);
    }
    persistFeatureSettings();
    updateRenderedOutputs();
    markActivity();
  });
  elements.lyricHyphenMode.addEventListener("change", () => {
    updateLyricHyphenControls();
    persistFeatureSettings();
    updateRenderedOutputs();
    markActivity();
  });
  $("#copy-final-output").addEventListener("click", async () => {
    if (!elements.finalOutput.value) return notify("コピーする譜面用テキストがありません。", true);
    try { await writeClipboard(scoreTextForCopy()); saveCurrentHistory(false, true); notifyCopied("譜面用テキストをコピーしました。"); }
    catch (_error) { notify("コピーできませんでした。変換後の内容を選択してコピーしてください。", true); elements.output.select(); }
  });
  function setCommittedOutputOpen(open) {
    elements.committedOutputShell.classList.toggle("committed-collapsed", !open);
    if (!open) {
      elements.committedOutput.scrollTop = 0;
      elements.committedOutputLines.scrollTop = 0;
      syncHighlightScroll(elements.committedOutput);
    }
    elements.committedOutputToggle.setAttribute("aria-expanded", String(open));
    elements.committedOutputToggle.textContent = open ? "閉じる▲" : "開く▼";
  }
  $("#commit-preview-to-output").addEventListener("click", () => {
    if (!elements.finalOutput.value) return notify("確定する譜面がありません。", true);
    const next = transposedPreviewText();
    if (elements.committedOutput.value && elements.committedOutput.value !== next && !window.confirm("確定譜面テキストを現在のプレビューで上書きします。よろしいですか？")) return;
    elements.committedOutput.value = next;
    localStorage.setItem(COMMITTED_OUTPUT_STORAGE_KEY, next);
    updateCount(elements.committedOutput, elements.committedOutputCount);
    updateLineNumbers(elements.committedOutput, elements.committedOutputLines);
    publishScoreWindow();
    setCommittedOutputOpen(true);
    markActivity();
    notify("譜面プレビューを確定譜面テキストへ保存しました。");
  });
  elements.committedOutputToggle.addEventListener("click", () => setCommittedOutputOpen(elements.committedOutputShell.classList.contains("committed-collapsed")));
  if (elements.openCommittedPreview) elements.openCommittedPreview.addEventListener("click", () => publishScoreWindow());
  let openingRealtimeEditor = false;
  elements.openRealtimeEditor.addEventListener("click", (event) => {
    if (openingRealtimeEditor) { openingRealtimeEditor = false; return; }
    // 05 is the editable source. 06 only renders that text as a score, so
    // opening the realtime editor must carry the exact 05 text across.
    const currentText = elements.output.value;
    let savedDraft = null;
    try { savedDraft = JSON.parse(localStorage.getItem(COMMITTED_DRAFT_STORAGE_KEY) || "null"); } catch (_error) { savedDraft = null; }
    const hasDifferentDraft = Boolean(savedDraft?.text) && savedDraft.text !== currentText;
    elements.committedOutput.value = currentText;
    if (hasDifferentDraft) {
      event.preventDefault();
      localStorage.setItem(COMMITTED_OUTPUT_STORAGE_KEY, currentText);
      elements.openRealtimeEditor.href = "committed-preview.html?pending=replace";
      openingRealtimeEditor = true;
      elements.openRealtimeEditor.click();
      setTimeout(() => { elements.openRealtimeEditor.href = "committed-preview.html"; }, 0);
      return;
    }
    elements.openRealtimeEditor.href = "committed-preview.html";
    elements.committedOutput.value = currentText;
    localStorage.setItem(COMMITTED_OUTPUT_STORAGE_KEY, elements.committedOutput.value);
    localStorage.setItem(COMMITTED_DRAFT_STORAGE_KEY, JSON.stringify({ text: elements.committedOutput.value, updatedAt: Date.now() }));
    updateCount(elements.committedOutput, elements.committedOutputCount);
    updateLineNumbers(elements.committedOutput, elements.committedOutputLines);
    publishScoreWindow();
  });
  elements.committedOutput.addEventListener("input", () => {
    localStorage.setItem(COMMITTED_OUTPUT_STORAGE_KEY, elements.committedOutput.value);
    updateCount(elements.committedOutput, elements.committedOutputCount);
    updateLineNumbers(elements.committedOutput, elements.committedOutputLines);
    publishScoreWindow();
    markActivity();
  });
  elements.committedOutput.addEventListener("scroll", () => {
    elements.committedOutputLines.scrollTop = elements.committedOutput.scrollTop;
    syncHighlightScroll(elements.committedOutput);
  });
  $("#copy-committed-output").addEventListener("click", async () => {
    if (!elements.committedOutput.value) return notify("コピーする確定譜面がありません。", true);
    try { await writeClipboard(elements.committedOutput.value); saveCurrentHistory(false, true); notifyCopied("確定譜面をコピーしました。"); }
    catch (_error) { notify("確定譜面をコピーできませんでした。", true); elements.committedOutput.select(); }
  });
  $("#settings-reset").addEventListener("click", () => {
    const currentValues = CBFSettings.load();
    const profile = CBFSettings.inferProfileFromValues(currentValues);
    const label = settingsProfileLabel(profile);
    if (!window.confirm(`${label}の設定を初期値に戻します。よろしいですか？`)) return;
    const values = CBFSettings.resetForValues(currentValues);
    renderSettings(values);
    updateSettingsProfileUI();
    if (removalLinked) {
      elements.removalTargets.value = defaultRemovalTargets(values);
      localStorage.setItem(REMOVAL_STORAGE_KEY, elements.removalTargets.value);
    }
    convert({ refreshCorrections: true });
    markActivity();
    notify(`${label}の設定を初期値へ戻しました。`);
  });
  function setSettingsMode(mode) {
    settingsMode = mode === "expanded" ? "compact" : mode;
    elements.settingsShell.style.removeProperty("height");
    elements.settingsPanel.classList.toggle("settings-closed", mode === "closed");
    elements.settingsPanel.classList.toggle("settings-compact", settingsMode === "compact");
    elements.settingsPanel.classList.toggle("settings-examples-closed", !settingsExamplesOpen);
    elements.settingsPanel.classList.remove("settings-expanded");
    elements.settingsBody.hidden = mode === "closed";
    elements.settingsToggle.setAttribute("aria-expanded", String(settingsMode !== "closed"));
    elements.settingsToggle.textContent = settingsMode === "closed" ? "設定を開く▼" : "設定を閉じる▼";
    elements.settingsExampleToggle.hidden = settingsMode === "closed";
    positionSettingsPanel();
  }
  function setSettingsExamplesOpen(open, save = true) {
    settingsExamplesOpen = Boolean(open);
    elements.settingsPanel.classList.toggle("settings-examples-closed", !settingsExamplesOpen);
    elements.settingsExampleToggle.setAttribute("aria-expanded", String(settingsExamplesOpen));
    elements.settingsExampleToggle.textContent = "説明・使用例▼";
    if (save) localStorage.setItem(SETTINGS_EXAMPLES_OPEN_STORAGE_KEY, String(settingsExamplesOpen));
    positionSettingsPanel();
    syncResultRowAlignment();
  }
  elements.settingsToggle.addEventListener("click", () => setSettingsMode(settingsMode === "closed" ? "compact" : "closed"));
  elements.settingsExampleToggle.addEventListener("click", () => setSettingsExamplesOpen(!settingsExamplesOpen));
  elements.settingsAdvanced?.addEventListener("toggle", () => {
    const summary = elements.settingsAdvanced.querySelector("summary");
    if (summary) summary.textContent = elements.settingsAdvanced.open ? "詳細設定▲" : "詳細設定▼";
  });
  elements.measureCapacityWarningOpen.addEventListener("click", () => {
    const detected = Number(elements.measureCapacityWarningOpen.dataset.detected);
    const targetProfile = elements.measureCapacityWarningOpen.dataset.profile;
    let formatting = {};
    try { formatting = JSON.parse(elements.measureCapacityWarningOpen.dataset.formatting || "{}"); } catch (_error) { formatting = {}; }
    if ((!Number.isInteger(detected) || detected < 2) && !formatting.hyphenUnit && !formatting.hyphenSpacing) return;
    songChangeWarningEligible = false;
    elements.measureCapacityWarning.hidden = true;
    syncResultRowAlignment();
    if (targetProfile === "sixEight" && CBFSettings.activeProfile() !== "sixEight") {
      const values = CBFSettings.setActiveProfile("sixEight");
      renderSettings(values);
      updateSettingsProfileUI();
      if (removalLinked) {
        elements.removalTargets.value = defaultRemovalTargets(values);
        localStorage.setItem(REMOVAL_STORAGE_KEY, elements.removalTargets.value);
      }
    }
    setSettingsMode("compact");
    requestAnimationFrame(() => {
      const changes = {
        measureCapacity: detected >= 2 ? detected : null,
        hyphenUnit: Number.isInteger(formatting.hyphenUnit) ? formatting.hyphenUnit : null,
        hyphenSpacing: Number.isInteger(formatting.hyphenSpacing) ? formatting.hyphenSpacing : null
      };
      Object.entries(changes).forEach(([key, value]) => {
        const input = $(`#setting-${key}`);
        if (value === null || !input) return;
        if (key === "measureCapacity") input.value = String(detected);
        else input.value = String(value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      $("#setting-measureCapacity")?.focus();
    });
  });
  elements.measureCapacityWarningDismiss.addEventListener("click", () => {
    songChangeWarningEligible = false;
    elements.measureCapacityWarning.hidden = true;
    elements.measureCapacityWarningText.textContent = "";
    syncResultRowAlignment();
  });
  function positionSettingsPanel() {
    Object.assign(elements.settingsPanel.style, { left: "", top: "", width: "", height: "" });
    positionFrameResizeEdges();
    syncResultRowAlignment();
  }
  function positionFrameResizeEdges() {
    document.querySelectorAll(".frame-resize-edge").forEach((edge) => {
      const panelName = edge.dataset.panel || "";
      const row = edge.dataset.row || "";
      const container = panelName === "settings" ? elements.settingsPanel : edge.closest(".editor-card");
      const target = panelName === "settings"
        ? elements.settingsShell
        : container?.classList.contains("correction-card")
          ? elements.correctionShell
          : row === "top"
            ? elements.inputShell
            : row === "final"
              ? elements.finalOutputShell
              : elements.outputShell;
      if (!target || !container) return;
      const targetRect = target.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      const edgeY = edge.dataset.edge === "top" ? targetRect.top : targetRect.bottom;
      edge.style.top = `${Math.round(edgeY - containerRect.top - 4)}px`;
      edge.style.bottom = "auto";
    });
  }
  function saveLayout() {
    // 新表示はつまみを出さず、枠の大きさを別に保存する（js/new/frame-grips.js）。
    // ここで新表示の寸法を測って保存すると、旧表示の左列幅などを壊すので保存しない。
    if (rowEditA10Enabled) return;
    const displayHeight = Number.parseFloat(elements.displaySettingsShell.style.height);
    const settingsHeight = Number.parseFloat(elements.settingsShell.style.height);
    const layout = {
      leftWidth: leftColumnWidth(),
      topHeight: elements.inputShell.getBoundingClientRect().height,
      resultHeight: elements.outputShell.getBoundingClientRect().height,
      finalHeight: elements.finalOutputShell.getBoundingClientRect().height,
      committedHeight: elements.committedOutputShell.classList.contains("committed-collapsed")
        ? Number.parseFloat(elements.workspace.style.getPropertyValue("--committed-editor-height")) || null
        : elements.committedOutputShell.getBoundingClientRect().height,
      displayHeight: Number.isFinite(displayHeight) ? displayHeight : null,
      settingsHeight: Number.isFinite(settingsHeight) ? settingsHeight : null
    };
    localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(layout));
  }
  function resetLayout() {
    ["--left-column-width", "--top-editor-height", "--result-editor-height", "--final-editor-height", "--committed-editor-height"].forEach((property) => elements.workspace.style.removeProperty(property));
    elements.displaySettingsShell.style.removeProperty("height");
    elements.settingsShell.style.removeProperty("height");
    elements.correctionGuide.style.removeProperty("height");
    localStorage.removeItem(LAYOUT_STORAGE_KEY);
    applyTheme("light");
    elements.fontSelect.value = "meiryo";
    applyEditorFont("meiryo");
    applyEditorFontSize(14);
    updateFontCycleButtons();
    elements.scrollSync.checked = true;
    scrollSyncEnabled = true;
    localStorage.setItem(SCROLL_SYNC_STORAGE_KEY, "true");
    elements.addedBackground.checked = true;
    localStorage.setItem(ADDED_BACKGROUND_STORAGE_KEY, "true");
    setDisplaySettingsOpen(false);
    setSettingsMode("compact");
    setSettingsExamplesOpen(false);
    positionSettingsPanel();
    globalThis.CBFLayoutSizeReset?.();
    notify("レイアウトと表示設定を初期化しました。");
  }
  $("#reset-layout").addEventListener("click", () => {
    if (!window.confirm("レイアウトと表示設定を初期化します。よろしいですか？")) return;
    resetLayout();
  });
  function setDisplaySettingsOpen(open, save = true) {
    elements.displaySettingsShell.hidden = false;
    elements.displaySettingsShell.classList.toggle("display-collapsed", !open);
    elements.displaySettingsToggle.textContent = open ? "表示設定▲" : "表示設定▼";
    elements.displaySettingsToggle.setAttribute("aria-expanded", String(open));
    if (save) localStorage.setItem(DISPLAY_PANEL_STORAGE_KEY, String(open));
    requestAnimationFrame(positionSettingsPanel);
  }
  elements.displaySettingsToggle.addEventListener("click", () => setDisplaySettingsOpen(elements.displaySettingsShell.classList.contains("display-collapsed")));
  function restoreLayout() {
    if (rowEditA10Enabled) return; // 旧表示の寸法は新表示に当てはめない
    try {
      const layout = JSON.parse(localStorage.getItem(LAYOUT_STORAGE_KEY) || "null");
      if (!layout) return;
      elements.displaySettingsShell.style.removeProperty("height");
      elements.settingsShell.style.removeProperty("height");
      elements.correctionGuide.style.removeProperty("height");
      if (Number.isFinite(layout.leftWidth)) setLeftColumnWidth(layout.leftWidth);
      if (Number.isFinite(layout.topHeight)) setRowHeight("top", layout.topHeight);
      if (Number.isFinite(layout.resultHeight)) setRowHeight("bottom", layout.resultHeight);
      if (Number.isFinite(layout.finalHeight)) setRowHeight("final", layout.finalHeight);
      if (Number.isFinite(layout.committedHeight)) setRowHeight("committed", layout.committedHeight);
    } catch (_error) { /* 壊れた保存値は既定レイアウトを使う */ }
  }
  const resizeScrollEditors = [elements.correction, elements.input, elements.output, elements.finalOutput, elements.committedOutput, elements.finalPreview].filter(Boolean);
  let columnResizeActive = false;
  let columnResizeScrollPositions = null;
  function captureResizeScrollPositions() {
    return resizeScrollEditors.map((editor) => {
      const maxScrollLeft = Math.max(0, editor.scrollWidth - editor.clientWidth);
      const paddingRight = Number.parseFloat(getComputedStyle(editor).paddingRight) || 0;
      const rightOffset = Math.max(0, maxScrollLeft - editor.scrollLeft);
      return { editor, scrollLeft: editor.scrollLeft, rightOffset, atRightEdge: maxScrollLeft > 0 && rightOffset <= Math.max(2, paddingRight + 2) };
    });
  }
  function restoreResizeScrollPositions(positions) {
    positions.forEach(({ editor, scrollLeft, rightOffset, atRightEdge }) => {
      const maxScrollLeft = Math.max(0, editor.scrollWidth - editor.clientWidth);
      editor.scrollLeft = atRightEdge ? Math.max(0, maxScrollLeft - rightOffset) : Math.min(scrollLeft, maxScrollLeft);
    });
  }
  function beginColumnResize(event) {
    event.preventDefault();
    event.currentTarget?.focus();
    columnResizeActive = true;
    columnResizeScrollPositions = captureResizeScrollPositions();
  }
  function finishColumnResize() {
    const positions = columnResizeScrollPositions || [];
    restoreResizeScrollPositions(positions);
    requestAnimationFrame(() => {
      restoreResizeScrollPositions(positions);
      requestAnimationFrame(() => {
        restoreResizeScrollPositions(positions);
        columnResizeActive = false;
        columnResizeScrollPositions = null;
      });
    });
  }
  // ROW-042 (prototype): with ?rowEditA10=1 the 03 table is narrower than the
  // left column on PC widths, so the column width is read from 02 instead.
  function leftColumnWidth() {
    return (rowEditA10Enabled ? elements.settingsPanel : elements.correctionCard).getBoundingClientRect().width;
  }
  function setLeftColumnWidth(width) {
    const resizeScrollPositions = columnResizeScrollPositions || captureResizeScrollPositions();
    const workspaceWidth = elements.workspace.getBoundingClientRect().width;
    const clamped = Math.max(220, Math.min(width, Math.max(220, workspaceWidth - 10)));
    const current = Number.parseFloat(elements.workspace.style.getPropertyValue("--left-column-width"));
    if (!Number.isFinite(current) || Math.abs(current - clamped) > 1) elements.workspace.style.setProperty("--left-column-width", `${clamped}px`);
    document.querySelectorAll(".column-resize-edge").forEach((edge) => edge.setAttribute("aria-valuenow", String(Math.round(clamped))));
    saveLayout();
    positionSettingsPanel();
    restoreResizeScrollPositions(resizeScrollPositions);
    requestAnimationFrame(() => restoreResizeScrollPositions(resizeScrollPositions));
  }
  document.querySelectorAll(".column-resize-edge").forEach((edge) => {
    let dragStartX = 0;
    let dragStartWidth = 0;
    edge.addEventListener("pointerdown", (event) => {
      beginColumnResize(event);
      dragStartX = event.clientX;
      dragStartWidth = leftColumnWidth();
      edge.classList.add("dragging");
      edge.setPointerCapture(event.pointerId);
    });
    edge.addEventListener("pointermove", (event) => {
      if (!edge.hasPointerCapture(event.pointerId)) return;
      const direction = edge.dataset.column === "inverse" ? -1 : 1;
      setLeftColumnWidth(dragStartWidth + (event.clientX - dragStartX) * direction);
    });
    const endColumnResize = (event) => {
      edge.classList.remove("dragging");
      finishColumnResize();
      if (edge.hasPointerCapture(event.pointerId)) edge.releasePointerCapture(event.pointerId);
    };
    edge.addEventListener("pointerup", endColumnResize);
    edge.addEventListener("pointercancel", endColumnResize);
    edge.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const direction = edge.dataset.column === "inverse" ? -1 : 1;
      setLeftColumnWidth(leftColumnWidth() + (event.key === "ArrowLeft" ? -10 : 10) * direction);
    });
  });
  function setRowHeight(row, height) {
    const variable = row === "top"
      ? "--top-editor-height"
      : row === "final"
        ? "--final-editor-height"
        : row === "committed"
          ? "--committed-editor-height"
          : "--result-editor-height";
    const clamped = Math.max(54, Math.min(height, 1600));
    elements.workspace.style.setProperty(variable, `${clamped}px`);
    saveLayout();
    positionSettingsPanel();
  }
  function setAuxiliaryPanelHeight(panelName, height) {
    const panel = panelName === "display"
      ? elements.displaySettingsShell
      : panelName === "settings"
        ? elements.settingsShell
        : elements.correctionGuide;
    const minimum = panelName === "display" ? 96 : panelName === "settings" ? 44 : 72;
    panel.style.height = `${Math.max(minimum, Math.min(height, 1600))}px`;
    saveLayout();
    positionSettingsPanel();
  }
  document.querySelectorAll(".frame-resize-corner").forEach((handle) => {
    let startX = 0;
    let startY = 0;
    let startWidth = 0;
    let startHeight = 0;
    // Read at use time: the A-10 layout (?rowEditA10=1) puts the side column
    // on the right and turns these corners to "inverse".
    const columnModeOf = () => handle.dataset.column || "none";
    const panelName = handle.dataset.panel || "";
    const row = handle.dataset.row || "";
    const verticalTarget = panelName === "display"
      ? elements.displaySettingsShell
      : panelName === "guide"
        ? elements.correctionGuide
        : row === "top"
          ? elements.inputShell
          : row === "final"
            ? elements.finalOutputShell
            : row === "committed"
              ? elements.committedOutputShell
              : elements.outputShell;
    handle.addEventListener("pointerdown", (event) => {
      beginColumnResize(event);
      startX = event.clientX;
      startY = event.clientY;
      startWidth = leftColumnWidth();
      startHeight = verticalTarget.getBoundingClientRect().height;
      handle.classList.add("dragging");
      handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener("pointermove", (event) => {
      if (!handle.hasPointerCapture(event.pointerId)) return;
      const horizontalDelta = event.clientX - startX;
      const allowColumnResize = !window.matchMedia("(max-width: 699px)").matches;
      const columnMode = columnModeOf();
      if (allowColumnResize && columnMode === "direct") setLeftColumnWidth(startWidth + horizontalDelta);
      if (allowColumnResize && columnMode === "inverse") setLeftColumnWidth(startWidth - horizontalDelta);
      if (panelName) setAuxiliaryPanelHeight(panelName, startHeight + event.clientY - startY);
      else setRowHeight(row, startHeight + event.clientY - startY);
    });
    handle.addEventListener("pointerup", (event) => {
      handle.classList.remove("dragging");
      finishColumnResize();
      if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
    });
    handle.addEventListener("pointercancel", () => finishColumnResize());
    handle.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
      event.preventDefault();
      const columnMode = columnModeOf();
      if (["ArrowLeft", "ArrowRight"].includes(event.key) && columnMode !== "none" && !window.matchMedia("(max-width: 699px)").matches) {
        let delta = event.key === "ArrowLeft" ? -10 : 10;
        if (columnMode === "inverse") delta *= -1;
        setLeftColumnWidth(leftColumnWidth() + delta);
      }
      if (["ArrowUp", "ArrowDown"].includes(event.key)) {
        const height = verticalTarget.getBoundingClientRect().height + (event.key === "ArrowUp" ? -10 : 10);
        if (panelName) setAuxiliaryPanelHeight(panelName, height);
        else setRowHeight(row, height);
      }
    });
  });
  document.querySelectorAll(".frame-resize-edge").forEach((edge) => {
    let startY = 0;
    let startHeight = 0;
    const row = edge.dataset.row || "";
    const panelName = edge.dataset.panel || "";
    const verticalTarget = panelName === "settings"
      ? elements.settingsShell
      : row === "top"
        ? elements.inputShell
        : row === "final"
          ? elements.finalOutputShell
          : elements.outputShell;
    const direction = edge.dataset.edge === "top" ? -1 : 1;
    const endDrag = (event) => {
      edge.classList.remove("dragging");
      if (edge.hasPointerCapture(event.pointerId)) edge.releasePointerCapture(event.pointerId);
    };
    edge.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      startY = event.clientY;
      startHeight = verticalTarget.getBoundingClientRect().height;
      edge.classList.add("dragging");
      edge.setPointerCapture(event.pointerId);
    });
    edge.addEventListener("pointermove", (event) => {
      if (!edge.hasPointerCapture(event.pointerId)) return;
      const height = startHeight + (event.clientY - startY) * direction;
      if (panelName) setAuxiliaryPanelHeight(panelName, height);
      else setRowHeight(row, height);
    });
    edge.addEventListener("pointerup", endDrag);
    edge.addEventListener("pointercancel", endDrag);
    edge.addEventListener("keydown", (event) => {
      if (!["ArrowUp", "ArrowDown"].includes(event.key)) return;
      event.preventDefault();
      const height = verticalTarget.getBoundingClientRect().height + (event.key === "ArrowUp" ? -10 : 10) * direction;
      if (panelName) setAuxiliaryPanelHeight(panelName, height);
      else setRowHeight(row, height);
    });
  });

  const savedInput = localStorage.getItem(INPUT_STORAGE_KEY);
  let savedCorrection = localStorage.getItem(CORRECTION_STORAGE_KEY);
  try {
    const savedIds = JSON.parse(localStorage.getItem(SOURCE_LINE_IDS_STORAGE_KEY) || "[]");
    sourceLineIds = Array.isArray(savedIds) ? savedIds : [];
  } catch (_error) { sourceLineIds = []; }
  try {
    outputOverrides = CBFOutputOverrides.sanitize(JSON.parse(localStorage.getItem(OUTPUT_OVERRIDES_STORAGE_KEY) || "{}"));
  } catch (_error) { outputOverrides = {}; }
  try {
    const savedRowModes = JSON.parse(localStorage.getItem(ROW_ADOPTION_MODES_STORAGE_KEY) || "[]");
    rowAdoptionModes = Array.isArray(savedRowModes) ? savedRowModes.map((mode) => ROW_MODE_LABELS[mode] ? mode : "") : [];
  } catch (_error) { rowAdoptionModes = []; }
  if (savedCorrection !== null && localStorage.getItem(CORRECTION_SYNTAX_VERSION_KEY) !== "2") {
    savedCorrection = CBFCorrectionInput.migrateLegacyText(savedCorrection);
    localStorage.setItem(CORRECTION_STORAGE_KEY, savedCorrection);
  }
  localStorage.setItem(CORRECTION_SYNTAX_VERSION_KEY, "2");
  let migratedLegacyNoEditRows = false;
  if (savedCorrection !== null) {
    const savedRows = savedCorrection.split(/\r\n|\r|\n/);
    savedRows.forEach((line, index) => {
      if (line.trim().toLowerCase() !== "n") return;
      rowAdoptionModes[index] = "source";
      savedRows[index] = "";
      migratedLegacyNoEditRows = true;
    });
    if (migratedLegacyNoEditRows) {
      savedCorrection = savedRows.join("\n");
      localStorage.setItem(CORRECTION_STORAGE_KEY, savedCorrection);
      persistRowAdoptionModes();
    }
  }
  const loadedSettings = CBFSettings.load();
  if (window.ChordWikiTranspose) {
    window.ChordWikiTranspose.fillTransposeSelect(elements.previewTranspose);
    window.ChordWikiTranspose.fillTransposeSelect(elements.previewTransposeMain);
  }
  const migratedInput = savedInput === null ? INITIAL_INPUT : savedInput.replace("{comment Bar Formatterの機能確認用ダミー歌詞です}", "{comment:ChordWiki Bar Formatterの機能確認用ダミー歌詞です}");
  elements.input.value = migratedInput;
  normalizeSourceLineIds();
  syncManualOutputLinesFromOverrides();
  persistOutputLayer();
  lastConvertedInputLines = elements.input.value.split(/\r\n|\r|\n/);
  elements.committedOutput.value = localStorage.getItem(COMMITTED_OUTPUT_STORAGE_KEY) || "";
  setCommittedOutputOpen(false);
  if (savedInput !== null && migratedInput !== savedInput) localStorage.setItem(INPUT_STORAGE_KEY, migratedInput);
  elements.correction.value = savedCorrection === null ? INITIAL_CORRECTION : savedCorrection;
  resetCorrectionHistory();
  correctionSlotCounts = elements.correction.value.split(/\r\n|\r|\n/).map((line) => CBFCorrectionInput.groups(line).length);
  applyTheme(localStorage.getItem(THEME_STORAGE_KEY) || "light", false);
  const savedFont = localStorage.getItem(FONT_STORAGE_KEY) || "meiryo";
  elements.fontSelect.value = editorFonts.some((font) => font.value === savedFont) ? savedFont : "meiryo";
  applyEditorFont(elements.fontSelect.value);
  updateFontCycleButtons();
  applyEditorFontSize(localStorage.getItem(FONT_SIZE_STORAGE_KEY) || 14);
  scrollSyncEnabled = localStorage.getItem(SCROLL_SYNC_STORAGE_KEY) !== "false";
  elements.scrollSync.checked = scrollSyncEnabled;
  // 文字色付けと太字コードは常に有効（設定は置かない）
  document.documentElement.classList.add("colorized-editors", "bold-chords");
  elements.addedBackground.checked = localStorage.getItem(ADDED_BACKGROUND_STORAGE_KEY) !== "false";
  elements.plainEditBars.checked = localStorage.getItem(PLAIN_EDIT_BARS_STORAGE_KEY) === "true";
  elements.finalBarsThrough.checked = localStorage.getItem(FINAL_BARS_THROUGH_STORAGE_KEY) === "true";
  elements.previewTranspose.value = String(Math.max(window.ChordWikiTranspose.transposeMin, Math.min(window.ChordWikiTranspose.transposeMax, Number(localStorage.getItem(PREVIEW_TRANSPOSE_STORAGE_KEY)) || 0)));
  const savedPreviewSpelling = localStorage.getItem(PREVIEW_SPELLING_STORAGE_KEY) || "preserve";
  elements.previewSpelling.value = ["preserve", "sharp", "flat"].includes(savedPreviewSpelling) ? savedPreviewSpelling : "preserve";
  syncPreviewControlMirrors();
  updatePreviewTransposeButtons();
  const savedTheoretical = localStorage.getItem(PREVIEW_THEORETICAL_STORAGE_KEY);
  elements.previewTheoretical.checked = savedTheoretical === null ? true : savedTheoretical === "true";
  try {
    const savedKeySections = JSON.parse(localStorage.getItem(PREVIEW_KEY_SECTIONS_STORAGE_KEY) || "[]");
    keySectionSettings = Array.isArray(savedKeySections) ? savedKeySections : [];
  } catch (_error) { keySectionSettings = []; }
  removalLinked = localStorage.getItem(REMOVAL_LINKED_STORAGE_KEY) !== "false";
  elements.removalLinked.checked = removalLinked;
  elements.removalTargets.value = removalLinked
    ? defaultRemovalTargets(loadedSettings)
    : (localStorage.getItem(REMOVAL_STORAGE_KEY) ?? String(loadedSettings.hyphenUnit));
  {
    const savedLyricHyphenMode = localStorage.getItem(LYRIC_HYPHEN_MODE_STORAGE_KEY);
    elements.lyricHyphenMode.value = ["show", "target", "minimize", "all"].includes(savedLyricHyphenMode)
      ? savedLyricHyphenMode
      : (localStorage.getItem(LEGACY_HIDE_LYRIC_HYPHENS_STORAGE_KEY) === "true" ? "minimize" : "target");
    updateLyricHyphenControls();
  }
  {
    const savedDisplayPanel = localStorage.getItem(DISPLAY_PANEL_STORAGE_KEY);
    setDisplaySettingsOpen(savedDisplayPanel === "true", false);
  }
  {
    const savedSettingsExamples = localStorage.getItem(SETTINGS_EXAMPLES_OPEN_STORAGE_KEY);
    setSettingsExamplesOpen(savedSettingsExamples === "true", false);
  }
  restoreLayout();
  renderSettings(loadedSettings);
  setSettingsMode(window.matchMedia("(max-width: 699px)").matches ? "closed" : "compact");
  updateSettingsProfileUI();
  showScorePreview();
  updateCount(elements.input, elements.inputCount);
  updateCount(elements.output, elements.outputCount);
  updateCount(elements.committedOutput, elements.committedOutputCount);
  let syncingScroll = false;
  const suppressedScrollEditors = new WeakMap();
  const suppressNextScrollEvent = (editor, top, left) => {
    if (!editor || (editor.scrollTop === top && editor.scrollLeft === left)) return;
    suppressedScrollEditors.set(editor, { top, left });
    editor.scrollTop = top;
    editor.scrollLeft = left;
  };
  const scrollProgress = (editor, axis) => {
    if (!editor) return 0;
    const current = axis === "left" ? editor.scrollLeft : editor.scrollTop;
    const max = axis === "left"
      ? Math.max(0, editor.scrollWidth - editor.clientWidth)
      : Math.max(0, editor.scrollHeight - editor.clientHeight);
    return max ? Math.max(0, Math.min(1, current / max)) : 0;
  };
  const scrollPositionForProgress = (editor, axis, progress) => {
    if (!editor) return 0;
    const max = axis === "left"
      ? Math.max(0, editor.scrollWidth - editor.clientWidth)
      : Math.max(0, editor.scrollHeight - editor.clientHeight);
    return max * Math.max(0, Math.min(1, progress));
  };
  function isEditorScrollbarPoint(event, editor) {
    if (!event || event.target !== editor) return false;
    const rect = editor.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    return x >= editor.clientWidth || y >= editor.clientHeight;
  }
  function isEditorScrollbarClick(event, editor) {
    return event?.type === "click" && isEditorScrollbarPoint(event, editor);
  }
  const scrollEditors = [elements.correction, elements.input, elements.output, elements.finalOutput];
  const scrollbarFocusEditors = new WeakSet();
  window.addEventListener("resize", syncCorrectionScrollbarWidth);
  [
    [elements.correction, elements.correctionLines],
    [elements.input, elements.inputLines],
    [elements.output, elements.outputLines],
    [elements.finalOutput, elements.finalOutputLines]
  ].forEach(([editor, gutter]) => {
    const positionEvents = editor === elements.correction ? ["click", "keyup", "focus"] : ["click", "keyup", "select", "focus"];
    editor.addEventListener("pointerdown", (event) => {
      if (isEditorScrollbarPoint(event, editor)) scrollbarFocusEditors.add(editor);
    });
    editor.addEventListener("pointerup", () => scrollbarFocusEditors.delete(editor));
    editor.addEventListener("pointercancel", () => scrollbarFocusEditors.delete(editor));
    positionEvents.forEach((eventName) => editor.addEventListener(eventName, (event) => {
      if (eventName === "focus" && scrollbarFocusEditors.has(editor)) return;
      if (eventName === "click" && isEditorScrollbarClick(event, editor)) return;
      updateActivePosition(editor, gutter, true, eventName);
    }));
    editor.addEventListener("focus", () => editor.parentElement.classList.add("editing-active"));
    editor.addEventListener("blur", () => {
      editor.parentElement.classList.remove("editing-active");
      updateEditorHighlight(editor);
    });
    editor.addEventListener("scroll", () => {
      const suppressedPosition = suppressedScrollEditors.get(editor);
      const suppressed = suppressedPosition
        && suppressedPosition.top === editor.scrollTop
        && suppressedPosition.left === editor.scrollLeft;
      if (suppressed) suppressedScrollEditors.delete(editor);
      if (editor === elements.correction) {
        gutter.scrollTop = 0;
        syncCorrectionModeScroll(editor.scrollTop);
      } else {
        gutter.scrollTop = editor.scrollTop;
      }
      if (editor === elements.correction && elements.correctionGrid) {
        elements.correctionGrid.style.setProperty("--correction-grid-scroll-top", `${editor.scrollTop}px`);
      }
      syncHighlightScroll(editor);
      if (columnResizeActive) return;
      if ([elements.correction, elements.output].includes(editor) && !mobileProgrammaticScroll && !syncingScroll && !restoringPasteScroll && window.matchMedia("(max-width: 699px)").matches) mobileLinkedScrollPaused = true;
      if (suppressed || syncingScroll || restoringPasteScroll) return;
      const correctionResultPair = [elements.correction, elements.output];
      const syncTargets = scrollSyncEnabled
        ? editor === elements.input
          ? [elements.input, elements.output, elements.correction, elements.finalOutput]
          : scrollEditors
        : correctionResultPair.includes(editor) ? correctionResultPair : [editor];
      if (syncTargets.length === 1) return;
      const topProgress = scrollProgress(editor, "top");
      const leftProgress = scrollProgress(editor, "left");
      syncingScroll = true;
      syncTargets.forEach((other) => {
        const nextTop = scrollPositionForProgress(other, "top", topProgress);
        const nextLeft = scrollPositionForProgress(other, "left", leftProgress);
        suppressNextScrollEvent(other, nextTop, nextLeft);
        if (other === elements.correction) {
          gutterByEditor.get(other).scrollTop = 0;
          syncCorrectionModeScroll(nextTop);
        } else {
          gutterByEditor.get(other).scrollTop = nextTop;
        }
        syncHighlightScroll(other);
      });
      if (scrollSyncEnabled && elements.finalOutputShell.classList.contains("preview-mode")) {
        suppressNextScrollEvent(
          elements.finalPreview,
          scrollPositionForProgress(elements.finalPreview, "top", topProgress),
          scrollPositionForProgress(elements.finalPreview, "left", leftProgress)
        );
      }
      requestAnimationFrame(() => { syncingScroll = false; });
    });
  });
  ["click", "keyup", "select", "focus"].forEach((eventName) => elements.committedOutput.addEventListener(eventName, () => updateActivePosition(elements.committedOutput, elements.committedOutputLines, true)));
  elements.committedOutput.addEventListener("focus", () => elements.committedOutput.parentElement.classList.add("editing-active"));
  elements.committedOutput.addEventListener("blur", () => {
    elements.committedOutput.parentElement.classList.remove("editing-active");
    updateEditorHighlight(elements.committedOutput);
  });
  elements.finalPreview.addEventListener("scroll", () => {
    const suppressedPosition = suppressedScrollEditors.get(elements.finalPreview);
    const suppressed = suppressedPosition
      && suppressedPosition.top === elements.finalPreview.scrollTop
      && suppressedPosition.left === elements.finalPreview.scrollLeft;
    if (suppressed) suppressedScrollEditors.delete(elements.finalPreview);
    // The score preview is a follower. Its visual line height differs from
    // the editors, so it must not drive the row-edit gutter or the result
    // editor back to a raw scrollTop position.
  });
  updateLineNumbers(elements.correction, elements.correctionLines);
  updateCorrectionModes();
  const narrowLayout = window.matchMedia("(max-width: 699px)");
  const closeCorrectionGuideOnNarrowLayout = () => {
    if (!narrowLayout.matches) return;
    correctionGuideItems.forEach((item) => { item.open = false; });
    updateGuideToggleAll();
  };
  const setMobileOutputSettingsOpen = (open) => {
    elements.outputSettingsMobile.open = open;
    elements.outputSettingsToggle.setAttribute("aria-expanded", String(open));
    elements.outputSettingsToggle.textContent = open ? "表示設定▲" : "表示設定▼";
  };
  const setMobilePreviewSettingsOpen = (open) => {
    elements.previewSettingsMobile.open = open;
    elements.previewSettingsToggle.setAttribute("aria-expanded", String(open));
    elements.previewSettingsToggle.textContent = open ? "表示設定▲" : "表示設定▼";
  };
  const applyMobileSectionCollapse = () => {
    if (narrowLayout.matches) {
      setMobileOutputSettingsOpen(true);
      setMobilePreviewSettingsOpen(true);
    } else {
      setMobileOutputSettingsOpen(true);
      setMobilePreviewSettingsOpen(true);
    }
  };
  elements.outputSettingsToggle.addEventListener("click", () => {
    setMobileOutputSettingsOpen(!elements.outputSettingsMobile.open);
  });
  elements.previewSettingsToggle.addEventListener("click", () => {
    setMobilePreviewSettingsOpen(!elements.previewSettingsMobile.open);
  });
  narrowLayout.addEventListener("change", closeCorrectionGuideOnNarrowLayout);
  narrowLayout.addEventListener("change", applyMobileSectionCollapse);
  closeCorrectionGuideOnNarrowLayout();
  applyMobileSectionCollapse();
  updateLineNumbers(elements.input, elements.inputLines);
  updateLineNumbers(elements.output, elements.outputLines);
  updateLineNumbers(elements.finalOutput, elements.finalOutputLines);
  updateLineNumbers(elements.committedOutput, elements.committedOutputLines);
  convert({ refreshCorrections: migratedLegacyNoEditRows });
  const musicXmlHandoffText = consumeMusicXmlHandoff('formatter');
  if (musicXmlHandoffText) {
    const hasExistingInput = Boolean(elements.input.value.trim()) && elements.input.value !== INITIAL_INPUT;
    if (!hasExistingInput) applyMusicXmlHandoff(musicXmlHandoffText);
    else if (elements.musicXmlHandoffDialog?.showModal) {
      elements.musicXmlHandoffDialog.addEventListener("close", () => {
        if (elements.musicXmlHandoffDialog.returnValue === "yes") applyMusicXmlHandoff(musicXmlHandoffText);
      }, { once: true });
      elements.musicXmlHandoffDialog.showModal();
    }
  }
  syncResultRowAlignment();
  if ("ResizeObserver" in window) {
    const resultAlignmentObserver = new ResizeObserver(syncResultRowAlignment);
    [elements.correctionHeading, elements.correctionContext, elements.outputHeading, elements.measureCapacityWarning, elements.removalControls].forEach((element) => resultAlignmentObserver.observe(element));
    const settingsLayoutObserver = new ResizeObserver(positionSettingsPanel);
    [elements.inputShell, elements.fontPanel, elements.settingsShell].forEach((element) => settingsLayoutObserver.observe(element));
  }
  positionSettingsPanel();
  window.addEventListener("resize", () => { positionSettingsPanel(); syncResultRowAlignment(); });
  const crashRecovery = historyStore.getCrash();
  if (crashRecovery) {
    const currentUpdatedAt = Number(localStorage.getItem(CURRENT_STATE_UPDATED_AT_KEY) || 0);
    if (CBFHistoryStore.shouldRestoreCrash(crashRecovery, collectSnapshot(), currentUpdatedAt)) {
      restoreSnapshot(CBFHistoryStore.fillFromCurrent(crashRecovery, collectSnapshot()));
      notify("前回の作業を自動復元しました。");
    }
    historyStore.clearCrash();
  }
}());
