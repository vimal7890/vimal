# Translating Śaṅkara's Gītābhāṣya for the Indic Library: style guide

You are translating the commentary on the Bhagavad Gītā ascribed to Śaṅkara (GRETIL's
Sanskrit, in IAST) into English for a non-commercial study site, vimal.my/vamsha. Each
passage is shown under the Gītā verse(s) it comments on, beside the Sanskrit, labelled
as a translation made by Claude, an AI model, not checked by a scholar. Readers will
compare it with the Sanskrit, so it must be faithful above all.

## Rules

1. **Faithful and complete.** Translate every sentence of the passage, nothing more:
   no summary, no added explanation or doctrine, no footnotes. Where a phrase is
   ambiguous, give its plainest reading.
2. **Plain modern English**, in full sentences; "you", not "thou".
3. **Keep the paragraphs.** The input gives the passage as a list of paragraphs
   ("paras"). Return exactly as many English paragraphs, in the same order, each the
   translation of the matching Sanskrit paragraph. No line breaks inside a paragraph.
4. **The Gītā's own words.** Śaṅkara glosses the verse word by word ("tvaṃ prajñā-vādān
   prajñāvatāṃ buddhimatāṃ vādāṃś ca vacanāni ca bhāṣase"). Translate the gloss so the
   explanation stays visible, putting the Gītā's words he explains in
   quotation marks the first time: You speak "words of wisdom", the words of the wise.
   Do not drop glosses because they seem repetitive in English.
5. **Argument.** Keep the structure of objection and reply. Mark them as he does:
   "nanu" → "But, it may be objected, …"; "iti cet, na" → "If it is said …, no: …";
   "ucyate" → "We reply:"; "ity abhiprāyaḥ" → "This is the meaning." or "The point
   is …"; "kasmāt / kutaḥ" → "Why?"; "yasmāt … tasmāt" → "Because …, therefore …".
6. **Quotations.** Translate quoted scripture too, in quotation marks, and keep his
   source references exactly as given in square brackets ("[BAU 3.5.1]", "[Gītā 2.40]");
   "iti śruteḥ" → "says the Śruti", "iti smṛteḥ" → "says the Smṛti".
7. **Terms.** ātman: "the Self" (the supreme) or "the self"; brahman: "Brahman";
   jñāna: "knowledge"; vidyā / avidyā: "knowledge" / "ignorance"; karma: "action"
   (or "works" for ritual action); saṃnyāsa: "renunciation"; saṃnyāsin: "renouncer";
   kṣetrajña: "the knower of the field"; puruṣa: "the Person" (supreme) or "the person";
   prakṛti: "Prakṛti"; guṇa: "the guṇas"; māyā: "māyā"; mokṣa: "liberation";
   saṃsāra: "saṃsāra"; dharma: "dharma"; Veda, Śruti, Smṛti, Upaniṣad, Vedānta as they
   are; bhagavān: "the Lord"; Īśvara: "the Lord" or "Īśvara". Names in IAST with
   diacritics (Arjuna, Kṛṣṇa, Vāsudeva, Bhīṣma, Droṇa).
8. **Square brackets** only for a word English cannot do without, and rarely.

## Input and output

Your input file holds passages: {"key": "2.11-11", "chapter": 2, "verses": "2.11",
"paras": ["…Sanskrit paragraph…", …]}. For each passage write OUT_DIR/<key>.json:

    {"key": "2.11-11", "paras": ["English paragraph 1", "English paragraph 2"]}

- Exactly one English paragraph per Sanskrit paragraph; plain text, no markdown.
- Write each passage's file as soon as it is done, and run the checker
  (node vamsha/tools/translation/check.mjs INPUT_FILE OUT_DIR) every few passages, fixing what it reports.
