"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
global.window = global;
require("../js/core/converter.js");

const source = "[GM7][GM7][Am7][D7][GM7][GM7][Am7][D7]";
const base = {
  hyphenUnit: 4,
  measureCapacity: 8,
  hyphenSpacing: 4,
  shortFractionPrepose: 1,
  showContinuationChord: 0
};

function completed(code, settings) {
  const converted = CBFConverter.convertChordText(source, settings, [code]);
  return CBFConverter.renderCompletedOutput(converted.output, [], settings.hyphenSpacing).output;
}

assert.strictEqual(
  completed("4*s44*s44*s44*s4", { ...base, measureCapacity: 4 }),
  "|[GM7]---=[GM7]=|----|[Am7]---=[D7]=|----|[GM7]---=[GM7]=|----|[Am7]---=[D7]=|----|"
);
assert.strictEqual(
  completed("79797979", base),
  "|[GM7]---- ---[GM7]-|---- ----|[Am7]---- ---[D7]-|---- ----|[GM7]---- ---[GM7]-|---- ----|[Am7]---- ---[D7]-|---- ----|"
);
assert.strictEqual(
  completed("4*s44*s44*s44*s4", base),
  "|[GM7]---=[GM7]= ----|[Am7]---=[D7]= ----|[GM7]---=[GM7]= ----|[Am7]---=[D7]= ----|"
);
assert.strictEqual(
  completed("*7*9*7*9*7*9*7*9", { ...base, measureCapacity: 16 }),
  "|[GM7]==== ===[GM7]= ==== ====|[Am7]==== ===[D7]= ==== ====|[GM7]==== ===[GM7]= ==== ====|[Am7]==== ===[D7]= ==== ====|"
);

const incompleteLeadingSync = CBFConverter.convertChordText("[GM7][GM7][Am7][D7]", { ...base, measureCapacity: 4 }, ["s"]);
assert.strictEqual(CBFConverter.renderCompletedOutput(incompleteLeadingSync.output, [], 4).output, "|[GM7]----|[GM7]----|[Am7]----|[D7]----|");
assert.strictEqual(incompleteLeadingSync.corrections, "s");
assert.strictEqual(incompleteLeadingSync.correctionErrors.length, 1, "s alone is an incomplete leading-sync expression, not an all-row command");

const automatic = CBFConverter.convertChordText("[C][G]", base, []);
const noEdit = CBFConverter.convertChordText("[C][G]", base, ["n"]);
assert.strictEqual(noEdit.output, automatic.output);
assert.strictEqual(noEdit.corrections, "n");

assert.strictEqual(
  CBFConverter.convertChordText("[|][F]編集[G]お疲れ[|]", base, ["4s4"]).output,
  "[|][F][---]編集[G][-]お[----]疲れ[|]",
  "a full-hyphen syncopation preposes the short marker and its lyric before the remaining four-hyphen span"
);

assert.strictEqual(
  CBFConverter.inferBeatCodeFromRenderedLine("[|][GM7][---=][GM7][=][----][|]", "44", base),
  "4*s4"
);
assert.strictEqual(CBFConverter.renderWithBeatCode("[C]", "h", base).body.match(/-/g).length, 24);
assert.strictEqual(CBFConverter.renderWithBeatCode("[C]", "i", base).body.match(/-/g).length, 32);

const syncLyricSource = "[G#m7]怒らせちゃうの[C#m7]なんで？";
const syncLyricConverted = CBFConverter.convertChordText(syncLyricSource, { ...base, measureCapacity: 4, shortFractionPrepose: 1 }, ["4*s4"]);
assert.strictEqual(syncLyricConverted.corrections, "4*s4", "the visible correction keeps the user-entered half-hyphen syncopation");
assert.strictEqual(syncLyricConverted.automaticCorrections, "44", "the automatic baseline remains separate from the user-entered syncopation");
assert.strictEqual(
  syncLyricConverted.output,
  "[|][G#m7][---=]怒らせちゃうの[C#m7][=]な[|][----]んで？[|]",
  "syncopation preposes the first lyric character across the measure boundary when enabled"
);
assert.strictEqual(
  CBFConverter.convertChordText(syncLyricSource, { ...base, measureCapacity: 4, shortFractionPrepose: 0 }, ["4*s4"]).output,
  "[|][G#m7][---=]怒らせちゃうの[C#m7][=][|][----]なんで？[|]",
  "syncopation leaves the lyric after the boundary when prepose is disabled"
);

