"use strict";
const assert = require("assert");
const transposer = require("../js/core/transposer.js");

assert.strictEqual(transposer.transposeMin, -5, "transpose controls omit the duplicate -6 tritone endpoint");
assert.strictEqual(transposer.transposeMax, 6, "transpose controls keep the positive tritone endpoint");

assert.strictEqual(transposer.transposeChordToken("C", 1, "sharp"), "C#");
assert.strictEqual(transposer.transposeChordToken("C", 1, "flat"), "Db");
assert.strictEqual(transposer.transposeChordToken("F#m7-5", 1, "sharp"), "Gm7-5");
assert.strictEqual(transposer.transposeChordToken("C/G", 1, "flat"), "Db/Ab");
assert.strictEqual(transposer.transposeChordToken("F7(b9)", -1, "flat"), "E7(b9)");
assert.strictEqual(transposer.transposeChordToken("(C#)", 1, "flat"), "(D)");
assert.strictEqual(transposer.transposeChordToken("N.C.", 7, "sharp"), "N.C.");
assert.strictEqual(transposer.transposeChordToken("----", 1, "sharp"), "----");
assert.strictEqual(transposer.transposeChordToken("All", 1, "sharp"), "All");
assert.strictEqual(transposer.transposeText("", 0, "preserve", false), "", "empty preview text must be safe before the first conversion");
assert.strictEqual(transposer.transposeText("abcdef", 0, "preserve", false), "abcdef", "text without chord or key sections must remain safe before preview conversion");
assert.strictEqual(transposer.transposeChordToken("Db", 0, "preserve"), "Db");
assert.strictEqual(transposer.transposeChordToken("C#", 0, "flat"), "Db");
assert.strictEqual(transposer.transposeChordToken("B", 0, "flat", true), "Cb");
assert.strictEqual(transposer.transposeChordToken("E", 0, "flat", true), "Fb");
assert.strictEqual(transposer.transposeChordToken("F", 0, "sharp", true), "E#");
assert.strictEqual(transposer.transposeChordToken("C", 0, "sharp", true), "B#");
assert.strictEqual(transposer.transposeChordToken("Cb/Fb", 0, "preserve", true), "Cb/Fb");
assert.strictEqual(transposer.transposeChordToken("Cb", 1, "preserve", true), "C");
assert.strictEqual(transposer.transposeChordToken("Fb", 1, "preserve", true), "F");
assert.strictEqual(transposer.transposeChordToken("Cbb", 1, "preserve", true), "Cb");
assert.strictEqual(transposer.transposeChordToken("F##", -1, "preserve", true), "F#");
assert.strictEqual(transposer.transposeChordToken("C♭♭", 1, "preserve", true), "Cb");
assert.strictEqual(transposer.transposeChordToken("F𝄪", -1, "preserve", true), "F#");
assert.strictEqual(
  transposer.transposeText("{key:B}\n[E/B]歌詞", 0, "flat", true, [{ mode: "flat" }]),
  "{key:Cb}\n[Fb/Cb]歌詞"
);
assert.strictEqual(
  transposer.transposeText("{key:F}\n[C/F]歌詞", 0, "sharp", true, [{ mode: "sharp" }]),
  "{key:E#}\n[B#/E#]歌詞"
);
assert.strictEqual(
  transposer.transposeText("{key:Cb}\n[Fb][Cbb]\n{key:F#}\n[B#][F##]", 1, "preserve", true),
  "{key:C}\n[F][B]\n{key:G}\n[C#][G#]"
);
assert.strictEqual(
  transposer.transposeText("[B][E]歌詞", 0, "preserve", false, [{ mode: "key", key: "Cb" }]),
  "[Cb][Fb]歌詞"
);
assert.strictEqual(
  transposer.transposeText("[A#]歌詞", 0, "preserve", false, [{ mode: "key", key: "Cbb" }]),
  "[Cbb]歌詞"
);
assert.deepStrictEqual(
  transposer.analyzeKeySections("[C]冒頭\n{key:Eb}\n[Eb]中盤\n{key:F#}\n[F#]終盤").map(({ startLine, endLine, key }) => ({ startLine, endLine, key })),
  [{ startLine: 1, endLine: 1, key: "" }, { startLine: 2, endLine: 3, key: "Eb" }, { startLine: 4, endLine: 5, key: "F#" }]
);
assert.ok(transposer.estimateKeys("[C][F][G][C]", 2).some((candidate) => candidate.key === "C"));
assert.strictEqual(
  transposer.applyKeyTransition("{key:D,E}\n[D]歌詞\n[G]続き\n{key:A}\n[A]次", 1).text,
  "{key:E}\n[E]歌詞\n[A]続き\n{key:A}\n[A]次"
);
assert.strictEqual(
  transposer.applyKeyTransition("{key:F#,Gb}\n[F#]歌詞\n[C#]続き", 1).text,
  "{key:Gb}\n[Gb]歌詞\n[Db]続き"
);
assert.strictEqual(transposer.transposeText("[G]", 0, "preserve", false, [{ mode: "key", key: "G#" }]), "[Fx]");
assert.strictEqual(transposer.transposeText("[D]", 0, "preserve", false, [{ mode: "key", key: "D#" }]), "[Cx]");
assert.strictEqual(transposer.transposeText("[A]", 0, "preserve", false, [{ mode: "key", key: "A#" }]), "[Gx]");
assert.strictEqual(transposer.transposeText("[A]", 0, "preserve", false, [{ mode: "key", key: "Cbb" }]), "[Bbb]");
assert.strictEqual(transposer.transposeText("[D]", 0, "preserve", false, [{ mode: "key", key: "Fbb" }]), "[Ebb]");
assert.strictEqual(transposer.transposeText("[G]", 0, "preserve", false, [{ mode: "key", key: "Ebb" }]), "[Abb]");
assert.strictEqual(transposer.transposeText("[G]", 0, "preserve", false, [{ mode: "key", key: "G#" }], "##"), "[F##]");
assert.strictEqual(transposer.transposeText("{key:E}\n[E]", 6, "preserve", false), "{key:Bb}\n[Bb]");
assert.strictEqual(transposer.transposeText("{key:C}\n[C]", 1, "preserve", false), "{key:Db}\n[Db]");
assert.strictEqual(transposer.transposeText("{key:C#m}\n[C#m]", 2, "preserve", false), "{key:D#m}\n[D#m]");
assert.strictEqual(transposer.transposeText("{key:E}\n[E]", 6, "preserve", false, [{ mode: "sharp" }]), "{key:A#}\n[A#]");
assert.strictEqual(transposer.transposeText("{key:C}\n[C]", 6, "flat", false), "{key:Gb}\n[Gb]");
assert.strictEqual(transposer.transposeText("{key:C}\n[C]", 6, "sharp", false), "{key:F#}\n[F#]");
assert.strictEqual(transposer.transposeText("{key:Cm}\n[Cm]", 3, "flat", false), "{key:Ebm}\n[Ebm]");
assert.strictEqual(transposer.transposeText("{key:Cm}\n[Cm]", 3, "sharp", false), "{key:D#m}\n[D#m]");
assert.strictEqual(transposer.transposeText("{key:C}\n[C]", 1, "sharp", false), "{key:Db}\n[C#]");
assert.strictEqual(transposer.transposeText("{key:C}\n[C]", 10, "sharp", false), "{key:Bb}\n[A#]");
assert.strictEqual(transposer.transposeText("{key:Cm}\n[Cm]", 1, "flat", false), "{key:C#m}\n[Dbm]");
assert.strictEqual(
  transposer.transposeText("{ci:[C]}\n{ci: Drums}\n{title:Chorus}\n{subtitle:Chorus}\n[C]歌詞", 2, "sharp"),
  "{ci:[C]}\n{ci: Drums}\n{title:Chorus}\n{subtitle:Chorus}\n[D]歌詞",
  "コメント・タイトル系ディレクティブの中身は移調しない"
);

