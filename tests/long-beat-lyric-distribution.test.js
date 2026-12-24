"use strict";

const assert = require("assert");
global.window = global;
require("../js/core/converter.js");

const settings = {
  hyphenUnit: 4,
  measureCapacity: 6,
  hyphenSpacing: 3,
  shortFractionPrepose: 1,
  longBeatLyricPlacement: 1,
  showContinuationChord: 0
};

const fractionalBoundaryCases = [
  ["[F#m]ようこ[D]そ　[E]ここは[A]Yes！東[E/G#]京",
    "[|][F#m][----]ようこ[D][---]そ　[E][-]こ[|][---]こは[A][-]Yes！[--]東[E/G#][--]京[|]"],
  ["[F#m]おのお[D]の　のス[E]タイル[A]で[E/G#]",
    "[|][F#m][----]おのお[D][---]の　のス[E][-]タ[|][---]イル[A][-]で[--][E/G#][--][|]"]
];
const fractionalBoundarySettings = { ...settings, measureCapacity: 8, hyphenSpacing: 4, longBeatLyricPlacement: 2 };
for (const [lyric, splitLyric] of [["　abc", "　abc[--]"], ["か　きく", "か　き[--]く"]]) {
  const input = `[C]甲[Dm]乙[E7]${lyric}[F]丙[G/B]丁`;
  const actual = CBFConverter.convertChordText(input, fractionalBoundarySettings, ["12345"]).output;
  assert.strictEqual(actual, `[|][C][-]甲[Dm][--]乙[E7][-]${splitLyric}[F][--]丙[|][--][G/B][--]丁[---][|]`,
    "a short grid split must preserve leading and internal authored full-width spaces");
  assert.strictEqual(actual.replace(/\[[^\]]*\]/g, ""), input.replace(/\[[^\]]*\]/g, ""));
  assert.strictEqual((actual.match(/-/g) || []).length, 15, "12345 keeps its fifteen hyphens");
}
const leadingSpaceInput = "[C]x[D]y[E]　abc[A]z[G]q";
assert.strictEqual(
  CBFConverter.convertChordText(leadingSpaceInput, fractionalBoundarySettings, ["43432"]).output.replace(/\[[^\]]*\]/g, ""),
  "xy　abczq",
  "pickup distribution must preserve leading authored full-width spaces without duplicating a grapheme"
);
for (const [input, expected] of fractionalBoundaryCases) {
  const actual = CBFConverter.convertChordText(input, fractionalBoundarySettings, ["43432"]).output;
  assert.strictEqual(actual, expected, "43432 must keep the pickup lyric and the following 1+2 grid split");
  assert.strictEqual(actual.replace(/\[[^\]]*\]/g, ""), input.replace(/\[[^\]]*\]/g, ""), "authored lyrics must stay intact");
  assert.strictEqual((actual.match(/-/g) || []).length, 16, "43432 must preserve all sixteen hyphens");
}
for (let repeat = 0; repeat < 3; repeat += 1) {
  const input = fractionalBoundaryCases.map(([line]) => line).join("\n");
  CBFConverter.convertChordText(input, { ...fractionalBoundarySettings, hyphenSpacing: 3 }, ["43432", "43432"]);
  const actual = CBFConverter.convertChordText(input, fractionalBoundarySettings, ["43432", "43432"]).output;
  const expected = fractionalBoundaryCases.map(([, line]) => line).join("\n");
  assert.strictEqual(actual, expected, "repeated conversion after switching back to four-hyphen spacing must be stable");
  assert.strictEqual(CBFConverter.renderCompletedOutput(actual, [4], 4).output, expected, "mixed rhythm must retain its four-hyphen markers");
}

// A normal four-hyphen duration starts one hyphen before the bar line.
// Fractional prepose must reserve one grapheme before distributing the rest.
for (const [lyric, first, rest] of [["ここは", "こ", "こは"], ["タイル", "タ", "イル"]]) {
  for (const placement of [0, 1, 2, 3, 4]) {
    const actual = CBFConverter.convertChordText(
      `[F#m]あいう[D]え　[E]${lyric}[A]お[E/G#]か`,
      { ...settings, measureCapacity: 8, hyphenSpacing: 4, longBeatLyricPlacement: placement },
      ["43452"]
    ).output;
    assert.ok(actual.includes(`[E][-]${first}[|][---]${rest}[A]`),
      `fractional prepose must reserve one grapheme across the bar (mode ${placement}): ${actual}`);
    assert.strictEqual((actual.match(/-/g) || []).length, 18, "row correction durations must remain 4+3+4+5+2");
    assert.strictEqual(actual.replace(/\[[^\]]*\]/g, ""), `あいうえ　${lyric}おか`, "lyric text must stay intact");
  }
}

const source = "長（な[Fm]が）い旅（た[Bb]び）の途中　君[DbM7]に出逢い　うつ[Eb]ろう景色";