const authoredSyncSource = "だって[|][AM7]笑われてるから　[|][AM7]笑ってみたけど　[|][G#m7][---=]怒らせちゃうの[C#m7][=]な[|][----]んで？[|]";
const authoredSync = CBFConverter.convertChordText(authoredSyncSource, { ...base, measureCapacity: 4 });
assert.strictEqual(authoredSync.corrections, "444*s4", "authored half-hyphen syncopation is inferred into the automatic row correction");
assert.strictEqual(
  authoredSync.output,
  authoredSyncSource,
  "authored syncopation does not gain a bar before its second chord"
);

const authoredCodeOnlySyncSource = "|[GM7]---=[GM7]=|----|[Am7]---=[D7]=|----|[GM7]---=[GM7]=|----|[Am7]---=[D7]=|----|";
const authoredCodeOnlySync = CBFConverter.convertChordText(authoredCodeOnlySyncSource, { ...base, measureCapacity: 4 });
assert.strictEqual(authoredCodeOnlySync.corrections, "4*s44*s44*s44*s4", "code-only authored half-hyphen syncopation is inferred into row correction");
assert.strictEqual(
  CBFConverter.renderCompletedOutput(authoredCodeOnlySync.output, [], 4).output,
  authoredCodeOnlySyncSource,
  "code-only authored syncopation keeps paired chords inside the same measure"
);