const source = "{key:C#}\n[|][C#][----]歌詞[F#m7-5][-][C#/G#][|][N.C.]";
assert.strictEqual(
  transposer.transposeText(source, 1, "flat"),
  "{key:D}\n[|][D][----]歌詞[Gm7-5][-][D/A][|][N.C.]"
);
assert.strictEqual(
  transposer.transposeText("{KEY: Db }\n[Bb]歌詞", 0, "sharp"),
  "{KEY: Db }\n[A#]歌詞"
);

// Chords that the converter recognizes must not be left in the original key while the rest of the song moves.
for (const [chord, expected] of [
  ["E7(9,11)", "F#7(9,11)"],
  ["C7(#9,b13)/E", "D7(#9,b13)/F#"],
  ["C7sus4(9)", "D7sus4(9)"],
  ["Cm(maj7)", "Dm(maj7)"],
  ["C(omit3)", "D(omit3)"],
  ["Cm7♭5", "Dm7♭5"],
  ["Am(onC)", "Bm(onD)"],
  ["E(onG#)", "F#(onA#)"],
  ["Cadd9(onE)", "Dadd9(onF#)"]
]) {
  assert.strictEqual(transposer.transposeChordToken(chord, 2, "sharp"), expected, `${chord} must be transposed`);
}
assert.strictEqual(transposer.transposeChordToken("Am(onC)", -1, "flat"), "Abm(onB)", "on-bass notation transposes the bass inside the parentheses");
for (const word of ["All", "Break", "Bridge", "Chorus", "Coda", "Fine", "Ending"]) {
  assert.strictEqual(transposer.transposeChordToken(word, 2, "sharp"), word, `${word} is not a chord`);
}
assert.strictEqual(
  transposer.transposeText("{key:C}\n[E7(9,11)]あ[Am(onC)]い[C7sus4(9)]う", 2, "sharp"),
  "{key:D}\n[F#7(9,11)]あ[Bm(onD)]い[D7sus4(9)]う"
);