const frontBack = CBFConverter.convertChordText(source, settings, ["cccc"]);
assert.strictEqual(
  frontBack.output,
  "長（な[|][Fm][---]が）い[---][|][---][---]旅（た[|][Bb][---]び）の途中　[---][|][---][---]君[|][DbM7][---]に出逢い　[---][|][---][---]うつ[|][Eb][---]ろう[---][|][---][---]景色[|]",
  "recommended mode should put lyric halves on the first and last visible markers"
);

const unchanged = CBFConverter.convertChordText(
  source,
  { ...settings, longBeatLyricPlacement: -1 },
  ["cccc"]
);
assert.strictEqual(
  unchanged.output,
  "長（な[|][Fm][---][---][|][---][---]が）い旅（た[|][Bb][---][---][|][---][---]び）の途中　君[|][DbM7][---][---][|][---][---]に出逢い　うつ[|][Eb][---][---][|][---][---]ろう景色[|]",
  "disabled mode should leave lyrics after the duration markers"
);

const uniform = CBFConverter.convertChordText(
  source,
  { ...settings, longBeatLyricPlacement: 2 },
  ["cccc"]
);
assert.strictEqual(
  uniform.output,
  "長（な[|][Fm][---]が）[---]い[|][---]旅[---]（た[|][Bb][---]び）[---]の[|][---]途[---]中　君[|][DbM7][---]に出[---]逢[|][---]い　[---]うつ[|][Eb][---]ろ[---]う[|][---]景[---]色[|]",
  "uniform mode should distribute grapheme clusters across every visible marker"
);

const fullWidthBoundary = CBFConverter.convertChordText(
  "[Bbm7]今日も　[Cm7]笑い合え[DbM7]る　居場所　紡ぐ",
  settings,
  ["66c"]
);
assert.strictEqual(
  fullWidthBoundary.output,
  "[|][Bbm7][---]今日[---]も　[|][Cm7][---]笑い[---]合え[|][DbM7][---]る　[---][|][---][---]居場所　紡ぐ[|]",
  "the first authored full-width space should split front/back placement without removing later spaces"
);

const fiveBeat = CBFConverter.convertChordText(
  "[C]あいうえお",
  { ...settings, measureCapacity: 8 },
  ["5"]
);
assert.strictEqual(
  fiveBeat.output,
  "[|][C][---]あいう[--]えお[|]",
  "odd lyric counts should give the extra grapheme to the front"
);

const completed = CBFConverter.renderCompletedOutput(fullWidthBoundary.output, [6], 3);
assert.strictEqual(
  completed.output,
  "[|][Bbm7]今日も　[|][Cm7]笑い合え[|][DbM7][---]る　[---][|][---][---]居場所　紡ぐ[|]",
  "selected six-beat markers should still be removable after lyric placement"
);

const overlappingSettingsSource = "[C]前[G]あいうえ";
const longPlacementWithPrepose = CBFConverter.convertChordText(
  overlappingSettingsSource,
  { ...settings, measureCapacity: 8, hyphenSpacing: 4, shortFractionPrepose: 1 },
  ["6c"]
).output;
const longPlacementWithoutPrepose = CBFConverter.convertChordText(
  overlappingSettingsSource,
  { ...settings, measureCapacity: 8, hyphenSpacing: 4, shortFractionPrepose: 0 },
  ["6c"]
).output;
assert.strictEqual(
  longPlacementWithPrepose,
  longPlacementWithoutPrepose,
  "eligible long-beat placement takes priority instead of being repositioned again by fractional prepose"
);
const fourBeatFrontBack = CBFConverter.convertChordText(
  "[E]けて[C#m/F]みたい[F#m]の",
  { ...settings, measureCapacity: 8, hyphenSpacing: 4, longBeatLyricPlacement: 1 },
  ["349"]
).output;
assert.ok(fourBeatFrontBack.includes("[E][---]けて[C#m/F][-]み[---]たい[F#m][-]の"), "a four-beat spacing unit should split for front/back lyric placement");
assert.notStrictEqual(
  longPlacementWithPrepose,
  CBFConverter.convertChordText(
    overlappingSettingsSource,
    { ...settings, measureCapacity: 8, hyphenSpacing: 4, shortFractionPrepose: 1, longBeatLyricPlacement: -1 },
    ["6c"]
  ).output,
  "fractional prepose remains active when long-beat placement is disabled"
);
const automaticShortBeat = CBFConverter.convertChordText(
  "[E]けて[C#m/F]みたい[F#m]の",
  { ...settings, measureCapacity: 8, hyphenSpacing: 4, longBeatLyricPlacement: 0 },
  ["349"]
).output;
assert.ok(automaticShortBeat.includes("[E][---]けて[C#m/F][-]み[---]たい[F#m][-]の"), "automatic mode should split a normal four-beat lyric span");
const automaticLongBeat = CBFConverter.convertChordText(
  source,
  { ...settings, longBeatLyricPlacement: 0 },
  ["cccc"]
).output;
const explicitFrontLongBeat = CBFConverter.convertChordText(
  source,
  { ...settings, longBeatLyricPlacement: 3 },
  ["cccc"]
).output;
assert.strictEqual(automaticLongBeat, explicitFrontLongBeat, "automatic mode should keep long-ballad lyrics at the front");

