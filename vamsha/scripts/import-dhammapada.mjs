#!/usr/bin/env node
// Import SuttaCentral's Pali root text from sc-data revision
// c36ef7d039acb7ec7b17ad0c0293b5a7755817c5.
// Input: the 26 JSON files in sc_bilara_data/root/pli/ms/sutta/kn/dhp/
// (https://github.com/suttacentral/sc-data/tree/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/sc_bilara_data/root/pli/ms/sutta/kn/dhp).
//
// With a second directory, the 26 files of sc_bilara_data/translation/en/sujato/
// sutta/kn/dhp/ at the same revision, it also writes en.json: Bhikkhu Sujato's
// English translation (CC0), which is divided into the same segments, so each
// line of it stands for the same line of Pali.
//
//   node vamsha/scripts/import-dhammapada.mjs ROOT_DIR [TRANSLATION_DIR]
//
// The source repeats verse 416 under two story headings; the identical second
// copy is omitted. Story headings are not canonical text. Vagga colophons and
// the recitation marker and final unnumbered uddana are retained separately.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_DIR = process.argv[2];
const OUTPUT = path.join(ROOT, "data/dhammapada/text.json");
const SOURCE_REVISION = "c36ef7d039acb7ec7b17ad0c0293b5a7755817c5";
const SOURCE_FILES = 26;
const SOURCE_VERSES = 423;

const EXPECTED_HEADINGS = [
  [1, "Yamakavagga"],
  [21, "Appamādavagga"],
  [33, "Cittavagga"],
  [44, "Pupphavagga"],
  [60, "Bālavagga"],
  [76, "Paṇḍitavagga"],
  [90, "Arahantavagga"],
  [100, "Sahassavagga"],
  [116, "Pāpavagga"],
  [129, "Daṇḍavagga"],
  [146, "Jarāvagga"],
  [157, "Attavagga"],
  [167, "Lokavagga"],
  [179, "Buddhavagga"],
  [197, "Sukhavagga"],
  [209, "Piyavagga"],
  [221, "Kodhavagga"],
  [235, "Malavagga"],
  [256, "Dhammaṭṭhavagga"],
  [273, "Maggavagga"],
  [290, "Pakiṇṇakavagga"],
  [306, "Nirayavagga"],
  [320, "Nāgavagga"],
  [334, "Taṇhāvagga"],
  [360, "Bhikkhuvagga"],
  [383, "Brāhmaṇavagga"],
];

function fail(message) {
  console.error(`Dhammapada import failed: ${message}`);
  process.exit(1);
}

if (!SOURCE_DIR) {
  fail("pass the directory containing the 26 SuttaCentral root JSON files");
}

const input = path.resolve(SOURCE_DIR);
if (!fs.existsSync(input) || !fs.statSync(input).isDirectory()) {
  fail(`source directory not found: ${input}`);
}

const files = fs.readdirSync(input).filter((name) => name.endsWith(".json")).sort();
if (files.length !== SOURCE_FILES) {
  fail(`expected ${SOURCE_FILES} JSON source files, found ${files.length}`);
}

const verses = new Map();
for (const filename of files) {
  if (!/^dhp\d+-\d+_root-pli-ms\.json$/.test(filename)) {
    fail(`unexpected JSON source filename: ${filename}`);
  }
  const parsed = JSON.parse(fs.readFileSync(path.join(input, filename), "utf8"));
  for (const [sourceRef, rawText] of Object.entries(parsed)) {
    const match = /^dhp(\d+):(\d+(?:\.\d+)?)$/.exec(sourceRef);
    if (!match || typeof rawText !== "string" || !rawText.trim()) {
      fail(`invalid source entry in ${filename}: ${sourceRef}`);
    }

    const number = Number(match[1]);
    const part = match[2];
    const [mainPart, subPart] = part.split(".").map(Number);
    if (number < 1 || number > SOURCE_VERSES) {
      fail(`unexpected verse number in source reference ${sourceRef}`);
    }
    if (!verses.has(number)) {
      verses.set(number, { metadata: new Map(), segments: [] });
    }
    const verse = verses.get(number);
    const isMetadata = mainPart === 0 || subPart === 0;
    if (isMetadata) {
      if (verse.metadata.has(part)) {
        fail(`duplicate metadata source reference ${sourceRef}`);
      }
      verse.metadata.set(part, rawText.trim());
    } else {
      if (verse.segments.some((segment) => segment.ref === sourceRef)) {
        fail(`duplicate source reference ${sourceRef}`);
      }
      verse.segments.push({
        ref: sourceRef,
        order: mainPart + (subPart ?? 0) / 10,
        text: rawText.trim(),
      });
    }
  }
}