// PREVIEW-007: a long malformed chord must be rejected in linear time. Overlapping alternatives in the suffix pattern
// doubled the work per repeated letter. The short input fails within seconds on such a pattern; only then try long ones.
{
  const assertRejectedQuickly = (token) => {
    const startedAt = process.hrtime.bigint();
    assert.strictEqual(transposer.transposeChordToken(token, 2, "sharp"), token);
    assert.strictEqual(transposer.transposeText(`[${token}]あ`, 2, "sharp"), `[${token}]あ`);
    const elapsed = Number(process.hrtime.bigint() - startedAt) / 1e6;
    assert.ok(elapsed < 500, `${token.slice(0, 12)}… (${token.length} characters) took ${elapsed.toFixed(0)}ms`);
  };
  for (const part of ["m", "M", "mM"]) assertRejectedQuickly(`C${part.repeat(28 / part.length)}x`);
  for (const part of ["m", "M", "mM", "maj", "min", "sus", "add9", "omit3", "no", "#5", "b9", "(9)", "9,", "-"]) {
    assertRejectedQuickly(`C${part.repeat(2000)}x`);
  }
  assert.strictEqual(transposer.transposeChordToken("CM7", 2, "sharp"), "DM7");
  assert.strictEqual(transposer.transposeChordToken("Cm7", 2, "sharp"), "Dm7");
}

// PREVIEW-012: without saved state a new transpose control starts at 移調なし, not at the first option (-5).
{
  const options = [];
  const select = { options, value: "", append(option) { options.push(option); if (options.length === 1) this.value = option.value; } };
  global.document = { createElement: () => ({}) };
  transposer.fillTransposeSelect(select);
  delete global.document;
  assert.strictEqual(options.length, 12);
  assert.strictEqual(select.value, "0");
}

// PREVIEW-017: the copy button hands over what the score shows; without a transposition or spelling choice the text stays untouched.
{
  const app = require("fs").readFileSync(require("path").join(__dirname, "..", "js", "formatter", "app.js"), "utf8").replace(/\r\n/g, "\n");
  const take = (name) => app.match(new RegExp(`  function ${name}\\(\\) \\{\\n[\\s\\S]*?\\n  \\}`))[0];
  const copyText = (text, transpose, spelling) => new Function("window", "elements", `${take("transposedPreviewText")}\n${take("scoreTextForCopy")}\nreturn scoreTextForCopy();`)(
    { ChordWikiTranspose: transposer },
    { finalOutput: { value: text }, previewTranspose: { value: transpose }, previewSpelling: { value: spelling }, previewTheoretical: { checked: true } }
  );
  const source = "{key:C}\n[|][C]あ[G]い[|][Am]う[F]え[|]";
  assert.strictEqual(copyText(source, "2", "preserve"), "{key:D}\n[|][D]あ[A]い[|][Bm]う[G]え[|]");
  assert.strictEqual(copyText(source, "0", "preserve"), source);
  assert.strictEqual(copyText("{key:C}\n[B#]あ[Cb]い", "0", "preserve"), "{key:C}\n[B#]あ[Cb]い");
  assert.strictEqual(copyText("[C#]あ", "0", "flat"), "[Db]あ");
  assert.ok(app.includes("await writeClipboard(scoreTextForCopy()); saveCurrentHistory"));
}

console.log("PASS: preview transposition, key directives, slash chords and accidental spelling");