const syncopatedLongBeat = CBFConverter.convertChordText(
  "[C]あいう[D]かき",
  { ...settings, measureCapacity: 8, hyphenSpacing: 4, longBeatLyricPlacement: 2 },
  ["s8"]
).output;
assert.strictEqual(
  syncopatedLongBeat,
  "[C][-]あ[|][----]い[----]う[|][D][----]かき[|]",
  "s8 should distribute a dense lyric phrase across the visible long-beat markers"
);

const measureCompletingFourBeatSource = "嗚[|][Dm]呼　バ[Am]カ野郎何[|][Bb][--]死んでん[C][--]だ　お別[F][-]れすらし[---]ないで[|]";
const measureCompletingFourBeatSettings = {
  ...settings, hyphenUnit: 4, measureCapacity: 8, hyphenSpacing: 4, longBeatLyricPlacement: 2
};
const measureCompletingFourBeatRender = CBFConverter.renderWithBeatCode(
  measureCompletingFourBeatSource,
  "44224",
  measureCompletingFourBeatSettings,
  measureCompletingFourBeatSource
);
const measureCompletingFourBeat = CBFConverter.mergeCorrectionScope(
  measureCompletingFourBeatSource,
  measureCompletingFourBeatRender.body,
  "44223",
  "44224",
  measureCompletingFourBeatSettings
);
assert.strictEqual(
  measureCompletingFourBeat,
  "嗚[|][Dm]呼　バ[Am]カ野郎何[|][Bb][--]死んでん[C][--]だ　お別[F][----]れすらしないで[|]",
  "editing the final duration to four should preserve other measures and keep this complete bar on one marker"
);

const measureCompletingFourBeatWithRubySource = "昨日(きの[|][D#m]う)まであ[A#m]りがとう最期(さい[|][B][--]ご)に君[C#][--]の笑顔[A#/D][-]見れてよ[---]かった[|]";
const measureCompletingFourBeatWithRubyRender = CBFConverter.renderWithBeatCode(
  measureCompletingFourBeatWithRubySource,
  "44224",
  measureCompletingFourBeatSettings,
  measureCompletingFourBeatWithRubySource
);
const measureCompletingFourBeatWithRuby = CBFConverter.mergeCorrectionScope(
  measureCompletingFourBeatWithRubySource,
  measureCompletingFourBeatWithRubyRender.body,
  "44223",
  "44224",
  measureCompletingFourBeatSettings
);
assert.strictEqual(
  measureCompletingFourBeatWithRuby,
  "昨日(きの[|][D#m]う)まであ[A#m]りがとう最期(さい[|][B][--]ご)に君[C#][--]の笑顔[A#/D][----]見れてよかった[|]",
  "partial correction should preserve ruby lyrics and avoid splitting a measure-completing four-beat lyric"
);
const sameAsAutomaticMeasureCompletingEdit = CBFConverter.convertChordText(
  measureCompletingFourBeatWithRubySource,
  measureCompletingFourBeatSettings,
  ["44224"],
  [],
  ["44223"],
  ["edit"]
);
assert.strictEqual(
  sameAsAutomaticMeasureCompletingEdit.output,
  "昨日(きの[|][D#m]う)まであ[A#m]りがとう最期(さい[|][B][--]ご)に君[C#][--]の笑顔[A#/D][----]見れてよかった[|]",
  "a partial row edit must rerender the changed measure even when its new code equals the automatically detected code"
);
const sameAsAutomaticSpacedEdit = CBFConverter.convertChordText(
  measureCompletingFourBeatSource,
  measureCompletingFourBeatSettings,
  ["44224"],
  [],
  ["44223"],
  ["edit"]
);
assert.strictEqual(
  sameAsAutomaticSpacedEdit.output,
  "嗚[|][Dm]呼　バ[Am]カ野郎何[|][Bb][--]死んでん[C][--]だ　お別[F][----]れすらしないで[|]",
  "a partial row edit must preserve authored full-width lyric spaces around the changed measure"
);

const nineBeatAfterPickup = CBFConverter.convertChordText(
  "[C]前[D]舌打　た",
  { ...settings, measureCapacity: 8, hyphenSpacing: 4, shortFractionPrepose: 1, longBeatLyricPlacement: 2 },
  ["79"]
).output;
assert.strictEqual(
  nineBeatAfterPickup,
  "[|][C][----]前[---][D][-]舌[|][----]打　[----]た[|]",
  "a one-beat pickup must leave the following two long markers paired with their lyrics"
);