// 記号の早見表は新表示（index.html）と旧表示・スマホ幅（old.html）で同じ内容にする（ROW-003）
const readGuide = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8")
  .match(/<aside class="correction-input-guide[\s\S]*?<\/aside>/)[0]
  .replace(/\r\n/g, "\n");
const unescapeHtml = (value) => value.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const guideMarkup = readGuide("old.html");
const stripIndent = (value) => value.slice(value.indexOf("<header"), value.indexOf('<div class="column-resize-edge')).replace(/\n\s+/g, "\n");
assert.strictEqual(stripIndent(readGuide("index.html")), stripIndent(guideMarkup), "both screens keep the same symbol guide");
const guideText = unescapeHtml(guideMarkup.replace(/<[^>]+>/g, "").replace(/\s+/g, " "));
assert(!guideText.includes("簡易版"));
assert(!guideMarkup.includes("guide-toggle-all"), "every symbol is visible without an expand button");
const guideRows = [...guideMarkup.matchAll(/<li class="guide-symbol" data-chords="(\d)">(.*?)<\/li>/g)];
assert.strictEqual(guideRows.length, 10);
const guideOrder = guideRows.map(([, , row]) => unescapeHtml(row.match(/<code class="guide-key">([^<]+)<\/code>/)[1]));
assert.deepStrictEqual(guideOrder, ["0～9", "a～i", "*", "^", "@", "s", "*s", "|", "/", "x"]);
assert.deepStrictEqual(
  [...guideMarkup.matchAll(/<h4 id="guide-group-[a-z]+">([^<]+?) <span>/g)].map((match) => match[1]),
  ["長さ", "アクセント・白玉", "食い", "小節線"]
);
// 表に書いた結果は、その入力例を実際に変換した結果と一致する
const guideSources = { 2: "[C]あさの[G]ひかり", 4: "[C]あさの[G]ひかりに[Am]ゆれる[F]かぜ" };
guideRows.forEach(([, chords, row]) => {
  assert(/<p class="guide-meaning"><strong>[^<]+<\/strong><small>[^<]+<\/small><\/p>/.test(row));
  const code = unescapeHtml(row.match(/<code class="guide-try">([^<]+)<\/code>/)[1]);
  const shown = [...row.matchAll(/<span class="guide-score-marks">(.*?)<\/span><span class="guide-score-lyric">(.*?)<\/span>/g)]
    .map(([, marks, lyric]) => [...marks.matchAll(/<b[^>]*>(.*?)<\/b>/g)].map((mark) => `[${unescapeHtml(mark[1])}]`).join("") + (lyric === "&nbsp;" ? "" : unescapeHtml(lyric)))
    .join("");
  const converted = CBFConverter.convertChordText(guideSources[chords], base, [code]);
  const expected = CBFConverter.renderCompletedOutput(converted.output, [], base.hyphenSpacing).output;
  assert.strictEqual(shown, expected, `symbol guide example ${code}`);
  assert(unescapeHtml(row).includes(`結果 ${expected}"`), `symbol guide label ${code}`);
});
assert(guideText.includes("a=10、b=11、c=12、d=13、e=14、f=15、g=16、h=24、i=32"));
assert(guideText.includes("次のコードをハイフン1個分早く鳴らします。小節線の位置は動かしません。行頭にも入力できます。"));
assert(guideText.includes("不足した右端は自動値を使います。1文字だけでも全コードへ繰り返しません。"));
assert(guideText.includes("選択中の文字をBackspaceかDeleteで削除します。"));
assert(!guideText.includes("[----] or ----"));
assert(!guideText.includes("0はハイフンなしです。"));
assert(!guideText.includes("数字の4は、イコールの個数です。"));
const deletedBar = window.CBFConverter.convertChordText("[G][C]", base, ["42x"]);
assert.strictEqual(deletedBar.output, "[|][G][----][C][--]");
const anchoredBar = window.CBFConverter.convertChordText("[G][G#dim][C][G/B]", base, ["22|44"]);
assert.strictEqual(anchoredBar.output, "[G][--][G#dim][--][|][C][----][G/B][----][|]");
assert(!anchoredBar.output.includes("[C][----][|][G/B]"));
const pickupBar = CBFConverter.convertChordText("[G/B]--|[C]----[D]----|", base, ["2/44"]);
assert.strictEqual(pickupBar.output, "[G/B][--][|][C][----][D][----][|]");
const multiChordPickup = CBFConverter.convertChordText("[C]--[G/B]--|[A]----[Bm]----|", base, ["22/44"]);
assert.strictEqual(multiChordPickup.output, "[C][--][G/B][--][|][A][----][Bm][----][|]");
const unevenMultiChordPickup = CBFConverter.convertChordText("[G/B]--[C]-|[A]----[Bm]----|", base, ["21/44"]);
assert.strictEqual(unevenMultiChordPickup.output, "[G/B][--][C][-][|][A][----][Bm][----][|]");
assert.strictEqual(CBFConverter.renderWithBeatCode("[G/B]--[C]-|[D]----[Em]----|", "3/44", base).ok, false, "a pickup marker cannot span multiple chord slots");

const fullHyphenSync = CBFConverter.convertChordText("[A][Bm7][C#m7][D]", { ...base, measureCapacity: 8 }, ["4s44s4"]);
assert.strictEqual(CBFConverter.renderCompletedOutput(fullHyphenSync.output, [], 4).output, "|[A]---[Bm7]---- -|[C#m7]---[D]---- -|");
const leadingHalfSync = CBFConverter.convertChordText("[A][Bm7][C#m7][D]", { ...base, measureCapacity: 8 }, ["*s44*s44"]);
assert.strictEqual(CBFConverter.renderCompletedOutput(leadingHalfSync.output, [], 4).output, "[A]=|----[Bm7]---=[C#m7]=|----[D]----|");
const leadingFullSync = CBFConverter.convertChordText("[A][Bm7][C#m7][D]", { ...base, measureCapacity: 8 }, ["s44s44"]);
assert.strictEqual(CBFConverter.renderCompletedOutput(leadingFullSync.output, [], 4).output, "[A]-|----[Bm7]---[C#m7]-|----[D]----|");
assert.strictEqual(CBFConverter.inferBeatCodeFromRenderedLine("[A][=][|][----][Bm7][---=][C#m7][=][|][----][D][----][|]", "4444", base), "*s44*s44");
assert.strictEqual(CBFConverter.inferBeatCodeFromRenderedLine("[A][-][|][----][Bm7][---][C#m7][-][|][----][D][----][|]", "4444", base), "s44s44");

console.log("PASS: full/half/leading syncopation, no-edit, inference, compact length codes and readable guide");