if (verses.size !== SOURCE_VERSES) {
  fail(`expected ${SOURCE_VERSES} numbered verses, found ${verses.size}`);
}
for (let number = 1; number <= SOURCE_VERSES; number++) {
  if (!verses.has(number)) fail(`missing numbered verse ${number}`);
}

for (const [number, verse] of verses) {
  for (const key of ["0.1", "0.2"]) {
    const value = verse.metadata.get(key);
    if (value && value !== (key === "0.1" ? "Khuddakanikāya" : "Dhammapada")) {
      fail(`unexpected ${key} metadata at verse ${number}: ${value}`);
    }
  }
  verse.segments.sort((a, b) => a.order - b.order);
  const parts = verse.segments.map((segment) => segment.ref.split(":")[1]);
  const expectedParts = number === 416
    ? ["1", "2", "3", "4", "5.1", "6", "7", "8"]
    : Array.from({ length: parts.length }, (_, index) => String(index + 1));
  if (JSON.stringify(parts) !== JSON.stringify(expectedParts)) {
    fail(`source segment numbering has a gap, duplicate or unexpected entry at verse ${number}`);
  }
}

const actualHeadings = [...verses.entries()]
  .filter(([, verse]) => verse.metadata.has("0.3"))
  .map(([number, verse]) => [number, verse.metadata.get("0.3")])
  .sort((a, b) => a[0] - b[0]);
if (JSON.stringify(actualHeadings) !== JSON.stringify(EXPECTED_HEADINGS)) {
  fail(`vagga headings or boundaries differ from the expected 26 source headings`);
}

const vaggaBounds = EXPECTED_HEADINGS.map(([start, name], index) => ({
  start,
  end: (EXPECTED_HEADINGS[index + 1]?.[0] ?? SOURCE_VERSES + 1) - 1,
  name,
}));

function normalizeForDuplicateCheck(text) {
  return text.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}]/gu, "");
}

const outputVaggas = [];
for (const [vaggaIndex, bounds] of vaggaBounds.entries()) {
  const vagga = {
    n: vaggaIndex + 1,
    name: bounds.name,
    start: bounds.start,
    end: bounds.end,
    verses: [],
  };

  for (let number = bounds.start; number <= bounds.end; number++) {
    const sourceVerse = verses.get(number);
    let segments = [...sourceVerse.segments];
    let omittedDuplicates;
    const isLastVerse = number === SOURCE_VERSES;
    const endMatter = isLastVerse
      ? sourceVerse.segments.filter((segment) => Number(segment.ref.split(":")[1]) >= 8)
      : [];
    if (isLastVerse) {
      segments = segments.filter((segment) => Number(segment.ref.split(":")[1]) < 8);
    }

    if (number === 416) {
      const firstCopy = segments.filter((segment) => /^[1-4]$/.test(segment.ref.split(":")[1]));
      const repeatedCopy = segments.filter((segment) => /^(?:5\.1|[6-8])$/.test(segment.ref.split(":")[1]));
      if (
        sourceVerse.metadata.get("5.0") !== "Jotikattheravatthu" ||
        firstCopy.length !== 4 ||
        repeatedCopy.length !== 4 ||
        firstCopy.some((segment, index) =>
          normalizeForDuplicateCheck(segment.text) !== normalizeForDuplicateCheck(repeatedCopy[index].text)
        )
      ) {
        fail("the duplicated source text at verse 416 no longer matches the documented source pattern");
      }
      omittedDuplicates = {
        story: "Jotikattheravatthu",
        sourceRefs: repeatedCopy.map((segment) => segment.ref),
      };
      segments = firstCopy;
    }

    const colophons = segments.filter((segment) => /vaggo\b/i.test(segment.text));
    if (colophons.length) {
      if (number !== bounds.end || colophons.length !== 1) {
        fail(`unexpected vagga colophon placement at verse ${number}`);
      }
      const colophonIndex = segments.indexOf(colophons[0]);
      const trailing = segments.slice(colophonIndex + 1);
      if (trailing.length) {
        if (
          number !== 196 ||
          trailing.length !== 1 ||
          trailing[0].text !== "Paṭhamabhāṇavāraṁ."
        ) {
          fail(`unexpected source material after the vagga colophon at verse ${number}`);
        }
        vagga.sourceNotes = trailing.map(({ ref, text }) => ({ sourceRef: ref, text }));
      }
      vagga.colophon = {
        text: colophons[0].text,
        sourceRef: colophons[0].ref,
      };
      segments = segments.slice(0, colophonIndex);
    }
    if (number === bounds.end && !vagga.colophon) {
      fail(`missing vagga colophon at verse ${number}`);
    }

    if (isLastVerse) {
      const expectedEndMatterRefs = Array.from({ length: 50 }, (_, index) => `dhp423:${index + 8}`);
      if (
        endMatter.length !== expectedEndMatterRefs.length ||
        endMatter.some((segment, index) => segment.ref !== expectedEndMatterRefs[index])
      ) {
        fail("the final unnumbered uddāna differs from the expected source sequence");
      }
      vagga.endMatter = endMatter.map(({ ref, text }) => ({ sourceRef: ref, text }));
    }

    const refs = new Set(segments.map((segment) => segment.ref));
    if (number === 416 && omittedDuplicates) {
      for (const ref of omittedDuplicates.sourceRefs) refs.add(ref);
    }
    if (vagga.colophon) refs.add(vagga.colophon.sourceRef);
    if (number === bounds.end) {
      for (const note of vagga.sourceNotes ?? []) refs.add(note.sourceRef);
    }
    if (isLastVerse) for (const segment of endMatter) refs.add(segment.ref);
    const expectedSegmentRefs = sourceVerse.segments.map((segment) => segment.ref);
    if (expectedSegmentRefs.some((ref) => !refs.has(ref))) {
      fail(`unaccounted source segments at verse ${number}`);
    }

    const lines = [];
    const lineRefs = [];
    for (let index = 0; index < segments.length; index += 2) {
      const pair = segments.slice(index, index + 2);
      lines.push(pair.map((segment) => segment.text).join(" "));
      lineRefs.push(pair.map((segment) => segment.ref));
    }
    if (!lines.length) fail(`no canonical text found at verse ${number}`);

    const outputVerse = {
      id: `v${number}`,
      v: number,
      l: lines,
      sourceRefs: lineRefs,
    };
    if (omittedDuplicates) outputVerse.omittedDuplicate = omittedDuplicates;
    vagga.verses.push(outputVerse);
  }
  outputVaggas.push(vagga);
}