const pickupMarkerExamples = [
  [
    "[F#m7][-]な[|][----][---]んぴと)",
    "[F#m7][-]な[|][----]ん[---]ぴと)",
    "parenthesized reading text should still follow the two visible pickup-tail markers"
  ],
  [
    "[G#aug][-]た[|][----][---]りとも",
    "[G#aug][-]た[|][----]り[---]とも",
    "plain lyric text should be distributed after a short pickup"
  ],
  [
    "[C#m7][-]け[|][----][---]が)せな",
    "[C#m7][-]け[|][----]が)[---]せな",
    "a closing parenthesis should stay with the lyric before the next marker"
  ],
  [
    "[C#m7][-]舌[|][----][----]打　た",
    "[C#m7][-]舌[|][----]打　[----]た",
    "a full-width lyric boundary should stay with the first marker"
  ]
];
pickupMarkerExamples.forEach(([sourceLine, expectedLine, message]) => {
  assert.strictEqual(
    CBFConverter.distributePickupMarkerLyrics(sourceLine, { longBeatLyricPlacement: 2, hyphenSpacing: 4 }),
    expectedLine,
    message
  );
});

const chordMustLeadLyricWithRhythm = CBFConverter.convertChordText(
  "[C]眠れないまま朝を待って",
  { ...settings, measureCapacity: 8, hyphenSpacing: 4, longBeatLyricPlacement: 0 },
  ["88"]
).output;
assert.ok(
  !/\[C\][^\[\]|]+\[----\]/u.test(chordMustLeadLyricWithRhythm),
  "a chord must not be followed by lyric text before its rhythm hyphens"
);

const twoMeasurePatternA = CBFConverter.convertChordText(
  "[C]そっと[G]",
  { ...settings, measureCapacity: 8, hyphenSpacing: 4, longBeatLyricPlacement: 3 },
  ["88"]
).output;
assert.strictEqual(
  twoMeasurePatternA,
  "[|][C][----]そっと[----][|][G][----][----][|]",
  "pattern A should keep a short poetic lyric together and leave the second measure empty"
);

const twoMeasurePatternB = CBFConverter.convertChordText(
  "[C]ヘッドライト追い越して[G]夜のバイパス駆け抜ける",
  { ...settings, measureCapacity: 8, hyphenSpacing: 4, longBeatLyricPlacement: 2 },
  ["88"]
).output;
assert.strictEqual(
  twoMeasurePatternB,
  "[|][C][----]ヘッドライト[----]追い越して[|][G][----]夜のバイパス[----]駆け抜ける[|]",
  "pattern B should distribute a dense rap lyric across the four visible positions"
);

const sixEightNormal = CBFConverter.convertChordText(
  "[C]ヘッドライト追い越して[G]夜のバイパス駆け抜ける",
  { ...settings, hyphenUnit: 3, measureCapacity: 6, hyphenSpacing: 3, longBeatLyricPlacement: 2 },
  ["66"]
).output;
assert.strictEqual(
  sixEightNormal,
  "[|][C][---]ヘッドライト[---]追い越して[|][G][---]夜のバイパス[---]駆け抜ける[|]",
  "normal placement should evenly distribute lyrics in 6/8 too"
);

const sixEightRelaxed = CBFConverter.convertChordText(
  "[C]そっと[G]",
  { ...settings, hyphenUnit: 3, measureCapacity: 6, hyphenSpacing: 3, longBeatLyricPlacement: 3 },
  ["66"]
).output;
assert.strictEqual(
  sixEightRelaxed,
  "[|][C][---]そっと[---][|][G][---][---][|]",
  "relaxed placement should keep a short lyric near its chord in 6/8 too"
);

const syncopatedLyricBoundaryNg = "[|][Eb][----]寝癖[---]の[Cm7][-]ま[|][----][----]まで散[|][Ab][----][---]歩しちゃうん[Abm][-]だ[|][----][|]";
const syncopatedLyricBoundaryOk = "[|][Eb][----]寝癖[---]の[Cm7][-]ま[|][----]ま[----]で散[|][Ab][----]歩しちゃ[---]うん[Abm][-]だ[|][----][|]";
assert.strictEqual(
  CBFConverter.distributePickupMarkerLyrics(syncopatedLyricBoundaryNg, { longBeatLyricPlacement: 2, hyphenSpacing: 4 }),
  syncopatedLyricBoundaryOk,
  "8s88s8 should distribute adjacent lyric text across both rhythm-marker runs"
);

const symbolBoundarySource = "[|][EM7]ねぇ！見(み)覚(おぼ)[|][D#m7-5]えの[|][G#7]ある[|][Bm7]この海(うみ)[|][C#7]に　[|]";
const symbolBoundaryOutput = CBFConverter.convertChordText(symbolBoundarySource, { ...settings, measureCapacity: 8, hyphenSpacing: 4, longBeatLyricPlacement: 2 }, ["53547"]).output;
assert(
  !/\[-+\][)）\]］}｝〉》」『』【】〔〕〗〙〛、。，．・：；！？!?.,:;…]/u.test(symbolBoundaryOutput),
  "lyric distribution must never put a rhythm hyphen immediately before a closing symbol"
);
assert(
  symbolBoundaryOutput.includes("この海([|][-]うみ)"),
  "a rhythm marker after an opening parenthesis remains allowed"
);

