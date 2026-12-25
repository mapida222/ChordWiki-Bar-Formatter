(function () {
  "use strict";
  const NOTE = "[A-G](?:##|bb|#|b|x)?";
  const CHORD_RE = new RegExp(`^(?:N\\.?C\\.?|${NOTE}(?:(?:maj|min|m|M|dim|aug|sus|add|omit|no)[A-Za-z0-9+#b(),°oΔ-]*|[0-9+()°Δ-][A-Za-z0-9+#b(),°oΔ-]*|o[0-9(),]*)?(?:/${NOTE})?)$`);
  const LABEL_DEF_RE = /^\s*([A-Za-z]{2})\s*:\s*([0-9A-Za-z@^*%]*)\s+(.*)$/;
  const LABEL_REF_RE = /^\s*\{([A-Za-z]{2})\}\s*$/;
  const COPY_RE = /^\s*copy\s+([A-Za-z]{2})\s*->\s*([A-Za-z]{2})\s*$/i;
  const DIRECTIVE_RE = /^\s*\{[^{}:]+:.*\}\s*$/;

  function normalizeChordSymbol(content) {
    let value = content.trim().replaceAll("♯", "#").replaceAll("♭", "b").replaceAll("＃", "#").replaceAll("ｂ", "b");
    const parenthesized = value.startsWith("(") && value.endsWith(")");
    let inner = parenthesized ? value.slice(1, -1).trim() : value;
    const onMatch = inner.match(/^(.+?)\s+on\s+([A-G](?:##|bb|#|b|x)?)$/i);
    if (onMatch && isChordSymbol(onMatch[1], false) && !onMatch[1].includes("/")) inner = `${onMatch[1].trim()}/${onMatch[2]}`;
    return parenthesized ? `(${inner})` : inner;
  }

  function isChordSymbol(content, normalize = true) {
    let value = normalize ? normalizeChordSymbol(content) : content.trim();
    if (value.startsWith("(") && value.endsWith(")")) value = value.slice(1, -1).trim();
    value = value.replace(/↓+$/, "").trim();
    if (!value) return false;
    if (new RegExp(`^/${NOTE}$`).test(value)) return true;
    return CHORD_RE.test(value) || /^(?:Ger|Fr|It)\+6$|^N6$|^Cad(?:64|6\/4)$|^[#b♯♭]?[IViv]+[+°o]*[0-9]*(?:\/[0-9]+)?(?:\/[#b♯♭]?[IViv]+[+°o]*[0-9]*)?$/.test(value);
  }

  function parseTokens(line) {
    const tokens = [];
    let text = "";
    let index = 0;
    const hasAuthoredBar = line.includes("|");
    const flush = () => { if (text) { tokens.push({ kind: "text", value: text }); text = ""; } };
    const isValidRhythmRun = (value) => /^[-=>≧]+$/u.test(value);
    const followsChordOrRhythm = () => !text && ["chord", "hyphen"].includes(tokens[tokens.length - 1]?.kind);
    const pushBar = () => {
      flush();
      if (tokens[tokens.length - 1]?.kind !== "bar") tokens.push({ kind: "bar", value: "|" });
    };
    const precedesMusicBoundary = (end) => {
      let next = end;
      while (next < line.length && /[ \t　]/u.test(line[next])) next += 1;
      return line[next] === "|" || line[next] === "[";
    };
    while (index < line.length) {
      if (line.startsWith("[|]", index)) { pushBar(); index += 3; continue; }
      const char = line[index];
      if (char === "[") {
        const end = line.indexOf("]", index + 1);
        if (end < 0) { text += char; index += 1; continue; }
        const content = line.slice(index + 1, end);
        flush();
        if (content === "|") {
          if (tokens[tokens.length - 1]?.kind !== "bar") tokens.push({ kind: "bar", value: "|" });
        }
        else if (content && [...content].every((part) => "-=>≧ ".includes(part))) tokens.push({ kind: "hyphen", value: content });
        else if (isChordSymbol(content)) tokens.push({ kind: "chord", value: normalizeChordSymbol(content) });
        else tokens.push({ kind: "text", value: `[${content}]` });
        index = end + 1; continue;
      }
      if (char === "|") { pushBar(); index += 1; continue; }
      if ("-=>≧".includes(char)) {
        let end = index;
        while (end < line.length && "-=>≧".includes(line[end])) end += 1;
        const run = line.slice(index, end);
        const manualBarRhythm = hasAuthoredBar && /^-+$/u.test(run)
          && !(run === "-" && /[\p{Script=Latin}\p{Mark}]$/u.test(text) && /^\p{Script=Latin}/u.test(line.slice(end)));
        if (isValidRhythmRun(run) && (followsChordOrRhythm() || precedesMusicBoundary(end) || manualBarRhythm)) {
          flush(); tokens.push({ kind: "hyphen", value: run }); index = end; continue;
        }
        text += run; index = end; continue;
      }
      text += char; index += 1;
    }
    flush();
    return tokens;
  }

  function serializeTokens(tokens, settings) {
    return tokens.map((token) => {
      if (token.kind === "text") return token.value;
      if (token.kind === "chord") return `[${token.value}]`;
      if (token.kind === "bar") return "[|]";
      const spacing = settings.hyphenSpacing;
      if (/^-+$/.test(token.value) && spacing > 0 && token.value.length > spacing) {
        const chunks = [];
        for (let index = 0; index < token.value.length; index += spacing) chunks.push(`[${token.value.slice(index, index + spacing)}]`);
        return chunks.join("");
      }
      return `[${token.value}]`;
    }).join("");
  }
  function padLyricAfterBracketedBars(text) {
    // `[|]` is rendered over the following character in ChordWiki's inline
    // layout. Keep a full-width gap before a lyric, but never before a chord
    // bracket or another bar.
    return String(text || "").replace(/\[\|\](?=[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}A-Za-z0-9])/gu, "[|]　");
  }
  function preserveOuterWhitespace(source, output) {
    const sourceText = String(source || "");
    let result = String(output || "");
    const leading = sourceText.match(/^[ \t　]*/u)?.[0] || "";
    const trailing = sourceText.match(/[ \t　]*$/u)?.[0] || "";
    if (leading && !result.startsWith(leading)) result = leading + result;
    if (trailing && !result.endsWith(trailing)) result += trailing;
    return result;
  }

  // A manually written rhythm-only line is already ChordWiki's compact source
  // notation (`[C]-- --|`). Bracketing each hyphen group would add empty text
  // brackets. Time signatures, spacing and a white-note marker are notation,
  // not lyrics, so they keep the compact rhythm form.
  const ARRANGEMENT_PARENTHESIS_RE = /[（(]\s*(?:key|capo|tempo|guitar|bass|piano|drums?|vocal|synth|strings?|percussion|intro|outro|interlude|solo|break|instrumental|unis(?:on)?|rit\b)[^）)]*[）)]/iu;
  const PARENTHESIZED_SEGMENT_RE = /(?:\([^()\r\n]*\)|（[^（）\r\n]*）)/gu;
  function isEscapedArrangementAnnotation(value) {
    return /^\s*\\[（(][^（）()\r\n]*[）)]\s*$/u.test(String(value || ""));
  }
  function normalizeArrangementAnnotationTokens(tokens) {
    return tokens.map((token) => token.kind === "text" && isEscapedArrangementAnnotation(token.value)
      ? { ...token, value: token.value.replace(/\\(?=[（(])/u, "") }
      : token);
  }
  function isStandaloneParenthesizedAnnotation(value) {
    const source = String(value || "");
    if (isEscapedArrangementAnnotation(source)) return true;
    const segments = source.match(PARENTHESIZED_SEGMENT_RE);
    if (!segments?.length || source.replace(PARENTHESIZED_SEGMENT_RE, "").trim()) return false;
    return segments.every((segment) => ARRANGEMENT_PARENTHESIS_RE.test(segment));
  }
  function isStandaloneWaveMarker(value) {
    return /^[\s　]*[～~][\s　]*$/u.test(String(value || ""));
  }
  function hasInlineArrangementNotation(tokens) {
    return tokens.some((token) => token.kind === "text" && (isStandaloneWaveMarker(token.value)
      || isEscapedArrangementAnnotation(token.value)
      || ARRANGEMENT_PARENTHESIS_RE.test(token.value)));
  }
  function normalizeStandaloneWaveMarkers(tokens) {
    return tokens.map((token) => {
      if (token.kind !== "text") return token;
      const match = token.value.match(/^([\s　]*)[～~]([\s　]*)$/u);
      return match ? { kind: "text", value: `${match[1]}[○]${match[2]}` } : token;
    });
  }
  function hasMeaningfulLyricText(tokens) {
    let musicStarted = false;
    return tokens.some((token) => {
      if (token.kind !== "text") {
        if (["bar", "chord", "hyphen"].includes(token.kind)) musicStarted = true;
        return false;
      }
      let value = token.value;
      // Parenthesized annotations such as (unis) and (rit...) remain in the
      // authored output, but their contents are notation rather than lyrics.
      if (isStandaloneParenthesizedAnnotation(value)) value = "";
      if (!musicStarted) value = value.replace(/^(?:[ \t　]*(?:\([^()\r\n]*\)|（[^（）\r\n]*）))+/u, "");
      value = value.replace(ARRANGEMENT_PARENTHESIS_RE, "");
      if (isStandaloneWaveMarker(value)) value = "";
      const content = value
        .replace(/\(\s*\d+\s*\/\s*\d+\s*\)/g, "")
        .replace(/\[○\]/g, "")
        .replace(/[=>≧]/g, "")
        .replace(/[\s　.:：]/g, "");
      return Boolean(content);
    });
  }

  function hasLeadingMeterAnnotation(tokens) {
    const first = tokens.find((token) => token.kind !== "text" || token.value.trim());
    return first?.kind === "text" && /^\s*\(\s*\d+\s*\/\s*\d+\s*\)/.test(first.value);
  }

  function serializeManualRhythmTokens(tokens, settings) {
    // Keep the established bracketed intro formatting. The compact source form
    // is for an explicitly metered, lyric-free chord/rhythm line such as (3/4).
    if (hasMeaningfulLyricText(tokens) || !hasLeadingMeterAnnotation(tokens)) return serializeTokens(tokens, settings);
    return tokens.map((token) => {
      if (token.kind === "chord") return `[${token.value}]`;
      if (token.kind === "bar") return "[|]";
      if (token.kind === "hyphen") return token.value;
      return token.value;
    }).join("");
  }

  const chordsOf = (tokens) => tokens.filter((token) => token.kind === "chord").map((token) => token.value);
  const hasChords = (tokens) => tokens.some((token) => token.kind === "chord");
  const hasHyphens = (tokens) => tokens.some((token) => token.kind === "hyphen");
  function splitTrailingCodeAnnotation(tokens) {
    const finalToken = tokens[tokens.length - 1];
    const previousToken = tokens[tokens.length - 2];
    if (finalToken?.kind !== "text" || previousToken?.kind !== "bar") return null;
    // A trailing Repeat/Fadeout-style note is an arrangement annotation, not
    // a lyric.  Keep readable parenthesized dialogue as lyrics; only common
    // arrangement labels and strings made solely of notation characters form
    // an annotation suffix.
    const parenthesizedTrailingNote = isEscapedArrangementAnnotation(finalToken.value)
      || /^[ \t　]+[（(].+[）)]\s*$/u.test(finalToken.value);
    const readable = (isEscapedArrangementAnnotation(finalToken.value) ? "" : finalToken.value)
      .replace(/[（(]\s*(?:repeat|fade(?:out)?|fine|coda|segno|d\.?\s*[cs]\.?|to\s+coda|vamp|intro|outro|interlude|solo|break|instrumental|synth)\b[^）)]*[）)]/giu, "")
      .replace(/[\s　.:：,，、;；!?！？…・･\-–—_=+*/\\|<>〈〉《》「」『』【】［］(){}\[\]]/gu, "");
    if (readable && !parenthesizedTrailingNote) return null;
    return { musicTokens: tokens.slice(0, -1), suffix: finalToken.value, preserveCompact: !readable };
  }
  function isCodeOnly(tokens) {
    const annotation = splitTrailingCodeAnnotation(tokens);
    const musicTokens = annotation?.musicTokens || tokens;
    const hasWhiteNote = musicTokens.some((token) => token.kind === "text" && token.value.includes("[○]"));
    return hasChords(musicTokens) && !hasWhiteNote && !hasMeaningfulLyricText(musicTokens);
  }

  // A line may contain both sung measures and explicitly authored instrumental
  // measures. Parenthesized annotations remain authored text, but do not make
  // a measure lyric-bearing.
  function hasMeaningfulMeasureLyricText(tokens) {
    return tokens.some((token) => {
      if (token.kind !== "text") return false;
      let value = isStandaloneParenthesizedAnnotation(token.value) ? "" : token.value;
      value = value.replace(ARRANGEMENT_PARENTHESIS_RE, "");
      if (isStandaloneWaveMarker(value)) value = "";
      const content = value
        .replace(/\(\s*\d+\s*\/\s*\d+\s*\)/g, "")
        .replace(/\[○\]/g, "")
        .replace(/[=>≧]/g, "")
        .replace(/[\s　.:：]/g, "");
      return Boolean(content);
    });
  }

  function splitMeasureSpans(tokens) {
    const spans = [{ tokens: [], indices: [] }];
    const bars = [];
    tokens.forEach((token, index) => {
      if (token.kind === "bar") {
        bars.push(token);
        spans.push({ tokens: [], indices: [] });
      } else {
        spans[spans.length - 1].tokens.push(token);
        spans[spans.length - 1].indices.push(index);
      }
    });
    return { spans, bars };
  }

  function isCodeOnlyMeasure(tokens) {
    const hasWhiteNote = tokens.some((token) => token.kind === "text" && token.value.includes("[○]"));
    const hasMeterAnnotation = tokens.some((token) => token.kind === "text" && /\(\s*\d+\s*\/\s*\d+\s*\)/.test(token.value));
    return hasChords(tokens) && !hasWhiteNote && !hasMeterAnnotation && !hasMeaningfulMeasureLyricText(tokens);
  }

  function hasMixedLyricAndCodeOnlyMeasures(tokens) {
    const { spans } = splitMeasureSpans(tokens);
    return spans.some((span) => hasChords(span.tokens) && hasMeaningfulMeasureLyricText(span.tokens))
      && spans.filter((span) => isCodeOnlyMeasure(span.tokens)).length >= 2;
  }

  function trimMeasureTrailingWhitespace(tokens) {
    const trimmed = [...tokens];
    let trailing = "";
    while (trimmed.at(-1)?.kind === "text" && /^[ \t　]+$/u.test(trimmed.at(-1).value)) {
      trailing = trimmed.pop().value + trailing;
    }
    return { tokens: trimmed, trailing };
  }

  function serializeMixedMeasureTokens(tokens, settings) {
    const { spans, bars } = splitMeasureSpans(tokens);
    const codeOnly = spans.map((span) => isCodeOnlyMeasure(span.tokens));
    const output = [];
    spans.forEach((span, index) => {
      output.push(codeOnly[index]
        ? serializeCodeOnlyTokens(span.tokens, settings.hyphenSpacing)
        : serializeTokens(span.tokens, settings));
      if (index >= bars.length) return;
      const nextIsCodeOnly = codeOnly[index + 1];
      const trailingCodeOnlyBar = index + 1 === spans.length - 1 && !spans[index + 1].tokens.length && codeOnly[index];
      output.push(nextIsCodeOnly || trailingCodeOnlyBar ? "|" : "[|]");
    });
    return output.join("");
  }
  // In a lyric line followed by two or more authored rhythm measures, retain
  // the authored rhythm exactly while giving the lyric measures their normal
  // ChordWiki bar brackets.  This keeps dense `>==` patterns out of lyric
  // layout logic altogether.
  function serializeMixedAuthoredSource(tokens, settings) {
    const { spans, bars } = splitMeasureSpans(tokens);
    const codeOnly = spans.map((span) => isCodeOnlyMeasure(span.tokens));
    const output = [];
    spans.forEach((span, index) => {
      if (codeOnly[index]) {
        output.push(span.tokens.map((token) => token.kind === "chord" ? `[${token.value}]` : token.value).join(""));
      } else {
        let rendered = serializeTokens(span.tokens, settings);
        if (!chordsOf(span.tokens).length) rendered = rendered.replace(/^ /u, "　").replace(/ $/u, "　");
        output.push(rendered);
      }
      if (index < bars.length) output.push(codeOnly[index] ? "|" : "[|]");
    });
    return output.join("");
  }

  function moveCodeOnlyTrailingWhitespace(text, settings) {
    if (!String(text || "").includes("[|]")) return text;
    if (/\(\s*\d+\s*\/|\[○\]/u.test(String(text || ""))) return text;
    const parts = String(text || "").split(/(\[\|\]|\|)/u);
    const spans = [];
    const bars = [];
    parts.forEach((part) => (part === "[|]" || part === "|") ? bars.push(part) : spans.push(part));
    const isCodeOnlyText = (value) => {
      const withoutChords = value.replace(/\[[^\[\]]+\]/gu, "");
      return /\[[^\[\]]+\]/u.test(value) && !/[^\- \t　]/u.test(withoutChords);
    };
    const hasLyricText = spans.some((value) => {
      const spanTokens = parseTokens(value);
      return hasChords(spanTokens) && hasMeaningfulMeasureLyricText(spanTokens);
    });
    if (!hasLyricText || !spans.some(isCodeOnlyText)) return text;
    for (let index = 1; index < spans.length; index += 1) {
      if (!isCodeOnlyText(spans[index])) continue;
      const trailing = spans[index].match(/[ \t　]+$/u)?.[0] || "";
      if (!trailing) continue;
      spans[index] = spans[index].slice(0, -trailing.length);
      if (!isCodeOnlyText(spans[index - 1])) spans[index - 1] += "　";
    }
    return spans.reduce((output, span, index) => output + span + (bars[index] || ""), "");
  }
  function normalizeSingleLyricRhythmSpacing(tokens) {
    const { spans, bars } = splitMeasureSpans(tokens);
    const hasTarget = spans.some((span) => {
      const lyric = span.tokens.filter((token) => token.kind === "text").map((token) => token.value).join("").replace(/[ \t　]/gu, "");
      return span.tokens.some((token) => token.kind === "hyphen") && [...lyric].length === 1;
    });
    if (!hasTarget) return tokens;
    const output = [];
    spans.forEach((span, index) => {
      const lyric = span.tokens.filter((token) => token.kind === "text").map((token) => token.value).join("").replace(/[ \t　]/gu, "");
      const hasRhythm = span.tokens.some((token) => token.kind === "hyphen");
      const oneCharacterLyric = hasRhythm && [...lyric].length === 1;
      const codeOnly = hasRhythm && !lyric;
      if (oneCharacterLyric) {
        const chordIndex = span.tokens.findIndex((token) => token.kind === "chord");
        const hyphenIndices = span.tokens.map((token, tokenIndex) => token.kind === "hyphen" ? tokenIndex : -1).filter((tokenIndex) => tokenIndex >= 0);
        const lyricIndex = span.tokens.findIndex((token, tokenIndex) => tokenIndex > chordIndex && token.kind === "text" && token.value.replace(/[ \t　]/gu, ""));
        if (chordIndex >= 0 && lyricIndex > chordIndex && hyphenIndices.length >= 2) {
          const lyricToken = { ...span.tokens[lyricIndex], value: span.tokens[lyricIndex].value.replace(/[ \t　]/gu, "") };
          const omitted = new Set([lyricIndex, hyphenIndices[0], hyphenIndices[1]]);
          const remaining = span.tokens
            .filter((_token, tokenIndex) => !omitted.has(tokenIndex))
            .map((token) => token.kind === "text" ? { ...token, value: token.value.replace(/[ \t　]/gu, "") } : token);
          const remainingChordIndex = remaining.findIndex((token) => token.kind === "chord");
          output.push(
            ...remaining.slice(0, remainingChordIndex + 1),
            span.tokens[hyphenIndices[0]],
            lyricToken,
            span.tokens[hyphenIndices[1]],
            ...remaining.slice(remainingChordIndex + 1)
          );
        } else {
          output.push(...span.tokens.map((token) => token.kind === "text" ? { ...token, value: token.value.replace(/[ \t　]/gu, "") } : token));
        }
      } else if (hasTarget && codeOnly) {
        output.push(...span.tokens.map((token) => token.kind === "text" ? { ...token, value: token.value.replace(/[ \t　]/gu, "") } : token));
      } else output.push(...span.tokens);
      if (index < bars.length) output.push(bars[index]);
    });
    return output;
  }
  function encodeBeatValue(width) {
    if (width >= 0 && width <= 9) return String(width);
    if (width >= 10 && width <= 16) return String.fromCharCode("a".charCodeAt(0) + width - 10);
    if (width === 24) return "h";
    if (width === 32) return "i";
    return null;
  }
  function decodeBeatValue(character) {
    if (character === "@") return 0;
    if (/^[0-9]$/.test(character)) return Number(character);
    if (/^[a-g]$/i.test(character)) return character.toLowerCase().charCodeAt(0) - "a".charCodeAt(0) + 10;
    if (character.toLowerCase() === "h") return 24;
    if (character.toLowerCase() === "i") return 32;
    return null;
  }
  function beatCodeUnits(code) {
    const units = [];
    let modifiers = "";
    let pendingSync = 0;
    const characters = [...code.trim()];
    for (let index = 0; index < characters.length; index += 1) {
      const character = characters[index];
      const previousUnit = units[units.length - 1];
      const previousPreviousUnit = units[units.length - 2];
      const suffixStar = character === "*" && !modifiers && previousUnit && previousPreviousUnit?.whiteNoteMarker && (index === characters.length - 1 || characters[index + 1] === "@");
      if (suffixStar) { previousUnit.suffixStar = true; continue; }
      const suffixNoBar = character.toLowerCase() === "x" && !modifiers && previousUnit;
      if (suffixNoBar) { previousUnit.noTrailingBar = true; continue; }
      if (character === "^" || character === "*" || character.toLowerCase() === "x") { modifiers += character.toLowerCase(); continue; }
      if (character.toLowerCase() === "s") {
        if (modifiers && modifiers !== "*") return null;
        const syncAmount = modifiers === "*" ? 1 : 2;
        if (previousUnit && (previousUnit.width <= 0 || previousUnit.syncAfter || previousUnit.whiteNoteMarker || previousUnit.halfNote || previousUnit.accents)) return null;
        if (previousUnit) previousUnit.syncAfter = syncAmount;
        pendingSync = syncAmount;
        modifiers = "";
        continue;
      }
      if (character === "?") {
        if (modifiers || pendingSync) return null;
        units.push({ width: 0, accents: 0, halfNote: false, noLeadingBar: false, noTrailingBar: false, whiteNoteMarker: false, suffixStar: false, protectedMarker: true, syncBefore: 0, syncAfter: 0 });
        continue;
      }
      const width = decodeBeatValue(character);
      if (width === null) return null;
      const unit = { width, accents: (modifiers.match(/\^/g) || []).length, halfNote: modifiers.includes("*"), noLeadingBar: modifiers.includes("x"), noTrailingBar: false, whiteNoteMarker: character === "@", suffixStar: false, syncBefore: pendingSync, syncAfter: 0 };
      if (pendingSync && (unit.width <= 0 || unit.whiteNoteMarker || unit.halfNote || unit.accents)) return null;
      units.push(unit);
      pendingSync = false;
      modifiers = "";
    }
    return modifiers || pendingSync ? null : units;
  }
  function serializeBeatUnit(unit) {
    if (unit.protectedMarker) return "?";
    const value = encodeBeatValue(unit.width);
    if (value === null) return null;
    return `${unit.noLeadingBar ? "x" : ""}${"^".repeat(unit.accents || 0)}${unit.halfNote ? "*" : ""}${unit.whiteNoteMarker ? "@" : value}${unit.noTrailingBar ? "x" : ""}`;
  }
  function expandedComparableUnits(code, slotCount) {
    const units = beatCodeUnits(String(code || ""));
    if (!units?.length) return null;
    return units.length === slotCount ? units : null;
  }
  function correctionUnitSignature(unit) {
    return [
      unit.width, unit.accents || 0, Boolean(unit.halfNote), Boolean(unit.noLeadingBar),
      Boolean(unit.noTrailingBar), Boolean(unit.whiteNoteMarker), Boolean(unit.suffixStar),
      Number(unit.syncBefore) || 0, Number(unit.syncAfter) || 0
    ].join(":");
  }
  function correctionRhythmSignature(unit) {
    return [
      unit.width, unit.accents || 0, Boolean(unit.halfNote), Boolean(unit.whiteNoteMarker),
      Boolean(unit.suffixStar), Number(unit.syncBefore) || 0, Number(unit.syncAfter) || 0
    ].join(":");
  }
  function leadingBarAndBody(interval) {
    if (interval.startsWith("[|]")) return { bar: "[|]", body: interval.slice(3) };
    if (interval.startsWith("|")) return { bar: "|", body: interval.slice(1) };
    return { bar: "", body: interval };
  }
  function renderedSlotIntervals(body) {
    const value = String(body || "");
    const starts = [];
    for (const match of value.matchAll(/\[([^\[\]\r\n]+)\]/g)) {
      if (match[1] !== "○" && !isChordSymbol(match[1])) continue;
      let start = match.index;
      if (start >= 3 && value.slice(start - 3, start) === "[|]") start -= 3;
      else if (start >= 1 && value[start - 1] === "|") start -= 1;
      starts.push(start);
    }
    if (!starts.length) return null;
    return {
      prefix: value.slice(0, starts[0]),
      intervals: starts.map((start, index) => value.slice(start, starts[index + 1] ?? value.length))
    };
  }
  function mergeCorrectionScope(currentBody, renderedBody, previousCode, nextCode, settings) {
    const current = renderedSlotIntervals(currentBody);
    const rendered = renderedSlotIntervals(renderedBody);
    if (!current || !rendered) return renderedBody;
    const previousUnits = expandedComparableUnits(previousCode, current.intervals.length);
    const nextUnits = expandedComparableUnits(nextCode, rendered.intervals.length);
    if (!previousUnits || !nextUnits) return renderedBody;

    const capacity = Math.max(1, Number(settings.measureCapacity) || 1) * 2;
    const fineWidth = (unit) => (unit.width * 2) + (Number(unit.syncBefore) || 0) - (Number(unit.syncAfter) || 0);
    if (current.intervals.length !== rendered.intervals.length) {
      const commonCount = Math.min(previousUnits.length, nextUnits.length);
      let commonPrefix = 0;
      while (commonPrefix < commonCount && correctionUnitSignature(previousUnits[commonPrefix]) === correctionUnitSignature(nextUnits[commonPrefix])) commonPrefix += 1;
      let preserveCount = 0;
      let cumulative = 0;
      for (let index = 0; index < commonPrefix; index += 1) {
        cumulative += fineWidth(previousUnits[index]);
        if (cumulative % capacity === 0) preserveCount = index + 1;
      }
      return current.prefix
        + current.intervals.slice(0, preserveCount).join("")
        + rendered.intervals.slice(preserveCount).join("");
    }
    const slotCount = rendered.intervals.length;

    const changed = [];
    for (let index = 0; index < slotCount; index += 1) {
      if (correctionUnitSignature(previousUnits[index]) !== correctionUnitSignature(nextUnits[index])) changed.push(index);
    }
    if (!changed.length) return currentBody;

    // Compare both ordinary and syncopated values on the finer (=) grid.
    // This lets the affected range stop at the first measure boundary where
    // the old and new cumulative positions meet again.
    const previousCumulative = [];
    const nextCumulative = [];
    previousUnits.forEach((unit, index) => {
      previousCumulative[index] = (previousCumulative[index - 1] || 0) + fineWidth(unit);
      nextCumulative[index] = (nextCumulative[index - 1] || 0) + fineWidth(nextUnits[index]);
    });

    const firstChanged = changed[0];
    const lastChanged = changed[changed.length - 1];
    let scopeStart = 0;
    for (let index = 0; index < firstChanged; index += 1) {
      if (previousCumulative[index] === nextCumulative[index] && previousCumulative[index] % capacity === 0) scopeStart = index + 1;
    }
    let scopeEnd = slotCount - 1;
    for (let index = lastChanged; index < slotCount; index += 1) {
      if (previousCumulative[index] === nextCumulative[index] && previousCumulative[index] % capacity === 0) {
        scopeEnd = index;
        break;
      }
    }

    // A trailing-bar modifier is rendered immediately before the next slot.
    // Include that slot so changing 4x can remove the following boundary.
    changed.forEach((index) => {
      if (previousUnits[index].noTrailingBar !== nextUnits[index].noTrailingBar) scopeEnd = Math.max(scopeEnd, Math.min(slotCount - 1, index + 1));
    });

    const intervals = current.intervals.map((interval, index) => {
      if (index < scopeStart || index > scopeEnd) return interval;
      const previousPosition = (previousCumulative[index - 1] || 0) % capacity;
      const nextPosition = (nextCumulative[index - 1] || 0) % capacity;
      if (previousPosition !== nextPosition || correctionRhythmSignature(previousUnits[index]) !== correctionRhythmSignature(nextUnits[index])) return rendered.intervals[index];
      const currentParts = leadingBarAndBody(interval);
      const renderedParts = leadingBarAndBody(rendered.intervals[index]);
      return renderedParts.bar + currentParts.body;
    });
    return (scopeStart === 0 ? rendered.prefix : current.prefix) + intervals.join("");
  }
  function expandedBeatCode(code, body) {
    const tokens = parseTokens(body);
    const chordCount = chordsOf(tokens).length;
    const whiteNoteCount = tokens.filter((token) => token.kind === "text" && token.value === "[○]").length;
    const units = beatCodeUnits(code);
    if (!units || units.length !== 1) return code;
    if (!whiteNoteCount) return chordCount > 1 ? code.repeat(chordCount) : code;
    let expanded = "";
    tokens.forEach((token, index) => {
      if (token.kind !== "chord") return;
      if (tokens[index + 1]?.kind === "text" && tokens[index + 1].value === "[○]") expanded += `@${code}`;
      else expanded += code;
    });
    return expanded;
  }
  function encodeTerminalWhiteNote(code, body) {
    const tokens = parseTokens(body);
    let finalChordIndex = -1;
    let chordCount = 0;
    tokens.forEach((token, index) => { if (token.kind === "chord") { finalChordIndex = index; chordCount += 1; } });
    if (chordCount < 2) return code;
    if (finalChordIndex < 0 || tokens[finalChordIndex + 1]?.kind !== "text" || tokens[finalChordIndex + 1].value !== "[○]") return code;
    if (tokens.slice(finalChordIndex + 2).some((token) => token.kind === "hyphen")) return code;
    const units = beatCodeUnits(code);
    if (!units?.length) return code;
    return [...units.slice(0, -1).map(serializeBeatUnit), "@"].join("");
  }
  // 自動の値だけ：行の末尾のコードが括弧つき [( )] なら、そのコードは次の行へのつなぎなので拍を 0 にする。
  function zeroParenthesizedTail(code, body) {
    const chords = parseTokens(body).filter((token) => token.kind === "chord");
    const finalChord = chords[chords.length - 1]?.value || "";
    if (!(finalChord.startsWith("(") && finalChord.endsWith(")"))) return code;
    const units = beatCodeUnits(code);
    if (!units || units.length !== chords.length) return code;
    return [...units.slice(0, -1).map(serializeBeatUnit), "0"].join("");
  }
  function compactUniform(code) { return code && [...code].every((char) => char === code[0]) ? code[0] : code; }
  function beatMarker(width) { return `[${"-".repeat(width)}]`; }
  function beatMarkers(width, unit) { let result = ""; for (let offset = 0; offset < width; offset += unit) result += beatMarker(Math.min(unit, width - offset)); return result; }
  function visibleBeatMarker(unit, settings, preposeShort = false, position = null) {
    const symbol = unit.halfNote ? "=" : "-";
    let marker = symbol.repeat(unit.width);
    if (unit.accents) {
      const accent = unit.halfNote ? "≧" : ">";
      marker = accent.repeat(Math.min(unit.accents, unit.width)) + marker.slice(Math.min(unit.accents, unit.width));
    }
    const appendSuffix = (rendered) => unit.suffixStar ? rendered.replace(/\]$/, "*]") : rendered;
    const spacing = settings.hyphenSpacing;
    const midpoint = Number(settings.measureCapacity) / 2;
    if (position !== null && [6, 8].includes(Number(settings.measureCapacity)) && Number(spacing) === midpoint
      && !unit.halfNote && !unit.accents && !unit.suffixStar
      && position < midpoint && position + unit.width > midpoint) {
      const firstWidth = midpoint - position;
      return serializeTokens([
        { kind: "hyphen", value: marker.slice(0, firstWidth) },
        { kind: "hyphen", value: marker.slice(firstWidth) }
      ], settings);
    }
    if (preposeShort && (symbol === "-" || !unit.accents) && spacing > 0 && unit.width > spacing && unit.width % spacing) {
      const shortWidth = unit.width % spacing;
      const chunks = [marker.slice(0, shortWidth)];
      for (let offset = shortWidth; offset < marker.length; offset += spacing) chunks.push(marker.slice(offset, offset + spacing));
      return appendSuffix(chunks.map((chunk) => `[${chunk}]`).join(""));
    }
    return appendSuffix(serializeTokens([{ kind: "hyphen", value: marker }], settings));
  }
  function visibleSyncopatedMarker(fineWidth, finePosition, settings, preposeShort = false) {
    let remaining = fineWidth;
    const chunks = [];
    if (finePosition % 2 && remaining > 0) {
      chunks.push("=");
      remaining -= 1;
    }
    const hyphenCount = Math.floor(remaining / 2);
    const trailingHalf = remaining % 2;
    const spacing = Math.max(0, Number(settings.hyphenSpacing) || 0);
    if (hyphenCount > 0) {
      if (spacing > 0) {
        const shortWidth = hyphenCount % spacing;
        if (preposeShort && shortWidth) {
          chunks.push("-".repeat(shortWidth));
          for (let offset = shortWidth; offset < hyphenCount; offset += spacing) chunks.push("-".repeat(Math.min(spacing, hyphenCount - offset)));
        } else {
          for (let offset = 0; offset < hyphenCount; offset += spacing) chunks.push("-".repeat(Math.min(spacing, hyphenCount - offset)));
        }
      } else chunks.push("-".repeat(hyphenCount));
    }
    if (trailingHalf) {
      if (chunks.length && chunks[0] !== "=") chunks[chunks.length - 1] += "=";
      else chunks.push("=");
    }
    return chunks.map((chunk) => `[${chunk}]`).join("");
  }

  const LYRIC_TRAILING_SYMBOL_RE = /^[)）\]］}｝〉》」『』【】〔〕〗〙〛、。，．・：；！？!?.,:;…]/u;
  function lyricSpanWithClosingMarks(value, span) {
    let resolved = span;
    for (const character of [...value.slice(resolved)]) {
      if (!LYRIC_TRAILING_SYMBOL_RE.test(character)) break;
      resolved += character.length;
    }
    return resolved;
  }

  function attachTrailingSymbolsToPreviousLyric(parts) {
    for (let index = 1; index < parts.length; index += 1) {
      const trailingSymbols = leadingTrailingSymbols(parts[index]);
      if (!trailingSymbols || !parts[index - 1]) continue;
      parts[index - 1] += trailingSymbols;
      parts[index] = parts[index].slice(trailingSymbols.length);
    }
    return parts;
  }

  function leadingTrailingSymbols(value) {
    return String(value || "").match(/^[)）\]］}｝〉》」『』【】〔〕〗〙〛、。，．・：；！？!?.,:;…]+/u)?.[0] || "";
  }

  function attachLeadingTrailingSymbolsAcrossBar(tokens) {
    const output = tokens.map((part) => part.kind === "text" ? { ...part } : part);
    for (let index = 0; index < output.length; index += 1) {
      const token = output[index];
      if (token.kind !== "text") continue;
      const trailingSymbols = leadingTrailingSymbols(token.value);
      if (!trailingSymbols) continue;
      let cursor = index - 1;
      let crossedMusic = false;
      while (cursor >= 0 && ["hyphen", "chord", "bar"].includes(output[cursor].kind)) {
        crossedMusic = true;
        cursor -= 1;
      }
      if (!crossedMusic) continue;
      const previousLyric = output[cursor];
      if (previousLyric?.kind !== "text" || !previousLyric.value) continue;
      previousLyric.value += trailingSymbols;
      token.value = token.value.slice(trailingSymbols.length);
      if (!token.value) {
        output.splice(index, 1);
        index -= 1;
      }
    }
    return output;
  }
  function firstLyricSpan(value) {
    const english = value.match(/^(?:\p{Script=Latin}\p{Mark}*)+(?:['’ʼ-](?:\p{Script=Latin}\p{Mark}*)+)*/u);
    if (english) return lyricSpanWithClosingMarks(value, english[0].length);
    const characters = [...value];
    const first = characters[0] || "";
    if (!/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/u.test(first)) return 0;
    let span = first.length;
    for (const character of [...value.slice(span)]) {
      if (!/\p{Mark}/u.test(character)) break;
      span += character.length;
    }
    return lyricSpanWithClosingMarks(value, span);
  }

  function lyricGraphemes(value) {
    // Only automatic placement uses these units. Authored chord/bar tokens
    // have already separated text, so manual boundaries remain editable.
    if (/\p{Script=Latin}/u.test(value)) {
      const parts = value.split(/((?:\p{Script=Latin}\p{Mark}*)+(?:['’ʼ-](?:\p{Script=Latin}\p{Mark}*)+)*)/u);
      const units = parts.flatMap((part) => /^\p{Script=Latin}/u.test(part) ? [part] : lyricGraphemes(part));
      const grouped = [];
      for (const unit of units) {
        if (grouped.length && (/^\s+$/u.test(unit) || LYRIC_TRAILING_SYMBOL_RE.test(unit))) grouped[grouped.length - 1] += unit;
        else grouped.push(unit);
      }
      return grouped;
    }
    if (typeof Intl?.Segmenter === "function") {
      return [...new Intl.Segmenter("ja", { granularity: "grapheme" }).segment(value)]
        .map((part) => part.segment);
    }
    const graphemes = [];
    for (const character of [...value]) {
      if (graphemes.length && /\p{Mark}/u.test(character)) graphemes[graphemes.length - 1] += character;
      else graphemes.push(character);
    }
    return graphemes;
  }

  function longBeatLyricDistribution(unit, followingLyric, position, capacity, settings, syncopated, authoredLyric) {
    // Leading/trailing syncopation still has visible rhythm markers across the
    // measure boundary, so distribute lyrics across those markers as well.
    const placementMode = settings.longBeatLyricPlacement == null ? -1 : Number(settings.longBeatLyricPlacement);
    if (![0, 1, 2, 3, 4].includes(placementMode)) return null;
    if (syncopated && unit.width <= Math.max(1, Number(settings.hyphenUnit) || 1)) return null;
    if (unit.halfNote || unit.accents || unit.suffixStar || unit.noLeadingBar || unit.noTrailingBar) return null;
    if (followingLyric?.kind !== "text") return null;
    const authoredText = String(authoredLyric || "");
    if (!authoredText || !followingLyric.value.startsWith(authoredText)) return null;
    // Full-width spaces are authored lyric spacing, not padding. Keep them in
    // the rendered phrase while excluding them from the beat-count calculation.
    const phrase = authoredText;
    const characters = lyricGraphemes(phrase);
    const lyricCharacterCount = characters.filter((character) => !/^\s$/u.test(character)).length;
    if (!lyricCharacterCount) return null;

    const spacing = Math.max(0, Number(settings.hyphenSpacing) || 0);
    const alignedGrid = !syncopated && [6, 8].includes(capacity) && spacing === capacity / 2;
    const leadingSingleBeat = spacing > 0
      && position > 0
      && capacity - position === 1
      && ((unit.width % spacing === 1 && unit.width >= (spacing * 2) + 1)
        || (settings.shortFractionPrepose && unit.width === spacing && unit.width > 1));
    // A one-beat remainder must stay available to the fractional-prepose
    // logic below.  Otherwise the long-beat placement mode consumes the
    // whole lyric before the 5-beat unit can place its short marker and lyric
    // character together (for example 53 -> 4+1+3).
    if (spacing > 0 && unit.width > spacing && unit.width % spacing === 1 && !leadingSingleBeat
      && !(alignedGrid && (unit.width !== 5 || position !== 0))) return null;
    let remaining = leadingSingleBeat ? unit.width - 1 : unit.width;
    let plannedPosition = leadingSingleBeat ? 0 : position;
    let markerCount = 0;
    while (remaining > 0) {
      const available = capacity - plannedPosition || capacity;
      const segmentWidth = Math.min(remaining, available);
      markerCount += alignedGrid
        ? (visibleBeatMarker({ ...unit, width: segmentWidth }, settings, plannedPosition > 0 && plannedPosition + segmentWidth === capacity, plannedPosition).match(/\[/g) || []).length
        : spacing > 0 ? Math.ceil(segmentWidth / spacing) : 1;
      plannedPosition = (plannedPosition + segmentWidth) % capacity;
      remaining -= segmentWidth;
    }
    // Keep the beat-grid boundary visible after a one-hyphen anticipation,
    // including a short 3-hyphen duration and a single lyric grapheme.
    const shortGridSplit = placementMode === 2 && Boolean(settings.shortFractionPrepose)
      && unit.width > 1 && unit.width < spacing
      && position % spacing === spacing - 1;
    const forcedSpacingSplit = markerCount < 2
      && !alignedGrid
      && [0, 1, 2].includes(placementMode)
      && ((unit.width === Number(settings.hyphenUnit) && unit.width === spacing) || shortGridSplit)
      && unit.width >= 2
      && position > 0
      && position + unit.width < capacity
      && (lyricCharacterCount >= 2 || shortGridSplit);
    if (forcedSpacingSplit) markerCount = 2;
    if (leadingSingleBeat) markerCount += 1;
    if (markerCount < 2) return null;
    const forceFirstLyricSplit = forcedSpacingSplit
      || (alignedGrid && unit.width === spacing && position % spacing === spacing - 1);

    // Automatic mode only splits an ordinary one-unit beat when it has at
    // least two lyric graphemes.  Longer ballad-like durations keep the
    // established front placement unless the user explicitly chooses another
    // placement mode.
    const effectivePlacementMode = placementMode === 0
      ? (forceFirstLyricSplit ? 1 : 3)
      : placementMode;
    const splitPhrase = (text, splitCharacters, count, mode, forceFirstSplit = false) => {
      if (count === 1) return [text];
      if (mode === 3 || mode === 4) {
        const grouped = Array.from({ length: count }, () => "");
        grouped[mode === 3 ? 0 : count - 1] = text;
        return grouped;
      }
      if (mode === 1) {
        const boundaryIndex = text.indexOf("　");
        let front;
        let back;
        if (!/\p{Script=Latin}/u.test(text) && boundaryIndex > 0 && text.slice(boundaryIndex + 1).replace(/　/gu, "")) {
          front = text.slice(0, boundaryIndex + 1);
          back = text.slice(boundaryIndex + 1);
        } else if (forceFirstSplit) {
          front = splitCharacters[0] || "";
          back = splitCharacters.slice(1).join("");
        } else {
          const frontSize = Math.ceil(splitCharacters.length / 2);
          front = splitCharacters.slice(0, frontSize).join("");
          back = splitCharacters.slice(frontSize).join("");
        }
        const split = Array.from({ length: count }, () => "");
        split[0] = front;
        split[count - 1] = back;
        return attachTrailingSymbolsToPreviousLyric(split);
      }
      if (forceFirstSplit) {
        const split = Array.from({ length: count }, () => "");
        split[0] = splitCharacters[0] || "";
        split[count - 1] = splitCharacters.slice(1).join("");
        return attachTrailingSymbolsToPreviousLyric(split);
      }
      const lyricCharacters = splitCharacters.filter((character) => !/^\s$/u.test(character));
      const baseSize = Math.floor(lyricCharacters.length / count);
      const remainder = lyricCharacters.length % count;
      const targetSizes = Array.from({ length: count }, (_unused, markerIndex) => baseSize + (markerIndex < remainder ? 1 : 0));
      const split = Array.from({ length: count }, () => "");
      let markerIndex = 0;
      let characterIndex = 0;
      for (const character of splitCharacters) {
        if (/^\s$/u.test(character)) {
          const whitespaceIndex = split[markerIndex] ? markerIndex : Math.max(0, markerIndex - 1);
          split[whitespaceIndex] += character;
          continue;
        }
        split[markerIndex] += character;
        characterIndex += 1;
        if (characterIndex >= targetSizes[markerIndex] && markerIndex < count - 1) {
          markerIndex += 1;
          if (/\p{Script=Latin}/u.test(text)) characterIndex = 0;
        }
      }
      return attachTrailingSymbolsToPreviousLyric(split);
    };
    let insertions;
    if (leadingSingleBeat) {
      const leadingSpaces = phrase.match(/^\s*/u)[0];
      const preposed = settings.shortFractionPrepose ? leadingSpaces + characters.find((character) => !/^\s$/u.test(character)) : "";
      const distributedPhrase = settings.shortFractionPrepose ? phrase.slice(preposed.length) : phrase;
      const distributedCharacters = lyricGraphemes(distributedPhrase);
      insertions = [preposed, ...splitPhrase(distributedPhrase, distributedCharacters, markerCount - 1, effectivePlacementMode, forceFirstLyricSplit)];
    } else {
      const distributedCharacters = shortGridSplit ? lyricGraphemes(phrase) : characters;
      insertions = splitPhrase(phrase, distributedCharacters, markerCount, effectivePlacementMode, forceFirstLyricSplit);
    }
    return { insertions, markerIndex: 0, consumedLength: authoredText.length, forcedSpacingSplit, startPosition: position };
  }

  function insertDistributedLyric(rendered, distribution) {
    return rendered.replace(/\[[^\[\]\r\n]+\]/g, (marker) => {
      const insertion = distribution.insertions[distribution.markerIndex] || "";
      distribution.markerIndex += 1;
      return marker + insertion;
    });
  }

  function applyAdoptedFractionalLyricLayout(body, code, settings) {
    if (!settings.shortFractionPrepose || !String(code || "").includes("5")) return body;
    let output = body.replace(/(\[[^\[\]\r\n]+\])(\[----\])([^\[\]\r\n]+)(\[-\])([^\[\]\r\n]+)(?=\[[^\[\]\r\n]+\])/gu,
      (match, chord, longMarker, firstLyric, shortMarker, remainingLyric) => {
        const lyric = attachTrailingSymbolsToPreviousLyric(lyricGraphemes(`${firstLyric}${remainingLyric}`)).filter(Boolean);
        if (lyric.length < 2) return match;
        return `${chord}${longMarker}${lyric.slice(0, -1).join("")}${shortMarker}${lyric.at(-1)}`;
      });
    if (/5/.test(String(code)) && /\[\|\]\[---\]\[\|\]$/u.test(output)) {
      output = output.replace(/\[\|\]\[---\]\[\|\]$/u, "[|][---]");
    }
    return output;
  }

  function distributePickupMarkerLyrics(body, settings) {
    const placementMode = settings.longBeatLyricPlacement == null ? -1 : Number(settings.longBeatLyricPlacement);
    if (![0, 1, 2, 3, 4].includes(placementMode)) return body;
    const pickupDistributed = String(body || "").replace(/(\[-\])([^\[\]|]*)\[\|\]((?:\[-+\]){2})([^\[\]|]+)/gu,
      (match, pickup, beforeBar, markerRun, lyric) => {
        const firstSpan = lyric.includes("　")
          ? lyric.indexOf("　") + 1
          : firstLyricSpan(lyric);
        if (!firstSpan || firstSpan >= lyric.length) return match;
        const markers = markerRun.match(/\[-+\]/gu) || [];
        if (markers.length !== 2) return match;
        if (markers[0].replace(/[^-]/gu, "").length !== Math.max(1, Number(settings.hyphenSpacing) || 1)) return match;
        return `${pickup}${beforeBar}[|]${markers[0]}${lyric.slice(0, firstSpan)}${markers[1]}${lyric.slice(firstSpan)}`;
      });
    if (placementMode !== 2) return pickupDistributed;
    return pickupDistributed.replace(/(\[[^\[\]|]+\])((?:\[-+\]){2})([^\[\]|]+?)(?=\[[^\[\]|]+\])/gu,
      (match, chord, markerRun, lyric) => {
        if (!isChordSymbol(chord.slice(1, -1))) return match;
        const markers = markerRun.match(/\[-+\]/gu) || [];
        const widths = markers.map((marker) => marker.replace(/[^-]/gu, "").length);
        const totalWidth = widths.reduce((sum, width) => sum + width, 0);
        const characters = lyricGraphemes(lyric);
        if (totalWidth <= 0 || characters.length < 2 || widths.some((width) => width <= 0)) return match;
        const firstCount = Math.max(1, Math.min(characters.length - 1, Math.ceil(characters.length * widths[0] / totalWidth)));
        return `${chord}${markers[0]}${characters.slice(0, firstCount).join("")}${markers[1]}${characters.slice(firstCount).join("")}`;
      });
  }

  function applySingleChordPickupTail(body, tailWidth) {
    const match = body.match(/^(\[[^\[\]\r\n]+\])(\[-+\])([^\[\]\r\n]*)\[\|\]$/u);
    if (!match) return body;
    const lyric = lyricGraphemes(match[3]);
    const first = lyric.shift() || "";
    const rest = lyric.join("");
    return `${match[1]}${match[2]}${first}[|][${"-".repeat(tailWidth)}]${rest}`;
  }

  function beatCountError(targetCount, specifiedCount) {
    const difference = specifiedCount - targetCount;
    if (difference < 0) return `行修正の指定が${Math.abs(difference)}個足りないため反映できません（修正対象${targetCount}か所／指定${specifiedCount}個）。`;
    if (difference > 0) return `行修正の指定が${difference}個多いため反映できません（修正対象${targetCount}か所／指定${specifiedCount}個）。`;
    return `行修正の指定を修正対象へ対応づけられないため反映できません（修正対象${targetCount}か所／指定${specifiedCount}個）。`;
  }

  function correctionBarAnchor(code) {
    const value = String(code || "").trim();
    const anchors = [...value.matchAll(/[|/]/g)];
    if (!anchors.length) return null;
    if (anchors.filter(([value]) => value === "|").length > 1) return { ok: false, message: "行修正の小節頭記号|は1行に1個だけ指定してください。/は複数指定できます。" };
    if (anchors.length !== 1) return { ok: false, message: "複数の/は各小節またぎの長さ指定へ対応づけてください。" };
    const first = anchors[0].index;
    const before = value.slice(0, first);
    const after = value.slice(first + 1);
    const precedingUnits = before ? beatCodeUnits(before) : [];
    const followingUnits = after ? beatCodeUnits(after) : null;
    if (!precedingUnits?.length || !followingUnits?.length) return { ok: false, message: "|または/の前後に、コードへ適用する長さを指定してください。" };
    return { ok: true, forcedBarBeforeSlot: precedingUnits.length, fullCode: before + after };
  }

  function renderMultiAnchorCorrection(body, code, settings, authoredBody = body) {
    if ((String(code).match(/\//g) || []).length < 2) return null;
    const segments = String(code).split("/").map((segment) => beatCodeUnits(segment));
    if (segments.some((segment) => !segment?.length) || segments[0].length < 1) return null;
    const sourceTokens = parseTokens(authoredBody);
    const entries = [];
    sourceTokens.forEach((token, index) => {
      if (token.kind !== "chord") return;
      entries.push({ chord: token.value, lyric: sourceTokens[index + 1]?.kind === "text" ? sourceTokens[index + 1].value : "" });
    });
    const expectedChords = segments[0].length + segments.slice(1).reduce((sum, segment) => sum + segment.length - 1, 0);
    const hasAuthoredBars = parseTokens(authoredBody).some((token) => token.kind === "bar");
    if (segments.slice(1, -1).some((segment) => segment.length < 2)) return null;
    const marker = (unit) => visibleBeatMarker(unit, settings, false);
    const finalSegmentChords = segments.at(-1).length >= 2 ? segments.at(-1).length - 1 : 1;
    const authoredExpectedChords = segments.slice(0, -1).reduce((sum, segment) => sum + segment.length, 0) + finalSegmentChords;
    const useAuthoredSegmentMapping = hasAuthoredBars || authoredExpectedChords === entries.length;
    if (!useAuthoredSegmentMapping && expectedChords !== entries.length) return null;
    if (useAuthoredSegmentMapping) {
      const authoredOutput = [];
      let authoredEntryIndex = 0;
      segments.forEach((segment, segmentIndex) => {
        if (segmentIndex > 0) authoredOutput.push("[|]");
        const isFinal = segmentIndex === segments.length - 1;
        if (isFinal) {
          const continuationEntry = entries[entries.length - 1];
          authoredOutput.push(marker(segment[0]), continuationEntry.lyric);
          if (segment.length >= 2) {
            segment.slice(1).forEach((unit, unitIndex) => {
              const entry = entries[entries.length - 1 + unitIndex];
              authoredOutput.push(`[${entry.chord}]`, marker(unit));
            });
          } else {
            authoredOutput.push(`[${continuationEntry.chord}]`, marker({ width: Math.max(1, Number(settings.hyphenUnit) || 1) }));
          }
        } else {
          segment.forEach((unit) => {
            const entry = entries[authoredEntryIndex++];
            authoredOutput.push(`[${entry.chord}]`, marker(unit), entry.lyric);
          });
        }
      });
      authoredOutput.push("[|]");
      return { ok: true, body: authoredOutput.join("") };
    }
    const output = [];
    let entryIndex = 0;
    let pendingLyric = "";
    segments.forEach((segment, segmentIndex) => {
      if (segmentIndex > 0) {
        output.push("[|]", marker(segment[0]), pendingLyric);
        pendingLyric = "";
      }
      const chordUnits = segmentIndex === 0 ? segment : segment.slice(1);
      chordUnits.forEach((unit, unitIndex) => {
        const entry = entries[entryIndex++];
        output.push(`[${entry.chord}]`, marker(unit));
        if (segmentIndex < segments.length - 1 && unitIndex === chordUnits.length - 1) {
          const lyric = lyricGraphemes(entry.lyric);
          output.push(lyric.shift() || "");
          pendingLyric = lyric.join("");
        } else {
          output.push(entry.lyric);
        }
      });
    });
    output.push("[|]");
    return { ok: true, body: output.join("") };
  }

  function renderWithBeatCode(body, code, settings, authoredBody = body, automaticCode = "") {
    // CONVERT-016: preserveOuterWhitespace() re-adds the source line-end whitespace once; a trailing gap is not lyric text.
    body = String(body ?? "").replace(/[ \t　]+$/u, "");
    authoredBody = String(authoredBody ?? "").replace(/[ \t　]+$/u, "");
    const multiAnchor = renderMultiAnchorCorrection(body, code, settings, authoredBody);
    if (multiAnchor) return multiAnchor;
    const anchor = correctionBarAnchor(code);
    if (anchor && !anchor.ok) return anchor;
    const forcedBarBeforeSlot = anchor?.forcedBarBeforeSlot ?? -1;
    const effectiveCode = anchor?.fullCode || code;
    const parsedSourceTokens = parseTokens(body);
    const authoredTokens = parseTokens(authoredBody);
    const authoredBarSource = authoredTokens.some((token) => token.kind === "bar");
    const authoredSegments = [];
    if (authoredBarSource && !authoredTokens.some((token) => token.kind === "hyphen")) {
      let segment = [];
      authoredTokens.forEach((token) => {
        if (token.kind === "bar") {
          authoredSegments.push(segment);
          segment = [];
        } else segment.push(token);
      });
      authoredSegments.push(segment);
    }
    const authoredChord = authoredSegments[0]?.find((token) => token.kind === "chord")?.value || "";
    const authoredContinuationWidth = String(code || "").trim().toLowerCase() === "c"
      || String(code || "").trim() === "12" ? 12 : 0;
    const correctionUnits = beatCodeUnits(String(code || ""));
    const boundarySegments = authoredSegments.length >= 2
      && !authoredSegments[0].some((token) => token.kind === "chord" || token.kind === "text")
      && !authoredSegments[authoredSegments.length - 1].some((token) => token.kind === "chord" || token.kind === "text")
      ? authoredSegments.slice(1, -1)
      : authoredSegments;
    const boundaryChordIndexes = boundarySegments.map((parts) => parts.findIndex((token) => token.kind === "chord"));
    const authoredSplitContinuation = boundarySegments.length > 0
      && correctionUnits?.length === boundaryChordIndexes.filter((index) => index >= 0).length
      && correctionUnits.length * 2 === boundarySegments.length
      && correctionUnits.every((unit) => unit.width === Number(settings.measureCapacity))
      && boundaryChordIndexes.every((index, segmentIndex) => index >= 0 ? segmentIndex % 2 === 0 : true)
      && boundaryChordIndexes.filter((index) => index >= 0).every((_index, chordIndex) => chordIndex * 2 < boundarySegments.length);
    if (authoredSplitContinuation && settings.showContinuationChord) {
      const marker = visibleBeatMarker({ width: settings.measureCapacity, halfNote: false, accents: 0, suffixStar: false }, settings, false);
      const carried = ["[|]"];
      let currentChord = "";
      boundarySegments.forEach((parts, segmentIndex) => {
        const authoredIndex = parts.findIndex((token) => token.kind === "chord");
        if (authoredIndex >= 0) currentChord = parts[authoredIndex].value;
        const text = parts.filter((token) => token.kind === "text").map((token) => token.value).join("");
        if (segmentIndex > 0) carried.push("[|]");
        if (currentChord) carried.push(`[${currentChord}]`);
        carried.push(marker, text);
      });
      carried.push("[|]");
      return { ok: true, body: carried.join("") };
    }
    const authoredContinuationSegments = authoredSegments.length > 1
      && authoredChord
      && authoredContinuationWidth >= (Number(settings.measureCapacity) || 1) * authoredSegments.length
      && authoredSegments.every((parts, index) => index === 0
        ? parts.some((token) => token.kind === "chord")
        : !parts.some((token) => token.kind === "chord"));
    if (authoredContinuationSegments && settings.showContinuationChord) {
      const marker = visibleBeatMarker({ width: settings.measureCapacity, halfNote: false, accents: 0, suffixStar: false }, settings, false);
      const carried = ["[|]"];
      authoredSegments.forEach((parts, index) => {
        if (index > 0) carried.push("[|]");
        carried.push(`[${authoredChord}]`, marker, parts.filter((token) => token.kind === "text").map((token) => token.value).join(""));
      });
      carried.push("[|]");
      return { ok: true, body: carried.join("") };
    }
    const protectedRhythms = [];
    parsedSourceTokens.forEach((token, index) => {
      if (token.kind !== "chord") return;
      const nextChord = parsedSourceTokens.findIndex((following, followingIndex) => followingIndex > index && following.kind === "chord");
      const end = nextChord < 0 ? parsedSourceTokens.length : nextChord;
      protectedRhythms.push(parsedSourceTokens.slice(index + 1, end).filter((following) => following.kind === "hyphen").map((following) => following.value));
    });
    const authoredFollowingLyrics = [];
    authoredTokens.forEach((token, index) => {
      if (token.kind !== "chord") return;
      const followingText = authoredTokens[index + 1];
      authoredFollowingLyrics.push(followingText?.kind === "text" ? followingText.value : "");
    });
    // Row corrections are the source of truth for both beat widths and bar positions.
    // Keeping bars from the automatically formatted body would force the old layout
    // (for example 8888) to survive after the user changes it to 8448.
    const sourceTokens = parsedSourceTokens.filter((token) => token.kind !== "hyphen" && token.kind !== "bar");
    const chordCount = chordsOf(sourceTokens).length;
    const whiteNoteCount = sourceTokens.filter((token) => token.kind === "text" && token.value === "[○]").length;
    const slotCount = chordCount + whiteNoteCount;
    let units = beatCodeUnits(effectiveCode);
    const automaticUnits = beatCodeUnits(automaticCode);
    if (!units || !units.length) return { ok: false, message: "行修正値は数字（0～9）、長さ文字（a～i）、記号（^、*、@、x、s、|）で入力してください。nは行修正しない指定です。" };
    if (units.length < slotCount) {
      if (!automaticUnits || automaticUnits.length !== slotCount) return { ok: false, message: beatCountError(slotCount, units.length) };
      const tail = automaticUnits.slice(units.length).map((unit) => ({ ...unit }));
      if (tail.length) tail[0].syncBefore = 0;
      units = [...units, ...tail];
    }
    const singleChordPickupTail = anchor && slotCount === 1 && units.length === 2
      ? { width: units[1].width }
      : null;
    if (singleChordPickupTail) units = units.slice(0, 1);
    units.forEach((unit, index) => {
      if (!unit.protectedMarker) return;
      unit.width = [...(protectedRhythms[index] || []).join("")].filter((character) => "-=>≧".includes(character)).length;
    });

    const syncopated = units.some((unit) => unit.syncBefore || unit.syncAfter);
    const useLocalSyncopation = syncopated && (authoredBarSource || units.some((unit) => unit.halfNote));
    const capacity = settings.measureCapacity * (syncopated ? 2 : 1);
    const parts = [];
    let chordIndex = 0;
    const leadingSync = syncopated ? Number(units[0]?.syncBefore) || 0 : 0;
    let position = leadingSync ? capacity - leadingSync : 0;
    let musicStarted = Boolean(leadingSync);
    let pendingBar = false;
    let suppressPendingBar = false;
    let suppressNextSourceBar = false;
    let trailingBarSuppressed = false;
    function appendDuration(unit, continuationChord = "", followingLyric = null, authoredLyric = "", continuationWhiteNote = false) {
      const unitSyncopated = useLocalSyncopation
        ? Boolean(unit.syncBefore || unit.syncAfter)
        : syncopated;
      let remaining = unitSyncopated ? (unit.width * 2) + (Number(unit.syncBefore) || 0) - (Number(unit.syncAfter) || 0) : unit.width;
      if (remaining < 0) return;
      const lyricDistribution = longBeatLyricDistribution(unit, followingLyric, position, capacity, settings, unitSyncopated, authoredLyric);
      let pendingCrossMeasureLyric = false;
      const fractionalFivePrepose = !lyricDistribution && !unitSyncopated
        && Boolean(settings.shortFractionPrepose)
        && Number(settings.hyphenSpacing) === 4
        && unit.width === 5
        && position + unit.width <= capacity
        && followingLyric?.kind === "text";
      if (lyricDistribution) {
        followingLyric.value = followingLyric.value.slice(lyricDistribution.consumedLength);
        if (followingLyric.value === "　") followingLyric.value = "";
      }
      while (remaining > 0) {
        const available = capacity - position || capacity;
        let segmentWidth = Math.min(remaining, available);
        if (lyricDistribution?.forcedSpacingSplit && remaining === unit.width && position === lyricDistribution.startPosition) segmentWidth = 1;
        const boundaryFraction = position > 0 && position + segmentWidth === capacity;
        // CONVERT-026：歌詞を割り付け済みなら、残った空白をまだ置いていない歌詞とみなさない（割り付けた文字が消えるため）
        const crossesMeasure = !lyricDistribution && unit.width === 5 && remaining === unit.width && position + unit.width > capacity;
        const spacingGrid = settings.hyphenSpacing > 0 ? settings.hyphenSpacing * (unitSyncopated ? 2 : 1) : 0;
        const shortWidth = spacingGrid > 0 ? segmentWidth % spacingGrid : 0;
        const preposeWidths = unitSyncopated ? [1, 2, 3, 4] : [1, 2];
        const preposeSyncShort = unitSyncopated && Boolean(settings.shortFractionPrepose)
          && boundaryFraction && preposeWidths.includes(shortWidth) && position % 2 === 0 && segmentWidth % 2 === 0;
        const rendered = unitSyncopated
          ? visibleSyncopatedMarker(segmentWidth, position, settings, preposeSyncShort)
          : visibleBeatMarker({ ...unit, width: segmentWidth, suffixStar: unit.suffixStar && remaining === segmentWidth }, settings, boundaryFraction, position);
        const firstMarkerEnd = rendered.indexOf("]") + 1;
        const hasMultipleMarkers = firstMarkerEnd > 0 && rendered.indexOf("[", firstMarkerEnd) >= 0;
        const candidateLyricSpan = followingLyric?.kind === "text" ? firstLyricSpan(followingLyric.value) : 0;
        const singleTrailingLyric = candidateLyricSpan > 0 && [...followingLyric.value.trim()].length === 1;
        const spreadFullMeasureLyric = !syncopated && !unit.halfNote && !unit.accents && !unit.suffixStar
          && !unit.noLeadingBar && !unit.noTrailingBar && position === 0 && segmentWidth === capacity
          && remaining === segmentWidth && hasMultipleMarkers && singleTrailingLyric;
        const moveLyricIntoRhythm = Boolean(settings.shortFractionPrepose) && !unit.halfNote
          && !crossesMeasure
          && boundaryFraction && preposeWidths.includes(shortWidth);
        let lyricSpan = moveLyricIntoRhythm || spreadFullMeasureLyric ? candidateLyricSpan : 0;
        if (fractionalFivePrepose && candidateLyricSpan > 0) {
          const lyricUnits = lyricGraphemes(followingLyric.value);
          const fullLyricSpan = lyricUnits.join("").length;
          if (remaining === unit.width && segmentWidth === 4) {
            lyricSpan = lyricUnits.length <= 1 ? fullLyricSpan : lyricUnits.slice(0, -1).join("").length;
          } else if (remaining === unit.width && segmentWidth === 1) {
            lyricSpan = lyricUnits[0]?.length || 0;
          } else {
            lyricSpan = candidateLyricSpan;
          }
        }
        if (crossesMeasure && segmentWidth === 1 && followingLyric?.kind === "text" && followingLyric.value) {
          const lyricSpan = candidateLyricSpan || 1;
          parts.push(rendered);
          parts.push(followingLyric.value.slice(0, lyricSpan));
          followingLyric.value = followingLyric.value.slice(lyricSpan);
          pendingCrossMeasureLyric = Boolean(followingLyric.value);
        } else if (crossesMeasure && followingLyric?.kind === "text" && followingLyric.value) {
          parts.push(rendered);
          parts.push(followingLyric.value);
          followingLyric.value = "";
        } else if (pendingCrossMeasureLyric && followingLyric?.kind === "text" && followingLyric.value && position === 0 && remaining === segmentWidth) {
          parts.push(rendered);
          parts.push(followingLyric.value);
          followingLyric.value = "";
          pendingCrossMeasureLyric = false;
        } else if (lyricDistribution) {
          parts.push(insertDistributedLyric(rendered, lyricDistribution));
        } else if (lyricSpan) {
          parts.push(rendered.slice(0, firstMarkerEnd));
          parts.push(followingLyric.value.slice(0, lyricSpan));
          parts.push(rendered.slice(firstMarkerEnd));
          followingLyric.value = followingLyric.value.slice(lyricSpan);
        } else {
          parts.push(rendered);
        }
        position += segmentWidth;
        remaining -= segmentWidth;
        if (position === capacity) {
          if (remaining > 0) {
            parts.push("[|]");
            if (settings.showContinuationChord && !syncopated && continuationChord) parts.push(`[${continuationChord}]`);
            if (continuationWhiteNote) parts.push("[○]");
            position = 0;
          } else {
            pendingBar = true;
            suppressPendingBar = unit.noTrailingBar;
          }
        }
      }
      if (lyricDistribution) {
        // シンコペーションなどで置き場所が予定より少ないときは、余った歌詞をそのコードの最後に置く
        const unplaced = lyricDistribution.insertions.slice(lyricDistribution.markerIndex).join("");
        if (unplaced) parts.push(unplaced);
      }
    }
    let sourceChordOrdinal = 0;
    for (let tokenIndex = 0; tokenIndex < sourceTokens.length; tokenIndex += 1) {
      const token = sourceTokens[tokenIndex];
      if (token.kind === "bar") {
        const hasFollowingChord = sourceTokens.slice(tokenIndex + 1).some((remaining) => remaining.kind === "chord");
        const suppressBeforeNextChord = hasFollowingChord && units[chordIndex]?.noLeadingBar;
        const suppressThisBar = suppressBeforeNextChord || suppressNextSourceBar || suppressPendingBar;
        if (!suppressThisBar && parts[parts.length - 1] !== "[|]") parts.push("[|]");
        else if (!hasFollowingChord) trailingBarSuppressed = true;
        musicStarted = true;
        pendingBar = false;
        suppressPendingBar = false;
        suppressNextSourceBar = false;
        position = 0;
        continue;
      }
      if (token.kind !== "chord") {
        parts.push(token.value);
        if (token.kind === "text" && token.value === "[○]") {
          const unit = units[chordIndex++];
          if (!unit) return { ok: false, message: beatCountError(slotCount, units.length) };
          appendDuration(unit);
        }
        continue;
      }
      const unit = units[chordIndex++];
      if (!unit) return { ok: false, message: beatCountError(slotCount, units.length) };
      const previousUnit = units[chordIndex - 2];
      if (useLocalSyncopation && !authoredBarSource && previousUnit?.syncBefore && !unit.syncBefore && !unit.syncAfter && position >= settings.measureCapacity) {
        parts.push("[|]");
        position = 0;
        pendingBar = false;
        musicStarted = true;
      }
      const forceAnchorBar = forcedBarBeforeSlot === chordIndex - 1;
      if (forceAnchorBar) {
        if (parts.length && parts[parts.length - 1] !== "[|]") parts.push("[|]");
        position = 0;
        musicStarted = true;
        pendingBar = false;
        suppressPendingBar = false;
        suppressNextSourceBar = false;
      }
      if (!musicStarted || pendingBar) {
        const suppressAnchoredInitialBar = Boolean(anchor) && !musicStarted;
        if (!suppressAnchoredInitialBar && !unit.noLeadingBar && !suppressPendingBar) parts.push("[|]");
        musicStarted = true;
        pendingBar = false;
        suppressPendingBar = false;
        position = 0;
      } else suppressNextSourceBar = false;
      parts.push(`[${token.value}]`);
      suppressNextSourceBar = unit.noTrailingBar;
      const followedByWhiteNote = sourceTokens[tokenIndex + 1]?.kind === "text" && sourceTokens[tokenIndex + 1].value === "[○]";
      if (unit.protectedMarker) {
        const rhythm = protectedRhythms[sourceChordOrdinal] || [];
        rhythm.forEach((value) => parts.push(`[${value}]`));
        position += unit.width;
        if (position >= capacity) {
          pendingBar = true;
          position %= capacity;
        }
      } else if (unit.whiteNoteMarker) {
        if (!followedByWhiteNote) {
          parts.push("[○]");
          const remainingSourceSlots = sourceTokens.slice(tokenIndex + 1)
            .filter((remaining) => remaining.kind === "chord" || (remaining.kind === "text" && remaining.value === "[○]")).length;
          if (units.length - chordIndex > remainingSourceSlots) {
            const durationUnit = units[chordIndex++];
            appendDuration(durationUnit, token.value, sourceTokens[tokenIndex + 1], authoredFollowingLyrics[sourceChordOrdinal], true);
            suppressNextSourceBar = Boolean(unit.noTrailingBar || durationUnit.noTrailingBar);
          }
          else {
            // Replacing a visible beat such as 4 with @ creates a white note
            // with the configured default beat length. @4 remains available
            // when a different white-note duration is wanted explicitly.
            const durationUnit = { ...unit, width: Math.max(1, Number(settings.hyphenUnit) || 1), whiteNoteMarker: false };
            appendDuration(durationUnit, token.value, sourceTokens[tokenIndex + 1], authoredFollowingLyrics[sourceChordOrdinal], true);
            suppressNextSourceBar = Boolean(unit.noTrailingBar || durationUnit.noTrailingBar);
          }
        }
      } else if (!followedByWhiteNote) {
        // Only lyrics authored between this chord and the next chord (or line end)
        // are eligible. This prevents formatLyric's visual trailing pad from being
        // mistaken for user-authored text.
        appendDuration(unit, token.value, sourceTokens[tokenIndex + 1], authoredFollowingLyrics[sourceChordOrdinal]);
      }
      sourceChordOrdinal += 1;
    }
    if (chordIndex !== units.length) return { ok: false, message: beatCountError(slotCount, units.length) };
    // When a 444 correction is applied to an authored line ending in an empty
    // bar, keep that incomplete final measure open instead of preserving the
    // empty terminal separator. Other correction forms retain their existing
    // terminal-bar behavior.
    const sourceEndsWithBar = parsedSourceTokens.at(-1)?.kind === "bar";
    const suppressIncompleteCorrectionBar = effectiveCode === "444" && sourceEndsWithBar && position > 0;
    if (musicStarted && !suppressIncompleteCorrectionBar && !trailingBarSuppressed && !suppressNextSourceBar && !suppressPendingBar && parts[parts.length - 1] !== "[|]") parts.push("[|]");
    let renderedBody = applyAdoptedFractionalLyricLayout(parts.join(""), effectiveCode, settings);
    renderedBody = distributePickupMarkerLyrics(renderedBody, settings);
    if (singleChordPickupTail) renderedBody = applySingleChordPickupTail(renderedBody, singleChordPickupTail.width);
    return { ok: true, body: renderedBody };
  }
  function compactBeatCode(counts, unit, capacity) {
    if (!counts.length) return "";
    const total = counts.reduce((sum, value) => sum + value, 0);
    const unitCode = encodeBeatValue(unit);
    const capacityCode = encodeBeatValue(capacity);
    if (total === 1) return capacityCode || "n";
    if (counts[counts.length - 1] === 1) return unitCode && capacityCode ? compactUniform(unitCode.repeat(total - 1) + capacityCode) : "n";
    return unitCode || "n";
  }

  function formatChordOnly(tokens, settings) {
    const unit = settings.hyphenUnit;
    const capacity = settings.measureCapacity;
    const chords = chordsOf(tokens);
    const parts = [];
    if (unit > capacity) {
      parts.push("[|]");
      chords.forEach((chord) => {
        parts.push(`[${chord}]`);
        for (let remaining = unit; remaining > 0; remaining -= capacity) {
          parts.push(beatMarker(Math.min(capacity, remaining)), "[|]");
        }
      });
      if (!chords.length) parts.push("[|]");
      return { body: parts.join(""), beatCode: encodeBeatValue(unit) || "n", target: true };
    }
    let position = 0;
    if (chords.length) parts.push("[|]");
    chords.forEach((chord) => {
      if (position && position + unit > capacity) {
        parts.push("[|]");
        position = 0;
      }
      parts.push(`[${chord}]${beatMarkers(unit, unit)}`);
      position += unit;
      if (position >= capacity) {
        parts.push("[|]");
        position = 0;
      }
    });
    if (position) parts.push("[|]");
    if (!chords.length) {
      parts.push("[|]");
    }
    const unitCode = encodeBeatValue(unit);
    const beatCode = unitCode ? compactUniform(unitCode.repeat(chords.length)) : "n";
    return { body: parts.join(""), beatCode, target: true };
  }

  function formatTimeline(tokens, settings, lyric) {
    const unit = settings.hyphenUnit;
    const capacity = settings.measureCapacity;
    const output = [{ kind: "bar", value: "|" }];
    let position = 0;
    let chordCount = 0;
    for (const token of tokens) {
      if (token.kind === "bar" || (!lyric && token.kind === "text")) continue;
      output.push(token);
      if (token.kind !== "chord") continue;
      chordCount += 1;
      let remaining = unit;
      while (remaining) {
        const width = Math.min(remaining, capacity - position);
        output.push({ kind: "hyphen", value: "-".repeat(width) });
        position += width; remaining -= width;
        if (position === capacity) { output.push({ kind: "bar", value: "|" }); position = 0; }
      }
    }
    const tail = position ? [{ kind: "hyphen", value: "-".repeat(capacity - position) }, { kind: "bar", value: "|" }] : [];
    if (tail.length) output.push(...tail);
    else if (output[output.length - 1].kind !== "bar") output.push({ kind: "bar", value: "|" });
    const body = serializeTokens(output, settings);
    if (!lyric) return { body, beatCode: (chordCount === 1 ? encodeBeatValue(capacity) : encodeBeatValue(unit)) || "n", target: true };
    // 1コードだけの行は、拍が占める小節の終わりまでを修正値にする。不足分も修正値に入るので、後から足さない
    const singleCode = chordCount === 1 ? encodeBeatValue(Math.ceil(unit / capacity) * capacity) : null;
    if (chordCount === 1) return { body, beatCode: singleCode || encodeBeatValue(capacity) || "n", target: true, timelineTail: singleCode ? "" : null };
    return { body, beatCode: encodeBeatValue(unit) || "n", target: true, timelineTail: serializeTokens(tail, settings) };
  }

  // CONVERT-025：拍が小節線をまたぐ行の歌詞を、行修正と同じ処理で小節の中へ置く。白玉は、そのコードの最初の拍の後ろへ戻す
  // CONVERT-027：歌詞の途中の白玉は、直前の歌詞の文字の後ろへ戻す
  function placeTimelineLyrics(formattedBody, code, settings, authoredLine, { tail, suffix }) {
    // 行末の「(fade out)」などの注記は歌詞ではないので、小節線の後ろに残す
    const withoutSuffix = (text) => (suffix && text.includes(suffix) ? text.slice(0, text.lastIndexOf(suffix)) : text);
    const body = withoutSuffix(formattedBody);
    const authoredBody = withoutSuffix(authoredLine);
    const whiteNoteChords = new Set();
    // 歌詞の途中の白玉は、その前にある歌詞の文字数（空白を除く）で位置を覚える
    const whiteNoteAfterLyric = [];
    const lyricLength = (text) => Array.from(text.replace(/\s/gu, "")).length;
    let lyricCount = 0;
    let leadingWhiteNotes = "";
    let chordIndex = -1;
    let afterChord = false;
    for (const token of parseTokens(body)) {
      if (token.kind === "chord") { chordIndex += 1; afterChord = true; }
      else if (token.kind === "text") {
        if (token.value === "[○]") {
          if (afterChord) whiteNoteChords.add(chordIndex);
          else if (lyricCount) whiteNoteAfterLyric.push(lyricCount);
          else if (chordIndex < 0) leadingWhiteNotes += "[○]"; // 最初のコードより前の白玉は、行の頭へ戻す
          else return formattedBody; // 前に歌詞がなく、コードの直後でもない白玉は、書かれた位置を動かさない
        }
        else lyricCount += lyricLength(token.value);
        afterChord = false;
      }
    }
    // 括弧の外の文字だけを数えるので、括弧つきの歌詞がある行は元の並びのままにする
    const BRACKET_OR_TEXT_RE = /\[[^\[\]\r\n]*\]|[^\[]+|\[/g;
    const plainLyricLength = (text) => (text.match(BRACKET_OR_TEXT_RE) || []).filter((part) => !part.startsWith("[")).reduce((sum, part) => sum + lyricLength(part), 0);
    if (whiteNoteAfterLyric.length && plainLyricLength(body) !== lyricCount) return formattedBody;
    // 白玉を戻す位置はコードの順番で数えるので、その行では前コードを足さない（足さないのは従来と同じ）
    const renderSettings = whiteNoteChords.size ? { ...settings, showContinuationChord: 0 } : settings;
    const rendered = renderWithBeatCode(body.replaceAll("[○]", ""), code, renderSettings, authoredBody.replaceAll("[○]", ""), code);
    const lyricText = (text) => parseTokens(text).filter((token) => token.kind === "text").map((token) => token.value).join("").replaceAll("[○]", "").replace(/\s/gu, "");
    // 置き直しで歌詞が1文字でも変わるなら、元の並びのままにする
    if (!rendered.ok || lyricText(rendered.body) !== lyricText(body)) return formattedBody;
    chordIndex = -1;
    let placed = rendered.body.replace(/\[([^\[\]\r\n]+)\](?:\[-+\])?/g, (marker, content) => {
      if (!isChordSymbol(content)) return marker;
      chordIndex += 1;
      return whiteNoteChords.has(chordIndex) ? `${marker}[○]` : marker;
    });
    if (whiteNoteAfterLyric.length) {
      let counted = 0;
      let next = 0;
      placed = (placed.match(BRACKET_OR_TEXT_RE) || []).map((part) => {
        if (part.startsWith("[")) return part;
        let text = "";
        for (const character of part) {
          text += character;
          if (/\s/u.test(character)) continue;
          counted += 1;
          while (whiteNoteAfterLyric[next] === counted) { text += "[○]"; next += 1; }
        }
        return text;
      }).join("");
      if (next !== whiteNoteAfterLyric.length) return formattedBody;
    }
    if (leadingWhiteNotes) placed = placed.startsWith("[|]") ? `[|]${leadingWhiteNotes}${placed.slice(3)}` : `${leadingWhiteNotes}${placed}`;
    // 自動変換の行は、最後の小節を埋めて小節線で閉じる（カッコ付きの最後のコードの後ろの線は、呼び出し側が外す）
    return placed.replace(/\[\|\]$/, "") + (tail || "[|]") + suffix;
  }

  function closeLyricMeasure(measure, used, settings, forceVisible) {
    const unit = Math.min(settings.hyphenUnit, settings.measureCapacity);
    const chordCount = chordsOf(measure).length;
    const result = [];
    const trailingHyphens = [];
    const lyricLength = [...measure.filter((token) => token.kind === "text").map((token) => token.value).join("").replace(/[ \t　]/g, "")].length;
    const prioritizeShortLyric = chordCount === 1 && lyricLength === 1;
    measure.forEach((token, index) => {
      result.push(token);
      if (token.kind !== "chord") return;
      const whiteNote = measure[index + 1]?.kind === "text" && measure[index + 1].value === "[○]";
      if (!whiteNote) result.push({ kind: "hyphen", value: "-".repeat(unit) });
      if (chordCount === 1 && !whiteNote) {
        for (let width = Math.max(settings.measureCapacity - used, 0); width > 0; width -= unit) trailingHyphens.push({ kind: "hyphen", value: "-".repeat(Math.min(unit, width)) });
      }
    });
    if (forceVisible && chordCount > 1) for (let width = Math.max(settings.measureCapacity - used, 0); width > 0; width -= unit) result.push({ kind: "hyphen", value: "-".repeat(Math.min(unit, width)) });
    if (prioritizeShortLyric) result.push(...trailingHyphens);
    else if (trailingHyphens.length) {
      const lastLyric = result.findIndex((token) => token.kind === "text");
      result.splice(lastLyric >= 0 ? lastLyric : result.length, 0, ...trailingHyphens);
    }
    result.push({ kind: "bar", value: "|" });
    return result;
  }

  function formatLyric(tokens, settings) {
    const unit = settings.hyphenUnit;
    if (settings.measureCapacity % unit) return formatTimeline(tokens, settings, true);
    const output = [];
    let measure = [];
    let used = 0;
    let open = false;
    const counts = [];
    let currentChords = 0;
    for (let tokenIndex = 0; tokenIndex < tokens.length; tokenIndex += 1) {
      const token = tokens[tokenIndex];
      if (token.kind === "bar") {
        const previousChord = [...measure].reverse().find((part) => part.kind === "chord")?.value || "";
        if (open) { output.push(...closeLyricMeasure(measure, used, settings, false)); counts.push(currentChords); measure = []; used = 0; currentChords = 0; open = false; }
        else output.push({ kind: "bar", value: "|" });
        let hasNextMeasureText = false;
        for (let nextIndex = tokenIndex + 1; nextIndex < tokens.length && tokens[nextIndex].kind !== "bar"; nextIndex += 1) {
          if (tokens[nextIndex].kind === "chord") break;
          if (tokens[nextIndex].kind === "text") hasNextMeasureText = true;
        }
        if (settings.showContinuationChord && previousChord && hasNextMeasureText) {
          measure = [{ kind: "chord", value: previousChord }];
          used = unit;
          currentChords = 1;
          open = true;
        }
        continue;
      }
      if (token.kind !== "chord") { (open ? measure : output).push(token); continue; }
      if (open && used >= settings.measureCapacity) { output.push(...closeLyricMeasure(measure, used, settings, false)); counts.push(currentChords); measure = []; used = 0; currentChords = 0; open = false; }
      if (!open) {
        const lastBarIndex = output.findLastIndex((part) => part.kind === "bar");
        const lastChordIndex = output.findLastIndex((part) => part.kind === "chord");
        if (lastBarIndex < 0 || lastBarIndex < lastChordIndex) output.push({ kind: "bar", value: "|" });
        open = true;
      }
      measure.push(token); used += unit; currentChords += 1;
    }
    if (open) {
      const trailing = measure.filter((token) => token.kind === "text").map((token) => token.value).join("").trimEnd();
      output.push(...closeLyricMeasure(measure, used, settings, currentChords > 1 && used < settings.measureCapacity && !/[。！？!?\.」』）)\"]$/.test(trailing)));
      counts.push(currentChords);
    }
    let body = serializeTokens(output, settings);
    if (!body.includes("[----]") && measure.some((token) => token.kind === "text" && token.value.trim())) body = body.replace(/([^\]\s　])(\[\|\])$/, "$1　$2");
    return { body, beatCode: compactBeatCode(counts, unit, settings.measureCapacity), target: true };
  }

  function rhythmWidth(token) {
    return token.kind === "hyphen" ? [...token.value].filter((character) => "-=>≧".includes(character)).length : 0;
  }

  function explicitRhythmAfterChord(tokens, chordIndex) {
    let width = 0;
    for (let index = chordIndex + 1; index < tokens.length; index += 1) {
      if (tokens[index].kind === "chord" || tokens[index].kind === "bar") break;
      width += rhythmWidth(tokens[index]);
    }
    return width;
  }

  function explicitRhythmUntilNextChord(tokens, chordIndex) {
    let width = 0;
    for (let index = chordIndex + 1; index < tokens.length; index += 1) {
      if (tokens[index].kind === "chord") break;
      width += rhythmWidth(tokens[index]);
    }
    return width;
  }

  function authoredSyncBoundary(tokens, previousChordIndex, chordIndex) {
    if (previousChordIndex < 0 || chordIndex <= previousChordIndex) return false;
    const between = tokens.slice(previousChordIndex + 1, chordIndex);
    if (between.some((token) => token.kind === "bar")) return false;
    const leftRhythm = between.filter((token) => token.kind === "hyphen").map((token) => token.value.replace(/ /g, "")).join("");
    const rightParts = [];
    for (let index = chordIndex + 1; index < tokens.length; index += 1) {
      if (tokens[index].kind === "chord" || tokens[index].kind === "bar") break;
      if (tokens[index].kind === "hyphen") rightParts.push(tokens[index].value.replace(/ /g, ""));
    }
    const rightRhythm = rightParts.join("");
    if (/[>≧]/.test(leftRhythm + rightRhythm) || !leftRhythm.endsWith("=") || !rightRhythm.startsWith("=")) return false;
    const fineWidth = (rhythm) => [...rhythm].reduce((sum, character) => sum + (character === "-" ? 2 : character === "=" ? 1 : 0), 0);
    return fineWidth(leftRhythm) % 2 === 1 && fineWidth(rightRhythm) % 2 === 1;
  }

  function moveDelayedRhythmAfterChord(tokens, measureCapacity = DEFAULT_SETTINGS.measureCapacity) {
    const normalizedTokens = attachLeadingTrailingSymbolsAcrossBar(tokens);
    const output = [];
    let index = 0;
    while (index < normalizedTokens.length) {
      const token = normalizedTokens[index];
      if (token.kind !== "chord") {
        output.push(token);
        index += 1;
        continue;
      }
      let segmentEnd = index + 1;
      while (segmentEnd < normalizedTokens.length && !["chord", "bar"].includes(normalizedTokens[segmentEnd].kind)) segmentEnd += 1;
      const segment = normalizedTokens.slice(index + 1, segmentEnd).map((part) => part.kind === "text" ? { ...part } : part);
      for (let partIndex = 1; partIndex + 1 < segment.length; partIndex += 1) {
        const previous = segment[partIndex - 1];
        const rhythm = segment[partIndex];
        const following = segment[partIndex + 1];
        if (previous.kind !== "text" || rhythm.kind !== "hyphen" || following.kind !== "text") continue;
        const closingMarks = following.value.match(/^[)）\]］}｝〉》」』】〕〗〙〛]+/u)?.[0] || "";
        if (!closingMarks) continue;
        previous.value += closingMarks;
        following.value = following.value.slice(closingMarks.length);
        if (!following.value) {
          segment.splice(partIndex + 1, 1);
          partIndex -= 1;
        }
      }
      const delayedRhythmWidth = segment.reduce((sum, part) => sum + rhythmWidth(part), 0);
      output.push(token);
      if (segment[0]?.kind !== "hyphen" && delayedRhythmWidth > 0 && delayedRhythmWidth < measureCapacity) {
        output.push(...segment.filter((part) => part.kind === "hyphen"));
        output.push(...segment.filter((part) => part.kind !== "hyphen"));
      } else output.push(...segment);
      index = segmentEnd;
    }
    return output;
  }

  function formatManualRhythm(tokens, settings) {
    const unit = Math.min(settings.hyphenUnit, settings.measureCapacity);
    const capacity = settings.measureCapacity;
    const output = [];
    const durations = [];
    const durationByTokenIndex = new Map();
    const inferredRhythmByTokenIndex = new Map();
    const chordInfos = tokens.map((token, index) => token.kind === "chord"
      ? { index, explicitWidth: explicitRhythmUntilNextChord(tokens, index) }
      : null).filter(Boolean);
    chordInfos.forEach((info) => durationByTokenIndex.set(info.index, info.explicitWidth || unit));
    const mixedMeasures = hasMixedLyricAndCodeOnlyMeasures(tokens);
    if (mixedMeasures) {
      const { spans } = splitMeasureSpans(tokens);
      spans.forEach((span) => {
        const chordIndices = span.indices.filter((index) => tokens[index].kind === "chord");
        if (!chordIndices.length || span.tokens.some((token) => token.kind === "hyphen")) return;
        const baseWidth = Math.floor(capacity / chordIndices.length);
        if (baseWidth < 1) return;
        chordIndices.forEach((tokenIndex, chordIndex) => {
          const width = chordIndex === chordIndices.length - 1
            ? capacity - baseWidth * (chordIndices.length - 1)
            : baseWidth;
          durationByTokenIndex.set(tokenIndex, width);
          inferredRhythmByTokenIndex.set(tokenIndex, "-".repeat(width));
        });
      });
    }
    const initialTotal = chordInfos.reduce((sum, info) => sum + durationByTokenIndex.get(info.index), 0);
    const fourMeasureCapacity = capacity * 4;
    for (let infoIndex = chordInfos.length - 1; infoIndex >= 0; infoIndex -= 1) {
      const candidate = chordInfos[infoIndex];
      if (candidate.explicitWidth) continue;
      let followingTotal = 0;
      let followingExplicitCount = 0;
      for (let nextIndex = infoIndex + 1; nextIndex < chordInfos.length; nextIndex += 1) {
        const next = chordInfos[nextIndex];
        if (tokens.slice(candidate.index + 1, next.index).some((part) => part.kind === "bar")) break;
        followingTotal += durationByTokenIndex.get(next.index);
        if (next.explicitWidth) followingExplicitCount += 1;
      }
      const inferredWidth = capacity - followingTotal;
      const adjustedTotal = initialTotal - unit + inferredWidth;
      if (followingExplicitCount > 0 && inferredWidth > 0 && inferredWidth < unit
          && adjustedTotal >= fourMeasureCapacity && adjustedTotal % fourMeasureCapacity === 0) {
        durationByTokenIndex.set(candidate.index, inferredWidth);
        inferredRhythmByTokenIndex.set(candidate.index, "-".repeat(inferredWidth));
        break;
      }
    }
    const firstChordTokenIndex = tokens.findIndex((token) => token.kind === "chord");
    const firstAuthoredBarIndex = tokens.findIndex((token, index) => index > firstChordTokenIndex && token.kind === "bar");
    const leadingRhythm = firstChordTokenIndex >= 0 && firstAuthoredBarIndex > firstChordTokenIndex
      ? tokens.slice(firstChordTokenIndex + 1, firstAuthoredBarIndex).filter((token) => token.kind === "hyphen").map((token) => token.value.replace(/ /g, "")).join("")
      : "";
    const leadingPickupWidth = leadingRhythm === "=" || leadingRhythm === "-" ? 1 : 0;
    let position = leadingPickupWidth ? capacity - leadingPickupWidth : 0;
    let measureOpen = Boolean(leadingPickupWidth);
    let previousChordTokenIndex = -1;
    tokens.forEach((token, index) => {
      if (token.kind === "bar") {
        output.push(token);
        position = 0;
        measureOpen = false;
        return;
      }
      if (token.kind !== "chord") {
        output.push(token);
        return;
      }
      const duration = durationByTokenIndex.get(index) || unit;
      const layoutDuration = explicitRhythmAfterChord(tokens, index) || duration;
      const continuesAuthoredSync = authoredSyncBoundary(tokens, previousChordTokenIndex, index);
      if (!measureOpen || (!continuesAuthoredSync && (position >= capacity || (position > 0 && position + layoutDuration > capacity)))) {
        const lastBarIndex = output.findLastIndex((part) => part.kind === "bar");
        const lastChordIndex = output.findLastIndex((part) => part.kind === "chord");
        if (lastBarIndex < 0 || lastBarIndex < lastChordIndex) output.push({ kind: "bar", value: "|" });
        position = 0;
        measureOpen = true;
      }
      output.push(token);
      if (inferredRhythmByTokenIndex.has(index)) output.push({ kind: "hyphen", value: inferredRhythmByTokenIndex.get(index) });
      durations.push(duration);
      position += layoutDuration;
      previousChordTokenIndex = index;
    });
    if (output[output.length - 1]?.kind !== "bar") output.push({ kind: "bar", value: "|" });
    const encodedDurations = durations.map((duration) => encodeBeatValue(Math.min(duration, 32)));
    let beatCode = encodedDurations.every(Boolean) ? compactUniform(encodedDurations.join("")) : "n";
    const normalizedTokens = mixedMeasures ? tokens : normalizeSingleLyricRhythmSpacing(output);
    const body = mixedMeasures
      ? serializeMixedMeasureTokens(output, settings)
      : serializeManualRhythmTokens(normalizedTokens, settings);
    const inferredSyncCode = inferBeatCodeFromRenderedLine(body, beatCode, settings);
    if (inferredSyncCode?.includes("s")) beatCode = inferredSyncCode;
    return { body, beatCode, target: true, partial: true, mixedMeasures };
  }

  function isNoChordSymbol(value) {
    return /^N\.?C\.?$/i.test(String(value || "").replace(/[()]/g, ""));
  }

  function addContinuationChordsToManualRhythm(line, settings) {
    if (!settings.showContinuationChord) return String(line || "");
    const tokens = parseTokens(String(line || ""));
    const output = [];
    let measure = [];
    let continuationChord = "";
    let previousMeasureWidth = 0;
    function flushMeasure(bar = null, hasFollowingMeasure = false) {
      const authoredChords = measure.filter((token) => token.kind === "chord");
      const hasRhythm = measure.some((token) => token.kind === "hyphen" && rhythmWidth(token) > 0);
      const hasSyncopation = measure.some((token) => token.kind === "hyphen" && /[=≧]/u.test(token.value));
      const measureWidth = measure.reduce((sum, token) => sum + (token.kind === "hyphen" ? rhythmWidth(token) : 0), 0);
      const hasAuthoredText = measure.some((token) => token.kind === "text" && token.value.length > 0);
      const isPickupMeasure = hasFollowingMeasure
        && previousMeasureWidth >= settings.measureCapacity
        && measureWidth > 0
        && measureWidth < settings.measureCapacity;
      if (!authoredChords.length && hasRhythm && !hasSyncopation && continuationChord) {
        const rhythmIndex = measure.findIndex((token) => token.kind === "hyphen");
        measure.splice(rhythmIndex < 0 ? 0 : rhythmIndex, 0, { kind: "chord", value: continuationChord });
      } else if (!authoredChords.length && !hasRhythm && !hasSyncopation && hasAuthoredText
        && settings.showContinuationChord && continuationChord && !isPickupMeasure) {
        const markerTokens = parseTokens(visibleBeatMarker({
          width: settings.measureCapacity,
          halfNote: false,
          accents: 0,
          suffixStar: false
        }, settings, false));
        measure.unshift(...markerTokens);
        measure.unshift({ kind: "chord", value: continuationChord });
      }
      output.push(...measure);
      if (hasSyncopation) {
        continuationChord = "";
      } else if (authoredChords.length && !isPickupMeasure) {
        const lastChord = authoredChords[authoredChords.length - 1].value;
        continuationChord = isNoChordSymbol(lastChord) ? "" : lastChord;
      }
      previousMeasureWidth = measureWidth;
      if (bar) output.push(bar);
      measure = [];
    }
    tokens.forEach((token, tokenIndex) => {
      if (token.kind === "bar") {
        const hasFollowingMeasure = tokens.slice(tokenIndex + 1).some((following) =>
          following.kind === "chord" || following.kind === "hyphen" || (following.kind === "text" && following.value === "[○]")
        );
        flushMeasure(token, hasFollowingMeasure);
      }
      else measure.push(token);
    });
    flushMeasure();
    return serializeTokens(output, settings);
  }

  function formatLine(line, settings) {
    // CONVERT-016: line-end whitespace is re-added once below; do not also keep it inside the last lyric token.
    const tokens = parseTokens(String(line).replace(/[ \t　]+$/u, ""));
    if (!hasChords(tokens)) return { body: line, beatCode: "", target: false };
    const annotation = splitTrailingCodeAnnotation(tokens);
    const musicTokens = annotation?.musicTokens || tokens;
    const manualRhythm = hasHyphens(musicTokens);
    const inlineArrangementNotation = hasInlineArrangementNotation(musicTokens);
    const normalizedMusicTokens = attachLeadingTrailingSymbolsAcrossBar(
      normalizeStandaloneWaveMarkers(normalizeArrangementAnnotationTokens(musicTokens))
    );
    const authoredParenthesizedNote = musicTokens.some((token) => token.kind === "text" && /[（(](?!\s*\d+\s*[\/／])[^（）()\r\n]*[）)]/u.test(token.value));
    const authoredRhythmicAnnotation = musicTokens.some((token) => token.kind === "text" && /[（(]\s*rit\b[^（）()\r\n]*[）)]/iu.test(token.value));
    const compactRhythmicAnnotationSource = authoredRhythmicAnnotation && manualRhythm && musicTokens.some((token) => token.kind === "bar");
    const mixedAuthoredSource = manualRhythm
      && hasMixedLyricAndCodeOnlyMeasures(musicTokens)
      && (musicTokens[0]?.kind === "bar" || Number(settings.measureCapacity) === 6);
    const authoredParenthesizedSource = authoredParenthesizedNote && musicTokens.some((token) => token.kind === "bar");
    const otherCompactSource = manualRhythm && (
      annotation?.preserveCompact
      || inlineArrangementNotation
      || /^[ \t　]|[ \t　]$/u.test(line)
      || /^[ \t　]*(?:\((?!\s*\d+\s*\/)[^()\r\n]*\)|（(?!\s*\d+\s*[\/／])[^（）\r\n]*）)[ \t　]*(?:\[\|\]|\|)/u.test(line)
    );
    const preserveCompactSource = compactRhythmicAnnotationSource
      || (!hasMeaningfulLyricText(musicTokens) && (authoredParenthesizedSource || otherCompactSource));
    const escapedArrangementAnnotation = musicTokens.some((token) => token.kind === "text" && isEscapedArrangementAnnotation(token.value));
    const result = manualRhythm
      ? formatManualRhythm(moveDelayedRhythmAfterChord(normalizedMusicTokens, settings.measureCapacity), settings)
      : isCodeOnly(normalizedMusicTokens) ? formatChordOnly(normalizedMusicTokens, settings) : formatLyric(normalizedMusicTokens, settings);
    const rawBody = mixedAuthoredSource
      ? serializeMixedAuthoredSource(musicTokens, settings)
      : preserveCompactSource
      ? compactRhythmicAnnotationSource || escapedArrangementAnnotation
        ? serializeCodeOnlyTokens(normalizedMusicTokens, settings.hyphenSpacing)
        : line
      : suppressTrailingBarAfterParenthesizedFinalChord(result.body) + (annotation?.suffix || "");
    const leadingWhitespace = line.match(/^[ \t　]*/u)?.[0] || "";
    const trailingWhitespace = line.match(/[ \t　]*$/u)?.[0] || "";
    const simpleManualRhythm = manualRhythm
      && !/[=>≧^*]/u.test(rawBody)
      && !musicTokens.some((token) => token.kind === "hyphen" && /[^-]/u.test(token.value));
    const normalizedBody = simpleManualRhythm ? moveCodeOnlyTrailingWhitespace(rawBody, settings) : rawBody;
    const body = `${normalizedBody.startsWith(leadingWhitespace) ? "" : leadingWhitespace}${normalizedBody}${normalizedBody.endsWith(trailingWhitespace) ? "" : trailingWhitespace}`;
    return { ...result, body, timelineSuffix: annotation?.suffix || "", preserveCompactSource, mixedMeasures: mixedAuthoredSource ? false : result.mixedMeasures };
  }
  function suppressTrailingBarAfterParenthesizedFinalChord(line) {
    const tokens = parseTokens(String(line || ""));
    const chords = tokens.filter((token) => token.kind === "chord");
    const finalChord = chords[chords.length - 1]?.value || "";
    if (!(finalChord.startsWith("(") && finalChord.endsWith(")"))) return line;
    return String(line).replace(/[ \t　]*(?:\[\|\]|\|)[ \t　]*$/, "");
  }
  function labelName(block, line) { return String.fromCharCode(97 + block % 26) + String.fromCharCode(97 + line % 26); }
  function alignLabels(lines) {
    const parsed = lines.map((line) => line.match(LABEL_DEF_RE));
    const width = Math.max(0, ...parsed.filter(Boolean).map((match) => `${match[1]}:${match[2]}`.length));
    return lines.map((line, index) => parsed[index] ? `${parsed[index][1]}:${parsed[index][2]}${" ".repeat(width - `${parsed[index][1]}:${parsed[index][2]}`.length + 1)}${parsed[index][3]}` : line);
  }

  function summarizeLineNumbers(values) {
    const numbers = [...new Set((values || []).map(Number).filter((value) => Number.isInteger(value) && value > 0))].sort((left, right) => left - right);
    return numbers.join(",");
  }

  function authoredRhythmFineWidth(token) {
    if (token.kind !== "hyphen") return 0;
    return [...token.value].reduce((sum, character) => {
      if (character === "-" || character === ">") return sum + 2;
      if (character === "=" || character === "≧") return sum + 1;
      return sum;
    }, 0);
  }

  function extractAuthoredLyrics(inputText) {
    return String(inputText || "").split(/\r\n|\r|\n/).filter((line) => !DIRECTIVE_RE.test(line)).map((line) => {
      const label = line.match(LABEL_DEF_RE);
      const tokens = parseTokens(label ? label[3] : line);
      return tokens.filter((token) => token.kind === "text").map((token) => token.value).join("")
        .replace(/[（(]\s*\d+\s*\/\s*\d+(?:\s*\([^)]*\))?(?:\s*拍子)?\s*[）)]/gu, "")
        .replace(/\d+\s*\/\s*\d+\s*拍子/gu, "")
        .normalize("NFC")
        .toLowerCase()
        .match(/[\p{L}\p{M}\p{N}\p{Extended_Pictographic}]/gu)?.join("") || "";
    }).join("");
  }

  function authoredLyricChangePercent(previousLyrics, currentLyrics) {
    const shingles = (value) => {
      const characters = [...String(value || "")];
      if (!characters.length) return new Map();
      const counts = new Map();
      if (characters.length < 16) {
        characters.forEach((character) => counts.set(character, (counts.get(character) || 0) + 1));
        return counts;
      }
      const width = 4;
      for (let index = 0; index <= characters.length - width; index += 1) {
        const key = characters.slice(index, index + width).join("");
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      return counts;
    };
    const previous = String(previousLyrics || "");
    const current = String(currentLyrics || "");
    if (!previous || !current) return null;
    if (previous === current) return 0;
    const previousShingles = shingles(previous);
    const currentShingles = shingles(current);
    const previousCount = [...previousShingles.values()].reduce((sum, count) => sum + count, 0);
    const currentCount = [...currentShingles.values()].reduce((sum, count) => sum + count, 0);
    const commonCount = [...previousShingles].reduce((sum, [key, count]) => sum + Math.min(count, currentShingles.get(key) || 0), 0);
    return (1 - commonCount / Math.max(previousCount, currentCount)) * 100;
  }

  function analyzeAuthoredMeasureCapacity(inputText, configuredCapacity, targetMeter = "", includeMatching = false) {
    const configured = Number(configuredCapacity);
    if (!Number.isFinite(configured) || configured <= 0) return null;
    const candidates = [];
    let meterContext = "";
    String(inputText || "").split(/\r\n|\r|\n/).forEach((line, lineIndex) => {
      const meter = line.match(/(\d+(?:\s*\+\s*\d+)*)\s*\/\s*(\d+)\s*拍子/);
      if (DIRECTIVE_RE.test(line) && meter) {
        meterContext = meter[1].includes("+") ? "mixed" : `${Number(meter[1])}/${Number(meter[2])}`;
        return;
      }
      if (meterContext === "mixed") return;
      if (targetMeter && meterContext && meterContext !== targetMeter) return;
      const tokens = parseTokens(line);
      let measure = [];
      const inspectMeasure = () => {
        if (!measure.length) return;
        const text = measure.filter((token) => token.kind === "text").map((token) => token.value).join("");
        if (/\(\s*\d+\s*\/\s*\d+\s*\)/.test(text)) return;
        const chordIndices = measure.map((token, index) => token.kind === "chord" ? index : -1).filter((index) => index >= 0);
        if (!chordIndices.length) return;
        let fineWidth = 0;
        for (let chord = 0; chord < chordIndices.length; chord += 1) {
          const start = chordIndices[chord] + 1;
          const end = chordIndices[chord + 1] ?? measure.length;
          const chordWidth = measure.slice(start, end).reduce((sum, token) => sum + authoredRhythmFineWidth(token), 0);
          if (!chordWidth) return;
          fineWidth += chordWidth;
        }
        const lyricText = text.replace(/\(\s*\d+\s*\/\s*\d+\s*\)/g, "").replace(/[\s.:：]/g, "");
        candidates.push({ width: fineWidth / 2, line: lineIndex + 1, codeOnly: !lyricText });
      };
      tokens.forEach((token) => {
        if (token.kind === "bar") {
          inspectMeasure();
          measure = [];
        } else measure.push(token);
      });
    });
    if (!candidates.length) return null;
    const grouped = new Map();
    candidates.forEach((candidate) => {
      const key = String(candidate.width);
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(candidate);
    });
    const ranked = [...grouped.values()].sort((left, right) => right.length - left.length || right[0].width - left[0].width);
    const dominant = ranked[0];
    if (ranked[1]?.length === dominant.length) return null;
    const coverage = dominant.length / candidates.length;
    if (candidates.length <= 2 ? dominant.length !== candidates.length : coverage < 0.8) return null;
    const detected = dominant[0].width;
    if (detected === configured && !includeMatching) return null;
    return {
      configured,
      detected,
      measureCount: dominant.length,
      candidateCount: candidates.length,
      percentage: Math.round(coverage * 100),
      lineNumbers: [...new Set(dominant.map((candidate) => candidate.line))]
    };
  }

  function dominantAuthoredValue(values, configured, includeConfigured = false) {
    const candidates = values.filter((candidate) => Number.isInteger(candidate.value) && candidate.value > 0);
    if (!candidates.length) return null;
    const grouped = new Map();
    candidates.forEach((candidate) => grouped.set(candidate.value, (grouped.get(candidate.value) || 0) + 1));
    const ranked = [...grouped.entries()].sort((left, right) => right[1] - left[1] || right[0] - left[0]);
    if (ranked.length > 1 && ranked[0][1] === ranked[1][1]) return null;
    const [detected, count] = ranked[0];
    const coverage = count / candidates.length;
    if ((candidates.length <= 2 ? count !== candidates.length : coverage < 0.8) || (!includeConfigured && detected === Number(configured))) return null;
    return { configured: Number(configured), detected, count, candidateCount: candidates.length, percentage: Math.round(coverage * 100), lineNumbers: [...new Set(candidates.filter((candidate) => candidate.value === detected).map((candidate) => candidate.line))] };
  }

  function analyzeAuthoredFormatting(inputText, configuredSettings = {}) {
    const chordIntervals = [];
    const directHyphens = [];
    const authoredHyphenWidth = (token) => /^-+$/u.test(token?.value || "") ? token.value.length : 0;
    String(inputText || "").split(/\r\n|\r|\n/).forEach((line, lineIndex) => {
      const tokens = parseTokens(line);
      const chordIndices = tokens.map((token, index) => token.kind === "chord" ? index : -1).filter((index) => index >= 0);
      const hasExpressiveRhythm = /[=>≧]/u.test(line);
      for (let chordIndex = 0; chordIndex + 1 < chordIndices.length; chordIndex += 1) {
        const start = chordIndices[chordIndex];
        const end = chordIndices[chordIndex + 1];
        const between = tokens.slice(start + 1, end);
        if (hasExpressiveRhythm || between.some((token) => token.kind === "hyphen" && !authoredHyphenWidth(token))) continue;
        const width = between.reduce((sum, token) => sum + authoredHyphenWidth(token), 0);
        if (width) chordIntervals.push({ value: width, line: lineIndex + 1 });
      }
      tokens.forEach((token, index) => {
        if (token.kind === "chord" && !token.value.includes("/") && tokens[index + 1]?.kind === "hyphen") {
          const width = authoredHyphenWidth(tokens[index + 1]);
          if (width) directHyphens.push({ value: width, line: lineIndex + 1 });
        }
      });
    });
    const intervalDetection = dominantAuthoredValue(chordIntervals, configuredSettings.hyphenUnit, true);
    return {
      // Prefer complete code-to-next-code intervals.  Keep the old immediate
      // post-chord detector as a compatibility fallback for rhythm-heavy rows
      // where no reliable interval can be established.
      hyphenUnit: intervalDetection || dominantAuthoredValue(directHyphens, configuredSettings.hyphenUnit, true)
    };
  }

  function convertChordText(inputText, settings, rowCorrections = [], manualOutputLines = [], previousRowCorrections = [], rowModes = []) {
    const lines = inputText ? inputText.split(/\r\n|\r|\n/) : [];
    const output = [];
    const warnings = [];
    const partialLines = [];
    const partialOutputIndices = new Set();
    const mixedMeasureOutputIndices = new Set();
    const labels = new Map();
    const compactSourceLines = new Map();
    const timelineTails = new Map();
    let block = 0;
    let lineNumber = 0;
    let inBlankRun = false;
    lines.forEach((line, sourceIndex) => {
      if (!line) { output.push(""); if (!inBlankRun) { block += 1; lineNumber = 0; inBlankRun = true; } return; }
      inBlankRun = false;
      const copy = line.match(COPY_RE);
      if (copy) {
        const source = copy[1].toLowerCase(); const destination = copy[2].toLowerCase(); const found = labels.get(source);
        if (!found) { warnings.push(`UnknownLabelError: ${source}`); output.push(`UnknownLabelError: ${source}`); }
        else {
          labels.set(destination, { ...found, name: destination });
          if (found.timeline) timelineTails.set(output.length, found.timeline);
          output.push(`${destination}:${found.beatCode} ${found.body}`);
        }
        return;
      }
      const reference = line.match(LABEL_REF_RE);
      if (reference) {
        const name = reference[1].toLowerCase(); const found = labels.get(name);
        if (!found) { warnings.push(`UnknownLabelError: ${name}`); output.push(`UnknownLabelError: ${name}`); return; }
        // CONVERT-027：呼び出した行も、ラベルの行と同じく歌詞を小節の中へ置く
        const placed = found.timeline ? placeTimelineLyrics(found.body, encodeTerminalWhiteNote(expandedBeatCode(found.beatCode, found.body), found.body), settings, found.timeline.source, found.timeline) : found.body;
        output.push(placed === found.body ? found.body : suppressTrailingBarAfterParenthesizedFinalChord(placed));
        return;
      }
      const definition = line.match(LABEL_DEF_RE);
      if (definition) {
        const name = definition[1].toLowerCase(); const result = formatLine(definition[3], settings); const beatCode = definition[2] || result.beatCode;
        // CONVERT-027：ラベル付きの行も、拍が小節線をまたぐときは歌詞を小節の中へ置く。書いた値が自動の値と違う行は、これまでどおり
        const timeline = typeof result.timelineTail === "string" && !result.partial && !result.preserveCompactSource && expandedBeatCode(beatCode, result.body) === expandedBeatCode(result.beatCode, result.body)
          ? { tail: result.timelineTail, suffix: result.timelineSuffix, source: definition[3] }
          : null;
        if (timeline) timelineTails.set(output.length, timeline);
        labels.set(name, { name, beatCode, body: result.body, timeline });
        output.push(`${name}:${beatCode} ${result.body}`);
        return;
      }
      if (DIRECTIVE_RE.test(line)) { output.push(line); return; }
      const result = formatLine(line, settings);
      if (result.partial) {
        partialLines.push(sourceIndex + 1);
        partialOutputIndices.add(output.length);
      }
      if (result.mixedMeasures) mixedMeasureOutputIndices.add(output.length);
      if (result.preserveCompactSource) compactSourceLines.set(output.length, result.body);
      else if (typeof result.timelineTail === "string") timelineTails.set(output.length, { tail: result.timelineTail, suffix: result.timelineSuffix });
      if (result.target) output.push(`${labelName(block, lineNumber++)}:${result.beatCode} ${result.body}`);
      else output.push(result.body);
    });
    if (partialLines.length) {
      warnings.push(`部分対応：手動ハイフン表記を保持（${summarizeLineNumbers(partialLines)}行目／全${partialLines.length}行）`);
    }
    if (!warnings.length) warnings.push("自動整形しました。");
    const correctionLines = [];
    const automaticCorrectionLines = [];
    const appliedCorrectionLines = [];
    const correctionSlotCounts = [];
    const authoredWhiteNoteCounts = [];
    const bodyLines = [];
    const correctionErrors = [];
    const correctionStates = [];
    alignLabels(output).forEach((line, outputIndex) => {
      const match = line.match(LABEL_DEF_RE);
      if (!match) {
        correctionLines.push("");
        automaticCorrectionLines.push("");
        appliedCorrectionLines.push("");
        correctionSlotCounts.push(0);
        authoredWhiteNoteCounts.push(0);
        correctionStates.push("none");
        bodyLines.push(line);
        return;
      }
      const requestedMode = ["auto", "edit", "source", "none", "recovered", "fixed"].includes(rowModes[outputIndex]) ? rowModes[outputIndex] : "";
      let automaticCode = zeroParenthesizedTail(encodeTerminalWhiteNote(expandedBeatCode(match[2], match[3]), match[3]), match[3]);
      const completePartialAccentRhythm = partialOutputIndices.has(outputIndex) && shouldCompletePartialAccentRhythm(match[3]);
      if (completePartialAccentRhythm) {
        automaticCode = inferBeatCodeFromRenderedLine(match[3], automaticCode, settings) || automaticCode;
      }
      const displayedEnteredCode = (rowCorrections[outputIndex] || "").trim();
      let manualBody = !["auto", "source"].includes(requestedMode) && typeof manualOutputLines[outputIndex] === "string"
        ? manualOutputLines[outputIndex]
        : null;
      // Older conversions wrapped a compact instrumental source in [|] and
      // bracketed rhythm tokens. If its unchanged automatic row value and edit
      // state remain in local storage, they must not override the newly
      // recognized source-preserving form.
      if (compactSourceLines.has(outputIndex) && displayedEnteredCode === automaticCode) manualBody = null;
      const manualTokens = manualBody === null ? null : parseTokens(manualBody);
      const manualHasTarget = manualTokens?.some((token) => token.kind === "chord" || (token.kind === "text" && token.value === "[○]"));
      // A manually cleared result row has no rhythm target. Do not retain the
      // source line's automatic code, or the correction column would describe
      // music that is no longer present in the displayed result.
      if (manualBody !== null && (requestedMode === "none" || !manualHasTarget)) {
        correctionLines.push("");
        automaticCorrectionLines.push("");
        appliedCorrectionLines.push("");
        correctionSlotCounts.push(0);
        authoredWhiteNoteCounts.push(0);
        correctionStates.push("none");
        bodyLines.push(manualBody);
        return;
      }
      automaticCorrectionLines.push(automaticCode);
      const automaticTokens = parseTokens(match[3]);
      const automaticSlotCount = chordsOf(automaticTokens).length + automaticTokens.filter((token) => token.kind === "text" && token.value === "[○]").length;
      correctionSlotCounts.push(beatCodeUnits(automaticCode)?.length || automaticSlotCount);
      authoredWhiteNoteCounts.push(automaticTokens.filter((token) => token.kind === "text" && token.value === "[○]").length);
      const useAutomatic = requestedMode === "auto";
      const useSource = requestedMode === "source";
      // A source line with unsupported rhythm syntax is preserved as-is.
      // It becomes editable only when the user deliberately enters a row code.
      const sourceIsUnsupported = partialOutputIndices.has(outputIndex)
        && hasUnsupportedRowRhythm(match[3]);
      if (sourceIsUnsupported && requestedMode !== "edit") {
        const protectedCode = protectUnsupportedCorrectionSlots(automaticCode, match[3]);
        correctionLines.push(protectedCode);
        appliedCorrectionLines.push(protectedCode);
        correctionStates.push("fixed");
        bodyLines.push(compactSourceLines.get(outputIndex) ?? addContinuationChordsToManualRhythm(match[3], settings));
        return;
      }
      if (requestedMode === "fixed" && manualBody !== null) {
        correctionLines.push("");
        appliedCorrectionLines.push("");
        correctionStates.push("fixed");
        bodyLines.push(manualBody);
        return;
      }
      // A recovered code is a suggested editing value.  Keep the exact
      // converted line locked until the user changes that value, because
      // compact output often omits the hyphens that the code would render.
      if (requestedMode === "recovered" && manualBody !== null) {
        correctionLines.push(displayedEnteredCode || automaticCode);
        appliedCorrectionLines.push(displayedEnteredCode || automaticCode);
        correctionStates.push("recovered");
        bodyLines.push(manualBody);
        return;
      }
      const previousCode = (previousRowCorrections[outputIndex] || "").trim();
      const unchangedAutomaticPartial = partialOutputIndices.has(outputIndex)
        && displayedEnteredCode === automaticCode
        && (!previousCode || previousCode === displayedEnteredCode);
      const enteredCode = useAutomatic || useSource ? "" : unchangedAutomaticPartial ? "" : displayedEnteredCode;
      const displayedCode = displayedEnteredCode || automaticCode;
      let appliedCode = enteredCode ? (previousCode || automaticCode) : automaticCode;
      let renderedBody = manualBody ?? compactSourceLines.get(outputIndex) ?? match[3];
      if (enteredCode.toLowerCase() === "n") appliedCode = "n";
      else if (completePartialAccentRhythm && !sourceIsUnsupported && manualBody === null && !useSource && !enteredCode) {
        const rendered = renderWithBeatCode(match[3], automaticCode, settings, lines[outputIndex] ?? match[3], automaticCode);
        if (rendered.ok) renderedBody = rendered.body;
      }
      else if (timelineTails.has(outputIndex) && manualBody === null && !useSource && !enteredCode) {
        const timeline = timelineTails.get(outputIndex);
        renderedBody = placeTimelineLyrics(match[3], automaticCode, settings, timeline.source ?? lines[outputIndex] ?? match[3], timeline);
      }
      else if (enteredCode) {
        const effectiveCode = enteredCode;
        // When this line was edited in the output, retain its lyrics/chords and
        // rebuild only rhythm and bar placement from the row correction.
        // The row code owns white-note markers when it is explicitly edited.
        // Rebuild them from @ so a later row edit can add or remove [○].
        const anchoredCorrection = enteredCode.includes("|");
        const rowEditSource = anchoredCorrection ? renderedBody : renderedBody.replaceAll("[○]", "");
        const rendered = renderWithBeatCode(rowEditSource, effectiveCode, settings, manualBody ?? lines[outputIndex] ?? rowEditSource, automaticCode);
        if (rendered.ok) {
          const correctionScopeSource = manualBody ?? (partialOutputIndices.has(outputIndex) ? rowEditSource : null);
          renderedBody = correctionScopeSource && previousCode && previousCode !== enteredCode && !anchoredCorrection && !previousCode.includes("|")
            ? mergeCorrectionScope(correctionScopeSource, rendered.body, previousCode, enteredCode, settings)
            : rendered.body;
          appliedCode = enteredCode;
        }
        else correctionErrors.push({ line: outputIndex + 1, message: rendered.message });
      }
      renderedBody = suppressTrailingBarAfterParenthesizedFinalChord(renderedBody);
      // 行末の [( )] を 0 にした自動の行は、その後ろのハイフンも出さない（手入力・直接編集の行は変えない）
      if (!enteredCode && manualBody === null && !useSource && zeroParenthesizedTail(automaticCode, match[3]) === automaticCode && /0$/.test(automaticCode)) {
        const tail = /\[\([^\[\]\r\n]*\)\]/gu;
        const last = [...renderedBody.matchAll(tail)].pop();
        if (last) renderedBody = renderedBody.slice(0, last.index) + renderedBody.slice(last.index).replace(/\[[-=>]+\]/gu, "");
      }
      if (partialOutputIndices.has(outputIndex) && manualBody === null && !compactSourceLines.has(outputIndex)) {
        renderedBody = addContinuationChordsToManualRhythm(renderedBody, settings);
      }
      if (mixedMeasureOutputIndices.has(outputIndex) && !useSource && !compactSourceLines.has(outputIndex)) {
        renderedBody = serializeMixedMeasureTokens(parseTokens(renderedBody), settings);
      }
      if (useSource) renderedBody = lines[outputIndex] ?? renderedBody;
      correctionLines.push(displayedCode);
      appliedCorrectionLines.push(appliedCode);
      correctionStates.push(useSource ? "source" : useAutomatic ? "auto" : (requestedMode === "edit" || enteredCode || manualBody !== null) ? "edit" : "auto");
      bodyLines.push(renderedBody);
    });
    const groupedCorrectionErrors = new Map();
    correctionErrors.forEach(({ line, message }) => {
      if (!groupedCorrectionErrors.has(message)) groupedCorrectionErrors.set(message, []);
      groupedCorrectionErrors.get(message).push(line);
    });
    groupedCorrectionErrors.forEach((errorLines, message) => {
      warnings.push(`行修正エラー（${summarizeLineNumbers(errorLines)}行目）：${message}`);
    });
    const preservedBodyLines = bodyLines.map((body, index) => preserveOuterWhitespace(lines[index], body));
    const wordPlacementLines = preservedBodyLines.flatMap((body, index) => {
      if (["source", "fixed", "recovered", "none"].includes(correctionStates[index])
        || (typeof manualOutputLines[index] === "string" && rowModes[index] !== "auto")) return [];
      const tokens = parseTokens(body);
      const hasWords = tokens.some((token) => token.kind === "text" && /\p{Script=Latin}[\p{Script=Latin}\p{Mark}'’ʼ-]+/u.test(token.value));
      return hasWords && tokens.filter((token) => token.kind === "hyphen").length > 1 ? [index + 1] : [];
    });
    if (wordPlacementLines.length) {
      warnings.push(`英語歌詞は単語境界を優先して配置しています（${summarizeLineNumbers(wordPlacementLines)}行目）。拍との対応を確認し、必要に応じて調整してください。`);
    }
    return { output: padLyricAfterBracketedBars(preservedBodyLines.join("\n")), corrections: correctionLines.join("\n"), automaticCorrections: automaticCorrectionLines.join("\n"), appliedCorrections: appliedCorrectionLines.join("\n"), correctionSlotCounts, authoredWhiteNoteCounts, correctionStates, correctionErrors, warnings: [...new Set(warnings)], settings, rowCorrections };
  }

  function removeSelectedLyricHyphens(tokens, selectedCounts, keepSingleCharacterHyphens = false) {
    if (!selectedCounts.length || selectedCounts.includes(0) || isCodeOnly(tokens)) return { tokens: [...tokens], removedHyphens: 0, changedMeasures: 0 };
    const selected = new Set(selectedCounts);
    const measures = [];
    let current = [];
    tokens.forEach((token) => {
      current.push(token);
      if (token.kind === "bar") { measures.push(current); current = []; }
    });
    if (current.length) measures.push(current);

    const output = [];
    let removedHyphens = 0;
    let changedMeasures = 0;
    measures.forEach((measure, measureIndex) => {
      const chordCount = chordsOf(measure).length;
      const lyricCharacterCount = measure.reduce((count, token) => {
        if (token.kind !== "text") return count;
        const lyric = token.value.replaceAll("[○]", "").replace(/[\s　]/gu, "");
        return count + [...lyric].length;
      }, 0);
      const isClosedMeasure = measure[measure.length - 1]?.kind === "bar";
      const hasSingleLyricCharacter = isClosedMeasure && lyricCharacterCount === 1;
      const hasWhiteNote = measure.some((token) => token.kind === "text" && token.value === "[○]");
      const hasExpressiveRhythm = measure.some((token) => {
        if (token.kind === "hyphen") return /[=>≧＝＞]/u.test(token.value);
        return token.kind === "text" && /^\[[\-=>≧＝＞ ]*[=>≧＝＞][\-=>≧＝＞ ]*\]$/u.test(token.value);
      });
      const hyphenIndices = new Set(measure.map((token, index) => token.kind === "hyphen" ? index : -1).filter((index) => index >= 0));
      // A hyphen immediately after a bar and before lyric is the duration of
      // a pickup/continuation segment.  It must survive omission even when its
      // width matches the selected correction value (e.g. [|][----]です).
      const protectedPickupHyphenIndices = new Set();
      if (measureIndex > 0 && measure[0]?.kind === "hyphen" && measure[1]?.kind === "text") {
        protectedPickupHyphenIndices.add(0);
      }
      // A row correction can intentionally start with a shortened measure
      // (for example the first `4` in `4/^3^3^2/4`).  Its leading duration is
      // meaningful even though the serialized line has no opening [|].
      const measureRhythmWidthBeforeProtection = measure.reduce((sum, token) => sum + rhythmWidth(token), 0);
      if (measureIndex === 0 && measure[0]?.kind === "chord" && measure[1]?.kind === "hyphen"
        && measureRhythmWidthBeforeProtection < 8) {
        protectedPickupHyphenIndices.add(1);
      }
      const removable = new Set();
      const signatures = [];
      let validGroups = 0;
      let lyricsFollowEveryGroup = true;
      const hasOrphanRhythm = measure.some((token, tokenIndex) => {
        if (token.kind !== "hyphen" || measure[tokenIndex - 1]?.kind === "hyphen") return false;
        return measure[tokenIndex - 1]?.kind !== "chord";
      });
      let index = 0;
      while (index < measure.length) {
        if (measure[index].kind !== "chord") { index += 1; continue; }
        const groupStart = index + 1;
        let groupEnd = groupStart;
        while (groupEnd < measure.length && !["chord", "bar"].includes(measure[groupEnd].kind)) groupEnd += 1;
        const groupIndices = [];
        for (let groupIndex = groupStart; groupIndex < groupEnd; groupIndex += 1) {
          if (measure[groupIndex].kind === "hyphen") groupIndices.push(groupIndex);
        }
        if (!groupIndices.length) { index += 1; continue; }
        const group = groupIndices.map((groupIndex) => measure[groupIndex]);
        const widths = group.map((token) => token.value.replace(/ /g, "").length);
        const pureHyphens = group.every((token) => /^-+$/.test(token.value.replace(/ /g, "")));
        const selectedAsChunks = widths.every((width) => selected.has(width));
        const totalWidth = widths.reduce((sum, width) => sum + width, 0);
        const selectedAsTotal = selected.has(totalWidth);
        const uniform = new Set(widths).size === 1;
        if (pureHyphens && (selectedAsChunks || selectedAsTotal)) {
          if (selectedAsTotal && group.length > 1) signatures.push(totalWidth);
          else if (selectedAsChunks && uniform) signatures.push(widths[0]);
          else if (selectedAsTotal) signatures.push(totalWidth);
          else { index = groupEnd; continue; }
          validGroups += 1;
          groupIndices.forEach((groupIndex) => removable.add(groupIndex));
          let nextMusic = groupEnd;
          while (nextMusic < measure.length && !["chord", "bar"].includes(measure[nextMusic].kind)) nextMusic += 1;
          const hasFollowingLyrics = measure.slice(groupStart, nextMusic).some((token) => token.kind === "text" && token.value.trim());
          lyricsFollowEveryGroup &&= hasFollowingLyrics;
        }
        index = groupEnd;
      }
      const allHyphensSelected = removable.size === hyphenIndices.size && [...removable].every((indexValue) => hyphenIndices.has(indexValue));
      const measureRhythmWidth = measure.reduce((sum, token) => sum + rhythmWidth(token), 0);
      const uniformAttachedFourFour = measureRhythmWidth === 8 && !hasOrphanRhythm && validGroups === chordCount
        && allHyphensSelected && new Set(signatures).size === 1 && signatures[0] === 4;
      const mixedCompleteEightBeat = selected.size === 1 && selected.has(4) && measureRhythmWidth === 8 && !uniformAttachedFourFour;
      const removableSingleLyricMeasure = hasSingleLyricCharacter && chordCount === 1
        && measureRhythmWidth === 8 && !hasOrphanRhythm && allHyphensSelected;
      // A one-character lyric is often written with its duration on both sides
      // (e.g. [C][----]は[----]).  The trailing duration is deliberately not
      // attached to the chord, so it is an "orphan" rhythm token above.  Treat
      // this completed one-chord measure as one unit for the setting instead of
      // leaving only that trailing token behind.
      const allHyphensAreSelectedPureRhythm = hyphenIndices.size > 0
        && [...hyphenIndices].every((tokenIndex) => {
          const width = measure[tokenIndex].value.replace(/ /g, "").length;
          return /^-+$/.test(measure[tokenIndex].value.replace(/ /g, "")) && selected.has(width);
        });
      const removableSplitSingleLyricMeasure = hasSingleLyricCharacter && chordCount === 1
        && measureRhythmWidth === 8 && allHyphensAreSelectedPureRhythm;
      // An odd row correction can split a duration at the bar boundary.  The
      // next measure then starts with a pickup hyphen before its first chord
      // or lyric (for example 97 / 4534).  Removing the selected 4-beat
      // chunks from the preceding measure would erase the visible evidence
      // that the correction crossed that boundary and make it look like 88.
      const nextMeasure = measures[measureIndex + 1] || [];
      const nextMeasureContent = nextMeasure[0]?.kind === "bar" ? nextMeasure.slice(1) : nextMeasure;
      const protectedByFollowingPickup = nextMeasureContent[0]?.kind === "hyphen";
      // With three or more chord changes in one measure, the rhythm markers are
      // needed to show where each change occurs, even when their widths match a
      // selected removal target.
      const shouldRemoveSingleLyricHyphens = hasSingleLyricCharacter && !keepSingleCharacterHyphens
        && (removableSingleLyricMeasure || removableSplitSingleLyricMeasure)
        && !hasWhiteNote && !hasExpressiveRhythm;
      const shouldRemove = shouldRemoveSingleLyricHyphens || (chordCount < 3 && (!hasSingleLyricCharacter || (removableSingleLyricMeasure && !keepSingleCharacterHyphens)) && !hasWhiteNote && !hasExpressiveRhythm && !mixedCompleteEightBeat && chordCount >= 1 && validGroups === chordCount && removable.size > 0 && allHyphensSelected && new Set(signatures).size === 1 && lyricsFollowEveryGroup);
      const shouldRemoveCrossMeasureRhythm = shouldRemove && !protectedByFollowingPickup;
      if (shouldRemoveCrossMeasureRhythm) changedMeasures += 1;
      measure.forEach((token, tokenIndex) => {
        if (shouldRemoveCrossMeasureRhythm && !protectedPickupHyphenIndices.has(tokenIndex) && (removable.has(tokenIndex) || (shouldRemoveSingleLyricHyphens && hyphenIndices.has(tokenIndex)))) removedHyphens += token.value.replace(/ /g, "").length;
        else output.push(token);
      });
    });
    return { tokens: output, removedHyphens, changedMeasures };
  }

  function padShortTrailingLyric(tokens) {
    const padded = [...tokens];
    const finalBarIndex = padded.length - 1;
    if (finalBarIndex < 0 || padded[finalBarIndex].kind !== "bar") return padded;
    let lastChordIndex = -1;
    for (let index = finalBarIndex - 1; index >= 0; index -= 1) {
      if (padded[index].kind === "chord") { lastChordIndex = index; break; }
      if (padded[index].kind === "bar") break;
    }
    if (lastChordIndex < 0) return padded;
    const trailingTokens = padded.slice(lastChordIndex + 1, finalBarIndex);
    if (trailingTokens.some((token) => token.kind === "hyphen")) return padded;
    const trailingText = trailingTokens.filter((token) => token.kind === "text").map((token) => token.value).join("");
    if (!trailingText || /\s$/u.test(trailingText)) return padded;
    if ([...trailingText].length <= 2) padded.splice(finalBarIndex, 0, { kind: "text", value: "　" });
    return padded;
  }

  function restoreShortFractionMeasureTail(tokens, selectedCounts) {
    if (!selectedCounts.includes(4) || selectedCounts.includes(0) || isCodeOnly(tokens)) return [...tokens];
    const output = [];
    let measure = [];
    const flush = () => {
      const chordIndices = measure.map((token, index) => token.kind === "chord" ? index : -1).filter((index) => index >= 0);
      if (chordIndices.length === 2) {
        const attachedWidths = chordIndices.map((chordIndex) => {
          let width = 0;
          for (let index = chordIndex + 1; index < measure.length && measure[index].kind === "hyphen"; index += 1) width += rhythmWidth(measure[index]);
          return width;
        });
        const isThreePlusOne = attachedWidths[0] === 3 && attachedWidths[1] === 1;
        const hasOtherRhythm = measure.some((token, index) => token.kind === "hyphen" && !chordIndices.some((chordIndex) => {
          let attachedIndex = chordIndex + 1;
          while (attachedIndex < measure.length && measure[attachedIndex].kind === "hyphen") {
            if (attachedIndex === index) return true;
            attachedIndex += 1;
          }
          return false;
        }));
        if (isThreePlusOne && !hasOtherRhythm) {
          const finalChordIndex = chordIndices[1];
          let textIndex = finalChordIndex + 1;
          while (textIndex < measure.length && measure[textIndex].kind === "hyphen") textIndex += 1;
          const lyricToken = measure[textIndex];
          if (lyricToken?.kind === "text" && [...lyricToken.value].length >= 2) {
            const characters = [...lyricToken.value];
            measure.splice(textIndex, 1,
              { kind: "text", value: characters[0] },
              { kind: "hyphen", value: "----" },
              { kind: "text", value: characters.slice(1).join("") });
          }
        }
      }
      output.push(...measure);
      measure = [];
    };
    tokens.forEach((token) => {
      measure.push(token);
      if (token.kind === "bar") flush();
    });
    if (measure.length) flush();
    return output;
  }

  function serializeCodeOnlyTokens(tokens, hyphenSpacing, absoluteSpacing = false) {
    const spacing = Number(hyphenSpacing) || 0;
    const output = [];
    const measureWidth = spacing > 0 ? spacing * 2 : 0;
    let measurePosition = 0;
    for (let index = 0; index < tokens.length; index += 1) {
      const token = tokens[index];
      if (token.kind === "chord") { output.push(`[${token.value}]`); continue; }
      if (token.kind === "bar") { output.push("|"); measurePosition = 0; continue; }
      if (token.kind !== "hyphen") { output.push(token.value); continue; }
      const rhythmParts = [];
      while (index < tokens.length && tokens[index].kind === "hyphen") {
        rhythmParts.push(tokens[index].value.replace(/ /g, ""));
        index += 1;
      }
      index -= 1;
      const rhythm = rhythmParts.join("");
      const mixedSyncopation = rhythm.includes("-") && rhythm.includes("=");
      const authoredEqualGroups = rhythm.includes("=") && rhythmParts.length > 1;
    // Consecutive hyphen tokens are an authored rhythm grouping (for example
    // the trailing syncopation extension in `----` + `-`). Keep that local
    // grouping intact; correction-generated odd runs are separated by chord
    // tokens and are handled by the absolute measure-position logic below.
    const authoredHyphenGroups = rhythmParts.length > 1;
    if (mixedSyncopation || authoredEqualGroups || (!absoluteSpacing && authoredHyphenGroups) || spacing <= 0) {
      const renderedParts = !absoluteSpacing && authoredHyphenGroups
        && rhythmParts[0] === "-" && rhythmParts[rhythmParts.length - 1].length > 1
        ? [...rhythmParts].reverse()
        : rhythmParts;
      output.push(renderedParts.join(mixedSyncopation || authoredEqualGroups || (!absoluteSpacing && authoredHyphenGroups) ? " " : ""));
        measurePosition = measureWidth ? (measurePosition + rhythm.length) % measureWidth : measurePosition + rhythm.length;
        continue;
      }
      const startPosition = measurePosition;
      const chunks = [];
      let offset = 0;
      while (offset < rhythm.length) {
        const toBoundary = spacing - (measurePosition % spacing || 0);
        const width = Math.min(toBoundary, rhythm.length - offset);
        chunks.push(rhythm.slice(offset, offset + width));
        offset += width;
        measurePosition = (measurePosition + width) % measureWidth;
      }
      const previous = output[output.length - 1] || "";
      const beginsAtBoundary = startPosition > 0 && startPosition % spacing === 0;
      if (beginsAtBoundary && /[-=>≧]$/u.test(previous)) output.push(" ");
      output.push(chunks.join(" "));
    }
    // Spacing is only a separator inside one continuous rhythm run. Never leave
    // that separator between the final beat and a following bar line ("-|"),
    // including text that was already rendered by an earlier conversion.
    return output.join("").replace(/([-=>≧])[ \t　]+(?=\|)/g, "$1");
  }

  function hideLyricHyphens(tokens, includeDenseMeasures = false) {
    if (isCodeOnly(tokens)) return { tokens: [...tokens], hiddenHyphens: 0 };
    const output = [];
    let measure = [];
    let hiddenHyphens = 0;
    const flush = () => {
      const chordCount = chordsOf(measure).length;
      // 歌詞のある行の中でも、歌詞のない小節は長さが分かるように残す
      const instrumental = isCodeOnlyMeasure(measure);
      measure.forEach((token) => {
        const pureHyphen = token.kind === "hyphen" && /^-+$/u.test(token.value.replace(/ /g, ""));
        if (!instrumental && chordCount >= 1 && (includeDenseMeasures || chordCount < 3) && pureHyphen) hiddenHyphens += rhythmWidth(token);
        else output.push(token);
      });
      measure = [];
    };
    tokens.forEach((token) => {
      measure.push(token);
      if (token.kind === "bar") flush();
    });
    if (measure.length) flush();
    return { tokens: output, hiddenHyphens };
  }

  function renderCompletedOutput(text, selectedCounts = [4], hyphenSpacing = 0, hideLyricHyphenMarkers = false, keepSingleCharacterHyphens = false) {
    let removedHyphens = 0;
    let changedMeasures = 0;
    let hiddenLyricHyphens = 0;
    const output = text.split(/\r\n|\r|\n/).map((line) => {
      if (DIRECTIVE_RE.test(line)) return line;
      const parsed = restoreShortFractionMeasureTail(parseTokens(line), selectedCounts);
      const codeOnly = isCodeOnly(parsed);
      const mixedMeasures = hasMixedLyricAndCodeOnlyMeasures(parsed);
      const result = removeSelectedLyricHyphens(parsed, selectedCounts, keepSingleCharacterHyphens);
      removedHyphens += result.removedHyphens;
      changedMeasures += result.changedMeasures;
      const hideAllLyricHyphens = hideLyricHyphenMarkers === "all";
      const visibility = hideLyricHyphenMarkers ? hideLyricHyphens(result.tokens, hideAllLyricHyphens) : { tokens: result.tokens, hiddenHyphens: 0 };
      hiddenLyricHyphens += visibility.hiddenHyphens;
      if (mixedMeasures) return padLyricAfterBracketedBars(serializeMixedMeasureTokens(padShortTrailingLyric(visibility.tokens), { hyphenSpacing }));
      if (!codeOnly) return padLyricAfterBracketedBars(serializeTokens(padShortTrailingLyric(visibility.tokens), { hyphenSpacing: 0 }));
      return padLyricAfterBracketedBars(serializeCodeOnlyTokens(result.tokens, hyphenSpacing, selectedCounts.length > 0));
    }).join("\n");
    return { output, removedHyphens, changedMeasures, hiddenLyricHyphens };
  }

  // A correction accent can only be placed before a duration.  Once an
  // accent appears inside a run (for example -->->-), no row-edit code can
  // reproduce it without moving the accent, so the whole row must be fixed.
  function hasUnsupportedRowRhythm(line) {
    const tokens = parseTokens(String(line || ""));
    return tokens.some((token) => token.kind === "hyphen" && /-[>≧]/.test(token.value.replace(/[ \t　]/g, "")));
  }

  // A leading accent such as [N.C.]>- is supported by a row correction.  When
  // another chord in that same manually written measure has no rhythm token,
  // its omitted duration is unambiguous and can be restored automatically.
  // Other partial manual-rhythm lines stay untouched.
  function shouldCompletePartialAccentRhythm(line) {
    const tokens = parseTokens(String(line || ""));
    let hasLeadingAccent = false;
    let hasRhythmlessChord = false;
    let hasComplexRhythm = false;
    tokens.forEach((token, tokenIndex) => {
      if (token.kind !== "chord") return;
      let next = tokenIndex + 1;
      const rhythms = [];
      while (next < tokens.length && !["chord", "bar"].includes(tokens[next].kind)) {
        if (tokens[next].kind === "hyphen") rhythms.push(tokens[next].value.replace(/[ \t　]/g, ""));
        next += 1;
      }
      if (!rhythms.length) hasRhythmlessChord = true;
      if (rhythms.some((rhythm) => /^[>≧＝＞]/u.test(rhythm))) hasLeadingAccent = true;
      if (rhythms.some((rhythm) => /[=≧＝]/u.test(rhythm))) hasComplexRhythm = true;
    });
    return hasLeadingAccent && hasRhythmlessChord && !hasComplexRhythm;
  }

  function protectUnsupportedCorrectionSlots(code, line) {
    const units = beatCodeUnits(code);
    if (!units?.length) return code;
    const tokens = parseTokens(String(line || ""));
    const chordIndices = tokens.map((token, index) => token.kind === "chord" ? index : -1).filter((index) => index >= 0);
    chordIndices.forEach((tokenIndex, chordIndex) => {
      const next = chordIndices[chordIndex + 1] ?? tokens.length;
      const rhythm = tokens.slice(tokenIndex + 1, next).filter((token) => token.kind === "hyphen").map((token) => token.value).join("");
      if (/-[>≧]/.test(rhythm.replace(/[ \t　]/g, "")) && units[chordIndex]) units[chordIndex].protectedMarker = true;
    });
    return units.map(serializeBeatUnit).join("");
  }

  function inferBeatCodeFromRenderedLine(line, fallbackCode, settings) {
    const tokens = parseTokens(String(line || ""));
    const chordIndices = tokens.map((token, index) => token.kind === "chord" ? index : -1).filter((index) => index >= 0);
    if (!chordIndices.length) return null;
    const whiteNoteCode = inferWhiteNoteBeatCode(tokens, chordIndices, settings);
    if (whiteNoteCode) return whiteNoteCode;
    const fallbackAnchor = correctionBarAnchor(fallbackCode);
    const anchorIndex = fallbackAnchor?.ok ? fallbackAnchor.forcedBarBeforeSlot : null;
    const fallbackValue = anchorIndex === null ? String(fallbackCode || "") : String(fallbackCode || "").replace("|", "");
    let fallbackUnits = beatCodeUnits(fallbackValue);
    if (!fallbackUnits?.length || fallbackUnits.some((unit) => unit.whiteNoteMarker)
        || fallbackUnits.length !== chordIndices.length) {
      const defaultWidth = Math.max(1, Math.min(Number(settings.hyphenUnit) || 4, 32));
      fallbackUnits = Array.from({ length: chordIndices.length }, () => ({
        width: defaultWidth, accents: 0, halfNote: false, noLeadingBar: false, noTrailingBar: false, whiteNoteMarker: false, suffixStar: false
      }));
    }
    if (fallbackUnits.length !== chordIndices.length) return null;
    const units = fallbackUnits.map((unit) => ({ ...unit, noLeadingBar: false, noTrailingBar: false, syncBefore: 0, syncAfter: 0 }));
    const renderedRhythms = [];
    const renderedFineWidths = [];
    let hasUnsupportedInternalAccent = false;
    chordIndices.forEach((tokenIndex, chordIndex) => {
      const nextChordIndex = chordIndices[chordIndex + 1] ?? tokens.length;
      const segment = tokens.slice(tokenIndex + 1, nextChordIndex);
      const rhythm = segment.filter((token) => token.kind === "hyphen").map((token) => token.value).join("");
      renderedRhythms[chordIndex] = rhythm.replace(/ /g, "");
      // Row correction accents can only be prefixed to one duration. An accent
      // that appears after a hyphen would be changed into a different rhythm
      // by a guessed ^ code, so it must remain a manual result line.
      if (/[>≧]/.test(rhythm) && rhythm.search(/[>≧]/) > 0) hasUnsupportedInternalAccent = true;
      renderedFineWidths[chordIndex] = 0;
      const visibleWidth = [...rhythm].filter((character) => "-=>≧".includes(character)).length;
      if (visibleWidth) {
        units[chordIndex].width = visibleWidth;
        units[chordIndex].halfNote = /[=≧]/.test(rhythm);
        units[chordIndex].accents = (rhythm.match(/[>≧]/g) || []).length;
      }
      const whiteNote = segment.some((token) => token.kind === "text" && token.value === "[○]");
      if (whiteNote && !visibleWidth) {
        units[chordIndex].whiteNoteMarker = true;
        units[chordIndex].width = 0;
        units[chordIndex].halfNote = false;
        units[chordIndex].accents = 0;
      }
    });
    if (hasUnsupportedInternalAccent) return null;
    renderedFineWidths.forEach((_width, index) => {
      renderedFineWidths[index] = [...(renderedRhythms[index] || "")].reduce((sum, character) => {
        if (character === "-" || character === ">") return sum + 2;
        if (character === "=" || character === "≧") return sum + 1;
        return sum;
      }, 0);
    });
    const firstChordIndex = chordIndices[0];
    const firstChordEnd = chordIndices[1] ?? tokens.length;
    const firstSegment = tokens.slice(firstChordIndex + 1, firstChordEnd);
    const firstBarOffset = firstSegment.findIndex((token) => token.kind === "bar");
    if (firstBarOffset > 0) {
      const beforeBarRhythm = firstSegment.slice(0, firstBarOffset)
        .filter((token) => token.kind === "hyphen")
        .map((token) => token.value.replace(/ /g, ""))
        .join("");
      const leadingAmount = beforeBarRhythm === "=" ? 1 : beforeBarRhythm === "-" ? 2 : 0;
      const totalFine = renderedFineWidths[0] || 0;
      if (leadingAmount && totalFine > leadingAmount && (totalFine - leadingAmount) % 2 === 0) {
        units[0].width = (totalFine - leadingAmount) / 2;
        units[0].halfNote = false;
        units[0].accents = 0;
        units[0].syncBefore = leadingAmount;
      }
    }
    for (let index = 0; index + 1 < units.length; index += 1) {
      const leftRhythm = renderedRhythms[index] || "";
      const rightRhythm = renderedRhythms[index + 1] || "";
      const leftFine = renderedFineWidths[index] || 0;
      const rightFine = renderedFineWidths[index + 1] || 0;
      const halfSyncBoundary = !/[>≧]/.test(leftRhythm + rightRhythm)
        && leftRhythm.endsWith("=") && rightRhythm.startsWith("=")
        && leftFine % 2 === 1 && rightFine % 2 === 1 && leftFine >= 1 && rightFine >= 3;
      const defaultWidth = Math.max(1, Number(settings.hyphenUnit) || 1);
      const fullSyncBoundary = !/[=>≧]/.test(leftRhythm + rightRhythm)
        && leftFine % 2 === 0 && rightFine % 2 === 0
        && leftFine / 2 + 1 === defaultWidth
        && rightFine / 2 - 1 === defaultWidth;
      if (!halfSyncBoundary && !fullSyncBoundary) continue;
      const syncAmount = halfSyncBoundary ? 1 : 2;
      units[index].width = (leftFine + syncAmount) / 2;
      units[index].halfNote = false;
      units[index].accents = 0;
      units[index].syncAfter = syncAmount;
      units[index + 1].width = (rightFine - syncAmount) / 2;
      units[index + 1].halfNote = false;
      units[index + 1].accents = 0;
      units[index + 1].syncBefore = syncAmount;
      index += 1;
    }
    units[0].noLeadingBar = !units[0].syncBefore && !tokens.slice(0, firstChordIndex).some((token) => token.kind === "bar");
    const inferredSyncopated = units.some((unit) => unit.syncBefore || unit.syncAfter);
    const inferredCapacity = settings.measureCapacity * (inferredSyncopated ? 2 : 1);
    let position = inferredSyncopated && units[0].syncBefore ? inferredCapacity - units[0].syncBefore : 0;
    units.forEach((unit, index) => {
      position += inferredSyncopated ? (unit.width * 2) + (Number(unit.syncBefore) || 0) - (Number(unit.syncAfter) || 0) : unit.width;
      const nextChordIndex = chordIndices[index + 1];
      if (nextChordIndex !== undefined && position >= inferredCapacity) {
        const hasBoundary = tokens.slice(chordIndices[index] + 1, nextChordIndex).some((token) => token.kind === "bar");
        if (!hasBoundary) unit.noTrailingBar = true;
        position %= inferredCapacity;
      }
    });
    const finalChordIndex = chordIndices[chordIndices.length - 1];
    const finalChordValue = tokens[finalChordIndex]?.value || "";
    const parenthesizedFinalChord = finalChordValue.startsWith("(") && finalChordValue.endsWith(")");
    if (parenthesizedFinalChord && !(renderedRhythms[renderedRhythms.length - 1] || "")) units[units.length - 1].width = 0;
    if (!parenthesizedFinalChord && !tokens.slice(finalChordIndex + 1).some((token) => token.kind === "bar")) units[units.length - 1].noTrailingBar = true;
    const inferredCodes = units.map((unit) => serializeBeatUnit({ ...unit, width: Math.min(unit.width, 32) }));
    if (!inferredCodes.every(Boolean)) return "n";
    const inferredGroups = inferredCodes.map((code, index) => {
      const sync = Number(units[index].syncAfter) || 0;
      return `${code}${sync === 1 ? "*s" : sync === 2 ? "s" : ""}`;
    });
    const leadingSync = Number(units[0]?.syncBefore) || 0;
    if (leadingSync) inferredGroups[0] = `${leadingSync === 1 ? "*s" : "s"}${inferredGroups[0]}`;
    if (anchorIndex !== null && anchorIndex < inferredGroups.length) inferredGroups.splice(anchorIndex, 0, "|");
    return inferredGroups.join("");
  }

  // A white note occupies its own row-edit slot.  When a duration follows it,
  // keep both slots so [E][○][----][----] becomes @8 rather than losing the
  // white-note marker or collapsing it into one value.
  function inferWhiteNoteBeatCode(tokens, chordIndices, settings) {
    const hasWhiteNote = chordIndices.some((tokenIndex, chordIndex) => {
      const next = chordIndices[chordIndex + 1] ?? tokens.length;
      return tokens.slice(tokenIndex + 1, next).some((token) => token.kind === "text" && token.value === "[○]");
    });
    if (!hasWhiteNote) return null;
    const defaultWidth = Math.max(1, Math.min(Number(settings.hyphenUnit) || 4, 32));
    const groups = [];
    chordIndices.forEach((tokenIndex, chordIndex) => {
      const next = chordIndices[chordIndex + 1] ?? tokens.length;
      const segment = tokens.slice(tokenIndex + 1, next);
      const whiteNote = segment.some((token) => token.kind === "text" && token.value === "[○]");
      const rhythm = segment.filter((token) => token.kind === "hyphen").map((token) => token.value).join("").replace(/[ \t　]/g, "");
      if (whiteNote) groups.push("@");
      const width = [...rhythm].filter((character) => "-=>≧".includes(character)).length;
      if (width) {
        if (/[>≧]/.test(rhythm) && rhythm.search(/[>≧]/) > 0) { groups.push("?"); return; }
        const value = encodeBeatValue(Math.min(width, 32));
        groups.push(`${"^".repeat((rhythm.match(/[>≧]/g) || []).length)}${/[=≧]/.test(rhythm) ? "*" : ""}${value || "?"}`);
      } else if (!whiteNote) {
        groups.push(encodeBeatValue(defaultWidth) || "4");
      }
    });
    return groups.join("");
  }

  function recoverySignature(line) {
    const tokens = parseTokens(String(line || ""));
    const signature = [];
    let rhythm = "";
    const flushRhythm = () => {
      if (rhythm) signature.push(`R:${rhythm}`);
      rhythm = "";
    };
    tokens.forEach((token, index) => {
      if (token.kind === "hyphen") {
        rhythm += token.value.replace(/[ \t　]/g, "");
        return;
      }
      const whitespaceBetweenRhythm = token.kind === "text" && /^[ \t　]+$/.test(token.value)
        && tokens[index - 1]?.kind === "hyphen" && tokens[index + 1]?.kind === "hyphen";
      if (whitespaceBetweenRhythm) return;
      flushRhythm();
      if (token.kind === "chord") signature.push(`C:${token.value}`);
      else if (token.kind === "bar") signature.push("B");
      else signature.push(`T:${token.value}`);
    });
    flushRhythm();
    return signature.join("\u001f");
  }

  function recoverBeatCodeFromRenderedLine(line, fallbackCode, settings) {
    const code = inferBeatCodeFromRenderedLine(line, fallbackCode, settings);
    if (!code || code === "n") return null;
    const rendered = renderWithBeatCode(line, code, settings, line);
    const recoveredBody = rendered.ok ? suppressTrailingBarAfterParenthesizedFinalChord(rendered.body) : "";
    if (!rendered.ok || recoverySignature(recoveredBody) !== recoverySignature(line)) return null;
    return code;
  }

  function mergeChangedLines(currentText, nextText, changedIndices) {
    const currentLines = String(currentText || "").split("\n");
    const nextLines = String(nextText || "").split("\n");
    const changed = new Set(changedIndices || []);
    return nextLines.map((line, index) => changed.has(index) || currentLines[index] === undefined ? line : currentLines[index]).join("\n");
  }

  function alignLineIndices(previousLines, currentLines) {
    const previous = Array.from(previousLines || [], String);
    const current = Array.from(currentLines || [], String);
    const mapping = Array(current.length).fill(-1);
    let prefix = 0;
    while (prefix < previous.length && prefix < current.length && previous[prefix] === current[prefix]) {
      mapping[prefix] = prefix;
      prefix += 1;
    }
    let previousEnd = previous.length - 1;
    let currentEnd = current.length - 1;
    while (previousEnd >= prefix && currentEnd >= prefix && previous[previousEnd] === current[currentEnd]) {
      mapping[currentEnd] = previousEnd;
      previousEnd -= 1;
      currentEnd -= 1;
    }
    const previousMiddle = previous.slice(prefix, previousEnd + 1);
    const currentMiddle = current.slice(prefix, currentEnd + 1);
    if (!previousMiddle.length || !currentMiddle.length) return mapping;
    if (previousMiddle.length * currentMiddle.length > 40000) {
      let previousIndex = 0;
      currentMiddle.forEach((line, currentIndex) => {
        const found = previousMiddle.indexOf(line, previousIndex);
        if (found < 0) return;
        mapping[prefix + currentIndex] = prefix + found;
        previousIndex = found + 1;
      });
      return mapping;
    }
    const rows = previousMiddle.length + 1;
    const columns = currentMiddle.length + 1;
    const lengths = Array.from({ length: rows }, () => new Uint16Array(columns));
    for (let row = previousMiddle.length - 1; row >= 0; row -= 1) {
      for (let column = currentMiddle.length - 1; column >= 0; column -= 1) {
        lengths[row][column] = previousMiddle[row] === currentMiddle[column]
          ? lengths[row + 1][column + 1] + 1
          : Math.max(lengths[row + 1][column], lengths[row][column + 1]);
      }
    }
    let row = 0;
    let column = 0;
    while (row < previousMiddle.length && column < currentMiddle.length) {
      if (previousMiddle[row] === currentMiddle[column]) {
        mapping[prefix + column] = prefix + row;
        row += 1;
        column += 1;
      } else if (lengths[row + 1][column] >= lengths[row][column + 1]) row += 1;
      else column += 1;
    }
    return mapping;
  }

  function musicLineSignature(line) {
    const musicTokens = parseTokens(String(line || ""))
      .filter((token) => token.kind === "chord" || token.kind === "bar" || token.kind === "hyphen")
      .map((token) => `${token.kind}:${token.value}`);
    return musicTokens.length ? musicTokens.join("\u0000") : "";
  }

  function sameMusicStructure(previousLine, currentLine) {
    return musicLineSignature(previousLine) === musicLineSignature(currentLine);
  }

  function alignMusicLineIndices(previousLines, currentLines) {
    const previous = Array.from(previousLines || [], String);
    const current = Array.from(currentLines || [], String);
    const mapping = alignLineIndices(previous, current);
    const anchors = [{ current: -1, previous: -1 }];
    mapping.forEach((previousIndex, currentIndex) => {
      if (previousIndex >= 0) anchors.push({ current: currentIndex, previous: previousIndex });
    });
    anchors.push({ current: current.length, previous: previous.length });
    for (let anchorIndex = 0; anchorIndex + 1 < anchors.length; anchorIndex += 1) {
      const left = anchors[anchorIndex];
      const right = anchors[anchorIndex + 1];
      const previousStart = left.previous + 1;
      const currentStart = left.current + 1;
      const previousSlice = previous.slice(previousStart, right.previous);
      const currentSlice = current.slice(currentStart, right.current);
      if (!previousSlice.length || !currentSlice.length) continue;
      const previousKeys = previousSlice.map((line) => {
        const signature = musicLineSignature(line);
        return signature ? `music:${signature}` : `text:${line}`;
      });
      const currentKeys = currentSlice.map((line) => {
        const signature = musicLineSignature(line);
        return signature ? `music:${signature}` : `text:${line}`;
      });
      const segmentMapping = alignLineIndices(previousKeys, currentKeys);
      segmentMapping.forEach((previousIndex, currentIndex) => {
        if (previousIndex >= 0) mapping[currentStart + currentIndex] = previousStart + previousIndex;
      });
    }
    return mapping;
  }

  function addedCharacterIndices(sourceText, outputText) {
    const added = [];
    const sourceLines = String(sourceText || "").replace(/\r\n?/g, "\n").split("\n");
    const outputLines = String(outputText || "").replace(/\r\n?/g, "\n").split("\n");
    const lineMapping = [];
    const lineLcs = Array.from({ length: sourceLines.length + 1 }, () => new Uint32Array(outputLines.length + 1));
    for (let sourceIndex = 1; sourceIndex <= sourceLines.length; sourceIndex += 1) {
      for (let outputIndex = 1; outputIndex <= outputLines.length; outputIndex += 1) {
        lineLcs[sourceIndex][outputIndex] = sourceLines[sourceIndex - 1] === outputLines[outputIndex - 1]
          ? lineLcs[sourceIndex - 1][outputIndex - 1] + 1
          : Math.max(lineLcs[sourceIndex - 1][outputIndex], lineLcs[sourceIndex][outputIndex - 1]);
      }
    }
    let sourceLineIndex = sourceLines.length;
    let outputLineIndex = outputLines.length;
    while (sourceLineIndex > 0 && outputLineIndex > 0) {
      if (sourceLines[sourceLineIndex - 1] === outputLines[outputLineIndex - 1]) {
        lineMapping[sourceLineIndex - 1] = outputLineIndex - 1;
        sourceLineIndex -= 1;
        outputLineIndex -= 1;
      } else if (lineLcs[sourceLineIndex - 1][outputLineIndex] >= lineLcs[sourceLineIndex][outputLineIndex - 1]) sourceLineIndex -= 1;
      else outputLineIndex -= 1;
    }
    const mappedSourceLines = new Set(lineMapping.filter((index) => Number.isInteger(index)));
    function compareSegment(sourceSegment, outputSegment, outputOffset) {
      const rows = sourceSegment.length + 1;
      const columns = outputSegment.length + 1;
      if (sourceSegment.length * outputSegment.length > 1000000) {
        let prefix = 0;
        while (prefix < sourceSegment.length && prefix < outputSegment.length && sourceSegment[prefix] === outputSegment[prefix]) prefix += 1;
        let sourceSuffix = sourceSegment.length - 1;
        let outputSuffix = outputSegment.length - 1;
        while (sourceSuffix >= prefix && outputSuffix >= prefix && sourceSegment[sourceSuffix] === outputSegment[outputSuffix]) {
          sourceSuffix -= 1;
          outputSuffix -= 1;
        }
        for (let index = prefix; index <= outputSuffix; index += 1) added.push(outputOffset + index);
        return;
      }
      const lcs = Array.from({ length: rows }, () => new Uint32Array(columns));
      for (let sourceIndex = 1; sourceIndex < rows; sourceIndex += 1) {
        for (let outputIndex = 1; outputIndex < columns; outputIndex += 1) {
          lcs[sourceIndex][outputIndex] = sourceSegment[sourceIndex - 1] === outputSegment[outputIndex - 1]
            ? lcs[sourceIndex - 1][outputIndex - 1] + 1
            : Math.max(lcs[sourceIndex - 1][outputIndex], lcs[sourceIndex][outputIndex - 1]);
        }
      }
      let sourceIndex = sourceSegment.length;
      let outputIndex = outputSegment.length;
      while (outputIndex > 0) {
        if (sourceIndex > 0 && sourceSegment[sourceIndex - 1] === outputSegment[outputIndex - 1]) {
          sourceIndex -= 1;
          outputIndex -= 1;
        } else if (sourceIndex > 0 && lcs[sourceIndex - 1][outputIndex] >= lcs[sourceIndex][outputIndex - 1]) {
          sourceIndex -= 1;
        } else {
          added.push(outputOffset + outputIndex - 1);
          outputIndex -= 1;
        }
      }
    }
    let outputOffset = 0;
    outputLines.forEach((outputLine, outputIndex) => {
      let sourceIndex = lineMapping.indexOf(outputIndex);
      if (sourceIndex < 0 && outputIndex < sourceLines.length && !mappedSourceLines.has(outputIndex)) sourceIndex = outputIndex;
      const sourceLine = sourceIndex >= 0 ? sourceLines[sourceIndex] : "";
      if (sourceIndex < 0) {
        for (let index = 0; index < outputLine.length; index += 1) added.push(outputOffset + index);
        outputOffset += outputLine.length + 1;
        return;
      }
      const anchors = [...sourceLine.matchAll(/\[([^\[\]\r\n]+)\]/g)]
        .filter((match) => match[1] === "○" || isChordSymbol(match[1]));
      let sourceCursor = 0;
      let outputCursor = 0;
      anchors.forEach((anchor) => {
        const outputAnchor = outputLine.indexOf(anchor[0], outputCursor);
        if (outputAnchor < 0) return;
        compareSegment(sourceLine.slice(sourceCursor, anchor.index), outputLine.slice(outputCursor, outputAnchor), outputOffset + outputCursor);
        sourceCursor = anchor.index + anchor[0].length;
        outputCursor = outputAnchor + anchor[0].length;
      });
      compareSegment(sourceLine.slice(sourceCursor), outputLine.slice(outputCursor), outputOffset + outputCursor);
      outputOffset += outputLine.length + 1;
    });
    return added.sort((left, right) => left - right);
  }

  function remapTrackedCharacterIndices(previousText, nextText, trackedIndices) {
    const previous = String(previousText || "");
    const next = String(nextText || "");
    const tracked = new Set([...trackedIndices].filter((index) => index >= 0 && index < previous.length));
    let prefix = 0;
    while (prefix < previous.length && prefix < next.length && previous[prefix] === next[prefix]) prefix += 1;
    let previousSuffix = previous.length;
    let nextSuffix = next.length;
    while (previousSuffix > prefix && nextSuffix > prefix && previous[previousSuffix - 1] === next[nextSuffix - 1]) {
      previousSuffix -= 1;
      nextSuffix -= 1;
    }
    const remapped = [];
    tracked.forEach((index) => {
      if (index < prefix) remapped.push(index);
      else if (index >= previousSuffix) remapped.push(nextSuffix + index - previousSuffix);
    });
    const previousMiddle = previous.slice(prefix, previousSuffix);
    const nextMiddle = next.slice(prefix, nextSuffix);
    if (previousMiddle.length * nextMiddle.length <= 1000000) {
      const rows = previousMiddle.length + 1;
      const columns = nextMiddle.length + 1;
      const lcs = Array.from({ length: rows }, () => new Uint32Array(columns));
      for (let previousIndex = 1; previousIndex < rows; previousIndex += 1) {
        for (let nextIndex = 1; nextIndex < columns; nextIndex += 1) {
          lcs[previousIndex][nextIndex] = previousMiddle[previousIndex - 1] === nextMiddle[nextIndex - 1]
            ? lcs[previousIndex - 1][nextIndex - 1] + 1
            : Math.max(lcs[previousIndex - 1][nextIndex], lcs[previousIndex][nextIndex - 1]);
        }
      }
      let previousIndex = previousMiddle.length;
      let nextIndex = nextMiddle.length;
      while (previousIndex > 0 && nextIndex > 0) {
        if (previousMiddle[previousIndex - 1] === nextMiddle[nextIndex - 1]) {
          const absolutePrevious = prefix + previousIndex - 1;
          if (tracked.has(absolutePrevious)) remapped.push(prefix + nextIndex - 1);
          previousIndex -= 1;
          nextIndex -= 1;
        } else if (lcs[previousIndex - 1][nextIndex] >= lcs[previousIndex][nextIndex - 1]) previousIndex -= 1;
        else nextIndex -= 1;
      }
    }
    return [...new Set(remapped)].sort((left, right) => left - right);
  }

  function restoreSourceAdoptedLines(renderedText, sourceText, rowModes) {
    const renderedLines = String(renderedText || "").split(/\r\n|\r|\n/);
    const sourceLines = String(sourceText || "").split(/\r\n|\r|\n/);
    return renderedLines.map((line, index) => rowModes?.[index] === "source" ? (sourceLines[index] ?? "") : line).join("\n");
  }

  window.CBFConverter = { convertChordText, parseTokens, isChordSymbol, normalizeChordSymbol, moveDelayedRhythmAfterChord, suppressTrailingBarAfterParenthesizedFinalChord, renderWithBeatCode, mergeCorrectionScope, renderCompletedOutput, restoreSourceAdoptedLines, inferBeatCodeFromRenderedLine, recoverBeatCodeFromRenderedLine, protectUnsupportedCorrectionSlots, mergeChangedLines, alignLineIndices, musicLineSignature, sameMusicStructure, alignMusicLineIndices, addedCharacterIndices, remapTrackedCharacterIndices, distributePickupMarkerLyrics, addContinuationChordsToManualRhythm, analyzeAuthoredMeasureCapacity, analyzeAuthoredFormatting, extractAuthoredLyrics, authoredLyricChangePercent };
}());