const output = {
  _about: {
    source: "SuttaCentral sc-data, Pali root text, ms edition",
    sourceRevision: SOURCE_REVISION,
    sourcePath: "sc_bilara_data/root/pli/ms/sutta/kn/dhp/",
    sourceFiles: SOURCE_FILES,
    license: "SuttaCentral states that original Pali texts are public domain.",
    licenseUrl: "https://suttacentral.net/licensing?lang=en",
    verses: SOURCE_VERSES,
    vaggas: outputVaggas.length,
    editorialNotes: [
      "Story headings are source metadata and are not displayed.",
      "Verse 416 is repeated under two story headings in the source; the identical second copy is omitted.",
      "All 26 vagga colophons, the Buddhavagga recitation marker and the final unnumbered uddana are retained separately.",
    ],
  },
  vaggas: outputVaggas,
};

fs.writeFileSync(OUTPUT, `${JSON.stringify(output, null, 2)}\n`);
console.log(`Imported ${SOURCE_VERSES} verses in ${outputVaggas.length} vaggas to ${OUTPUT}`);

const EN_DIR = process.argv[3];
if (EN_DIR) {
  const enFiles = fs.readdirSync(EN_DIR).filter((name) => /^dhp\d+-\d+_translation-en-sujato\.json$/.test(name));
  if (enFiles.length !== SOURCE_FILES) fail(`expected ${SOURCE_FILES} translation files, found ${enFiles.length}`);
  const en = Object.assign({}, ...enFiles.map((name) => JSON.parse(fs.readFileSync(path.join(EN_DIR, name), "utf8"))));
  const titles = {};
  const englishVerses = {};
  for (const vagga of outputVaggas) {
    const title = /^(\d+)\. (.+)$/.exec((en[`dhp${vagga.start}:0.3`] ?? "").trim());
    if (!title || Number(title[1]) !== vagga.n) fail(`no English title for vagga ${vagga.n}`);
    titles[vagga.n] = title[2];
    for (const verse of vagga.verses) {
      // the lines are joined in the same pairs as the Pali
      englishVerses[verse.v] = verse.sourceRefs.map((refs) =>
        refs.map((ref) => {
          if (typeof en[ref] !== "string") fail(`the translation has no segment ${ref}`);
          return en[ref].trim();
        }).filter(Boolean).join(" ")
      ).filter(Boolean);
      if (!englishVerses[verse.v].length) fail(`no English for verse ${verse.v}`);
    }
  }
  fs.writeFileSync(path.join(ROOT, "data/dhammapada/en.json"), `${JSON.stringify({
    _about: {
      source: "SuttaCentral sc-data, English translation by Bhikkhu Sujato",
      sourceRevision: SOURCE_REVISION,
      sourcePath: "sc_bilara_data/translation/en/sujato/sutta/kn/dhp/",
      license: "CC0 1.0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    },
    titles,
    verses: englishVerses,
  }, null, 1)}\n`);
  console.log(`Imported the English of ${Object.keys(englishVerses).length} verses`);
}