const spacedRowSource = "嫌[|][A7]いじゃないかな　[|][A7]好きになっ[|][D]てくれる[|][Cadd9][----]かな[D][----][|]";
const spacedRowSettings = { ...settings, measureCapacity: 8, hyphenSpacing: 4, longBeatLyricPlacement: 2 };
const spacedRow = CBFConverter.convertChordText(spacedRowSource, spacedRowSettings, ["84444"], [], ["44444"], ["edit"]);
assert.strictEqual(
  CBFConverter.renderCompletedOutput(spacedRow.output, [4, 8], 4).output,
  "嫌[|][A7]いじゃないかな　[|][A7]好きになっ[D]てくれる[|][Cadd9][----]かな[D][----][|]",
  "changing 44444 to 84444 must preserve the authored lyric space"
);
const lyricText = (line) => CBFConverter.parseTokens(line).filter((token) => token.kind === "text").map((token) => token.value).join("");
const repeatedSpacedRowSource = "口[|][Em7]べたなとこ　[|][Em7][D]背が[|][Cadd9]高いとこ　[|][Cadd9][G/B]";
const repeatedSpacedRowExpected = "口[|][Em7]べたなとこ　[|][Em7][----][D][----]背が[|][Cadd9]高いとこ　[|][Cadd9][----][G/B][----][|]";
for (const mode of [2, 3]) {
  const rowSettings = { ...spacedRowSettings, longBeatLyricPlacement: mode };
  const previous = CBFConverter.convertChordText(repeatedSpacedRowSource, rowSettings, ["444444"]);
  const displayedPrevious = CBFConverter.renderCompletedOutput(previous.output, [4, 8], 4).output;
  for (const manualSource of [[], [displayedPrevious]]) {
    const corrected = CBFConverter.convertChordText(repeatedSpacedRowSource, rowSettings, ["844844"], manualSource, ["444444"], ["edit"]);
    assert.strictEqual(
      CBFConverter.renderCompletedOutput(corrected.output, [4, 8], 4).output,
      repeatedSpacedRowExpected,
      `444444 to 844844 must preserve both lyric spaces in placement mode ${mode}, including a previously displayed result`
    );
    assert.strictEqual(lyricText(corrected.output), lyricText(repeatedSpacedRowSource), "row correction must preserve the complete authored lyric text");
  }
}
for (const mode of [0, 1, 2, 3, 4]) {
  for (const phrase of ["あいうえ　", "あ　いうえ", "あいう　　えお", "あい  うえ", "あい　 うえ", "あいうえ"]) {
    const result = CBFConverter.convertChordText(`[C]${phrase}[D]次`, { ...spacedRowSettings, longBeatLyricPlacement: mode }, ["84"]);
    assert.strictEqual(lyricText(result.output), `${phrase}次`, `mode ${mode} must preserve lyric whitespace in ${JSON.stringify(phrase)}`);
  }
}

// ROW-007: automatic placement must keep Latin words and authored spacing intact.
const englishSettings = { ...settings, measureCapacity: 8, hyphenSpacing: 4 };
const englishPhrases = [
  "Dancing", "I'm", "rock'n'roll", "I’m", "Hello世界", "君とDancing",
  "Yeah！Dancing Dancing GO！",
  "Hello,  world! I'm dancing; rock'n'roll forever.",
  "Dancing through the night we keep singing together until the morning light",
  "Cafe\u0301世界", "sing-along tonight", "Hello\tworld　君と  Dancing！"
];
const englishLyricText = (output) => CBFConverter.parseTokens(output)
  .filter((token) => token.kind === "text").map((token) => token.value).join("");
for (const mode of [-1, 0, 1, 2, 3, 4]) {
  for (const phrase of englishPhrases) {
    for (const code of ["5", "8", "c", "g", "s8"]) {
      const result = CBFConverter.convertChordText(`[G]${phrase}`, { ...englishSettings, longBeatLyricPlacement: mode }, [code]);
      assert.strictEqual(englishLyricText(result.output), phrase, `${mode}/${code}: preserve lyric text and whitespace`);
      for (const word of phrase.match(/(?:\p{Script=Latin}\p{Mark}*)+(?:['’ʼ-](?:\p{Script=Latin}\p{Mark}*)+)*/gu) || []) {
        assert.ok(result.output.includes(word), `${mode}/${code}: never split ${word}: ${result.output}`);
      }
    }
  }
}
assert.strictEqual(
  CBFConverter.convertChordText("[G]Yeah！Dancing Dancing GO！", { ...englishSettings, longBeatLyricPlacement: 2 }, ["c"]).output,
  "[|][G][----]Yeah！Dancing [----]Dancing [|][----]GO！[|]",
  "keep the twelve duration hyphens and measure boundaries while distributing whole words"
);
assert.strictEqual(
  CBFConverter.convertChordText("[G]Dancing through the night we keep singing together until the morning light", { ...englishSettings, longBeatLyricPlacement: 2 }, ["c"]).output,
  "[|][G][----]Dancing through the night [----]we keep singing together [|][----]until the morning light[|]",
  "balance a long English sentence across the existing rhythm positions"
);
for (const input of ["[G]Dan[C]cing", "[G]Dan[|]cing", "[G][----]Dan[|][----]cing[|]"]) {
  const output = CBFConverter.convertChordText(input, englishSettings).output;
  assert.ok(output.includes("Dan"), "keep the authored first word fragment");
  assert.ok(output.includes("cing"), "keep the authored second word fragment");
  if (input.includes("[C]")) assert.ok(output.indexOf("[C]") > output.indexOf("Dan"));
  else assert.ok(output.indexOf("[|]", output.indexOf("Dan")) < output.indexOf("cing"));
}
const englishWarning = CBFConverter.convertChordText("[G]Dancing", { ...englishSettings, longBeatLyricPlacement: 2 }, ["c"]);
assert.ok(englishWarning.warnings.some((warning) => /単語/.test(warning) && /調整/.test(warning)), "flag that whole-word placement may need beat alignment adjustment");
assert.ok(!CBFConverter.convertChordText("[G]君と歌う", englishSettings, ["c"]).warnings.some((warning) => /単語/.test(warning)), "Japanese-only input needs no English alignment warning");
const manualEnglish = "[|][G][----]Dan[C][----]cing[|]";
assert.strictEqual(CBFConverter.convertChordText("[G]Dancing", englishSettings, [], [manualEnglish]).output, manualEnglish, "preserve a directly edited mid-word chord exactly");
const mixedChordOutput = CBFConverter.convertChordText("[G]Dancing[C]Hello世界", { ...englishSettings, longBeatLyricPlacement: 2 }, ["79"]).output;
const mixedChordTokens = CBFConverter.parseTokens(mixedChordOutput);
assert.deepStrictEqual(mixedChordTokens.filter((token) => token.kind === "chord").map((token) => token.value), ["G", "C"], "preserve authored chord order");
assert.strictEqual(mixedChordTokens.filter((token) => token.kind === "hyphen").reduce((sum, token) => sum + token.value.length, 0), 16, "preserve the 7+9 duration");
assert.strictEqual(mixedChordTokens.filter((token) => token.kind === "bar").length, 3, "preserve two measures and their outer boundaries");
assert.ok(mixedChordOutput.indexOf("Dancing") < mixedChordOutput.indexOf("[C]") && mixedChordOutput.indexOf("[C]") < mixedChordOutput.indexOf("Hello"), "keep each word with its authored chord");
assert.strictEqual(englishLyricText(mixedChordOutput), "DancingHello世界");

// The split belongs to the measure grid, including a chord shorter than one grid unit.
const measureGridCases = [
  [8, "3454", "[Am]Yeah！[D]　[Bm]Dancing Dancing [Em]GO！", "[|][Am][---]Yeah！[D][-][---]　[Bm][-]Dancing [|][----]Dancing [Em][----]GO！[|]"],
  [8, "35", "[C]君と[G]Dancing", "[|][C][---]君と[G][-]Dancing[----][|]"],
  [8, "26", "[Am]今[F]I'm ready！", "[|][Am][--]今[F][--]I'm [----]ready！[|]"],
  [8, "53", "[C]Hello世界[G]歌おう", "[|][C][----]Hello世[-]界[G][---]歌おう[|]"],
  [6, "24", "[Dm]君と[G]rock'n'roll", "[|][Dm][--]君と[G][-]rock'n'roll[---][|]"],
  [8, "17", "[C]いま[G]Hello world！", "[|][C][-]いま[G][---]Hello [----]world！[|]"],
  [8, "62", "[C]君と歌う[G]明日へ", "[|][C][----]君と[--]歌う[G][--]明日へ[|]"],
  [8, "233", "[C]君と[G]Hello世界[Am]歌おう", "[|][C][--]君と[G][--]Hello世[-]界[Am][---]歌おう[|]"],
  [8, "323", "[C]あ[G]い[Am]う", "[|][C][---]あ[G][-]い[-][Am][---]う[|]"],
  [8, "79", "[C]君と歩こう[G]Dancing through night", "[|][C][----]君と歩[---]こう[G][-]Dancing [|][----]through [----]night[|]"],
  [6, "57", "[Dm]君と踊ろう[G]rock'n'roll all night", "[|][Dm][---]君と踊[--]ろう[G][-]rock'n'roll [|][---]all [---]night[|]"],
  [8, "62", "[C]extraordinary[G]tonight", "[|][C][----]extraordinary[--][G][--]tonight[|]"],
  [8, "44", "[C]あ[G]い", "[|][C][----]あ[G][----]い[|]"],
  [8, "44", "[C]あいうえ[G]かきくけ", "[|][C][----]あいうえ[G][----]かきくけ[|]"],
  [4, "13", "[C]さあ[G]Dancing！", "[|][C][-]さあ[G][---]Dancing！[|]"]
];
for (const [capacity, code, input, expected] of measureGridCases) {
  const gridSettings = { ...englishSettings, measureCapacity: capacity, hyphenUnit: capacity === 6 ? 3 : 4, hyphenSpacing: capacity === 6 ? 3 : 4, longBeatLyricPlacement: 2 };
  assert.strictEqual(CBFConverter.convertChordText(input, gridSettings, [code]).output, expected, `${capacity}/${code}: align markers and lyrics to the measure grid`);
}

// CONVERT-025：「1小節の合計」が「コード直後」で割り切れない時も、歌詞は小節線の後ろへ出さず小節の中へ置く
{
  const phrase = "[C]あいうえ[G]おかきく[Am]けこさし[F]すせそた";
  const automatic = (input, measureCapacity, hyphenUnit, extra = {}) => CBFConverter.convertChordText(input, {
    measureCapacity, hyphenUnit, hyphenSpacing: 4, shortFractionPrepose: 1, longBeatLyricPlacement: 2, showContinuationChord: 0, singleCharacterHyphens: 0, ...extra
  }, []);
  assert.strictEqual(automatic(phrase, 2, 4).output, "[|][C][--]あい[|][--]うえ[|][G][--]おか[|][--]きく[|][Am][--]けこ[|][--]さし[|][F][--]すせ[|][--]そた[|]");
  assert.strictEqual(automatic(phrase, 2, 4).corrections, "4444", "the suggested row value stays the same");
  assert.strictEqual(automatic(phrase, 6, 4).output, "[|][C][----]あいうえ[G][--]おか[|][--]きく[Am][----]けこさし[|][F][----]すせそた[--][|]", "the last measure is still filled up");
  assert.strictEqual(automatic("[C]あいうえ", 2, 4).output, "[|][C][--]あい[|][--]うえ[|]", "a single chord keeps its full duration");
  assert.strictEqual(automatic("[C]あいうえ", 2, 4).corrections, "4");
  assert.strictEqual(automatic("[C][○]あい[G]うえ", 2, 4).output, "[|][C][--][○]あ[|][--]い[|][G][--]う[|][--]え[|]", "white notes stay with their chord");
  assert.strictEqual(automatic("[C]あい[G]うえ[Am]おか", 2, 4).output, "[|][C][--]あ[|][--]い[|][G][--]う[|][--]え[|][Am][--]お[|][--]か[|]", "an automatic line always ends with a bar line");
  assert.strictEqual(automatic("[C]あい[G][○]", 2, 4, { showContinuationChord: 1 }).output, "[|][C][--]あ[|][--]い[|][G][--][○][|][--][|]");
  assert.strictEqual(automatic("[C]あい[G]うえ| (fade out)", 2, 4).output, "[|][C][--]あ[|][--]い[|][G][--]う[|][--]え[|] (fade out)", "a trailing note stays outside the measure");
  assert.strictEqual(automatic(phrase, 8, 4).output, "[|][C][----]あいうえ[G][----]おかきく[|][Am][----]けこさし[F][----]すせそた[|]", "divisible settings are unchanged");
  const lyricOf = (text) => text.replace(/\[[^\]]*\]/g, "").replace(/\s/g, "");
  for (let capacity = 2; capacity <= 12; capacity += 1) {
    for (let unit = 1; unit <= 12; unit += 1) {
      for (const longBeatLyricPlacement of [2, 3]) {
        for (const input of [phrase, "[C]あ[G]い", "[C]あいうえお", "[C]Hello world [G]good day", "[C]あいう　えお[G]か、き。"]) {
          const { output } = automatic(input, capacity, unit, { longBeatLyricPlacement });
          assert(!/\[\|\]\s*[^\s\[]/u.test(output), `${capacity}/${unit}: a lyric must not follow a bar line: ${output}`);
          assert.strictEqual(lyricOf(output), lyricOf(input), `${capacity}/${unit}: no lyric may be lost`);
        }
      }
    }
  }
}

// CONVERT-027：ラベル付きの行と、歌詞の途中に白玉がある行も、歌詞を小節の中へ置く
{
  const automatic = (input, measureCapacity, hyphenUnit, extra = {}) => CBFConverter.convertChordText(input, {
    measureCapacity, hyphenUnit, hyphenSpacing: 4, shortFractionPrepose: 1, longBeatLyricPlacement: 2, showContinuationChord: 0, singleCharacterHyphens: 0, ...extra
  }, []);
  const placed = "[|][C][--]あい[|][--]うえ[|][G][--]おか[|][--]きく[|]";
  assert.strictEqual(automatic("aa:44 [C]あいうえ[G]おかきく", 2, 4).output, placed, "a labelled line is placed like an unlabelled one");
  assert.strictEqual(automatic("aa: [C]あいうえ[G]おかきく\n{aa}\ncopy aa -> bb", 2, 4).output, [placed, placed, placed].join("\n"), "references and copies follow the label");
  assert.strictEqual(automatic("aa:88 [C]あいうえ[G]おかきく", 2, 4).output, "[|][C][--][|][--][|]　あいうえ[G][--][|][--][|]　おかきく[|]", "a label value that differs from the automatic one is left as written");
  assert.strictEqual(automatic("[C]あい[○]うえ[G]おかきく", 2, 4).output, "[|][C][--]あい[○][|][--]うえ[|][G][--]おか[|][--]きく[|]", "a white note stays after its lyric");
  assert.strictEqual(automatic("[C]あいう[G]え[○]おかき", 6, 4).output, "[|][C][----]あいう[G][--]え[○]お[|][--]かき[----][|]");
  assert.strictEqual(automatic("[○][C]あい[G]うえ", 2, 3, { longBeatLyricPlacement: 0 }).output.startsWith("[|][○][C]"), true, "a leading white note stays at the head");
  assert.strictEqual(automatic("[C]あい[○]うえ[G]おかきく", 8, 4).output, "[|][C][----]あい[○]うえ[G][----]おかきく[|]", "divisible settings are unchanged");
  const lyricOf = (text) => text.replace(/\[[^\]]*\]/g, "").replace(/[\s|]/g, "");
  const whiteNotes = (text) => (text.match(/\[○\]/g) || []).length;
  for (let capacity = 2; capacity <= 12; capacity += 1) {
    for (let unit = 1; unit <= 12; unit += 1) {
      for (const body of ["[C]あい[○]うえ[G]おかきく", "[C]あ[○]い[○]う[G]えお", "[C]Hel[○]lo [G]world", "[○][C]あい[G]うえ", "[C]あい[○]う[G]え| (fade out)"]) {
        for (const input of [body, `aa: ${body}`, `xy: ${body}\n{xy}`]) {
          const { output } = automatic(input, capacity, unit);
          assert(!/\[\|\]\s*[^\s\[(]/u.test(output.replaceAll(" (fade out)", "")), `${capacity}/${unit}: a lyric must not follow a bar line: ${output}`);
          for (const line of output.split("\n")) {
            assert.strictEqual(lyricOf(line), lyricOf(body), `${capacity}/${unit}: no lyric may be lost: ${line}`);
            assert.strictEqual(whiteNotes(line), whiteNotes(body), `${capacity}/${unit}: white notes are kept: ${line}`);
          }
        }
      }
    }
  }
}

{
  // CONVERT-026：行修正で歌詞の文字を消さない
  const corrected = (source, code, settings) => CBFConverter.convertChordText(source, {
    hyphenUnit: 5, measureCapacity: 8, hyphenSpacing: 4, shortFractionPrepose: 1, longBeatLyricPlacement: 2,
    showContinuationChord: 0, singleCharacterHyphens: 0, ...settings,
  }, [code]).output;
  const lyricOf = (text) => CBFConverter.parseTokens(text).filter((token) => token.kind === "text").map((token) => token.value).join("").replace(/\s/gu, "");
  assert.strictEqual(corrected("[C]あい[G]うえ | [Am]お", "555"), "[|][C][----]あ[-]い[G][---]う[|][--]え  [Am][--]お[---][|]", "a space before an authored bar must not swallow a lyric");
  assert.strictEqual(corrected("[C]あい[G]うえ | [Am]お", "453"), "[|][C][----]あい[G][----]う[|][-]え  [Am][---]お[|]");
  assert.strictEqual(corrected("[C]あい[G]うえ|[Am]お", "555"), "[|][C][----]あ[-]い[G][---]う[|][--]え[Am][--]お[---][|]", "the line without the space is unchanged");
  const lines = [["[C]あい[G]うえ | [Am]お", 3], ["[C]あい[G]うえ　| [Am]お", 3], ["[C]あいう | [G]えお | [Am]かき", 3], ["[C]Hello world | [G]good day", 2], ["[C]「あい」 | [G]う(え)", 2], ["[C]あい[G]うえ[Am]お", 3]];
  for (const [source, count] of lines) {
    for (const measureCapacity of [2, 4, 6, 8, 12, 16]) {
      for (const longBeatLyricPlacement of [0, 1, 2, 3, 4]) {
        for (const hyphenSpacing of [0, 3, 4]) {
          for (const pattern of ["555", "535", "355", "759", "s555", "5s55"]) {
            const code = count === 3 ? pattern : pattern.slice(0, -1);
            const settings = { measureCapacity, longBeatLyricPlacement, hyphenSpacing, hyphenUnit: 4 };
            assert.strictEqual(lyricOf(corrected(source, code, settings)), lyricOf(source), `lyrics must survive: ${source} ${code} ${JSON.stringify(settings)}`);
          }
        }
      }
    }
  }
}

console.log("PASS: ROW-007 selectable long-beat lyric placement, English words, and measure grid");
