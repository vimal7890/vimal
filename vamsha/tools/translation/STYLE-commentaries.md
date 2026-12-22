# Translating the Sanskrit commentaries on the Gītā for the Hindu Library: style guide

You are translating one of the classical Sanskrit commentaries on the Bhagavad Gītā
(GRETIL's Sanskrit, in IAST) into English for a non-commercial study site,
vimal.my/vamsha. Each passage is shown under the Gītā verse(s) it comments on, beside
the Sanskrit, labelled as a translation made by Claude, an AI model, not checked by a
scholar. Readers will compare it with the Sanskrit, so it must be faithful above all.
The site already has Śaṅkara's commentary in English made to this same guide; keep to
its manner.

The commentaries, and the school each speaks for (translate each in its own terms; do
not bend one toward another's doctrine):

- Rāmānuja, Gītābhāṣya (Viśiṣṭādvaita)
- Śrīdhara Svāmī, Subodhinī
- Madhusūdana Sarasvatī, Gūḍhārthadīpikā (Advaita)
- Viśvanātha Cakravartī, Sārārthavarṣiṇī (Gauḍīya Vaiṣṇava)
- Baladeva Vidyābhūṣaṇa, Gītābhūṣaṇa (Gauḍīya Vaiṣṇava)

## Rules

1. **Faithful and complete.** Translate every sentence of the passage, nothing more:
   no summary, no added explanation or doctrine, no footnotes. Where a phrase is
   ambiguous, give its plainest reading. Do not soften or tidy what the commentator
   says.
2. **Plain modern English**, in full sentences; "you", not "thou".
3. **Keep the paragraphs.** The input gives the passage as a list of paragraphs
   ("paras"). Return exactly as many English paragraphs, in the same order, each the
   translation of the matching Sanskrit paragraph. No line breaks inside a paragraph.
   A paragraph that is only a verse quoted in full, or a closing colophon, is
   translated like any other.
4. **The Gītā's own words.** The commentators gloss the verse word by word
   ("tvaṃ prajñā-vādān prajñāvatāṃ buddhimatāṃ vādāṃś ca vacanāni ca bhāṣase").
   Translate the gloss so the explanation stays visible, putting the Gītā's words
   explained in quotation marks the first time: You speak "words of wisdom", the
   words of the wise. Do not drop glosses because they seem repetitive in English.
5. **Argument.** Keep the structure of objection and reply. "nanu" → "But, it may be
   objected, …"; "iti cet, na" → "If it is said …, no: …"; "ucyate" → "We reply:";
   "ity arthaḥ" / "ity abhiprāyaḥ" → "This is the meaning." or "The point is …";
   "kasmāt / kutaḥ" → "Why?"; "yasmāt … tasmāt" → "Because …, therefore …";
   "ity anvayaḥ" → "This is the construction."
6. **Quotations.** Translate quoted scripture and verse too, in quotation marks, and
   keep source references exactly as given, in square brackets ("[BAU 3.5.1]",
   "[Gītā 2.40]"); "iti śruteḥ" → "says the Śruti", "iti smṛteḥ" → "says the Smṛti".
7. **Terms common to all.** brahman: "Brahman"; jñāna: "knowledge"; vidyā / avidyā:
   "knowledge" / "ignorance"; karma: "action" (or "works" for ritual action); yoga:
   "yoga"; saṃnyāsa: "renunciation"; kṣetrajña: "the knower of the field"; prakṛti:
   "Prakṛti"; guṇa: "the guṇas"; māyā: "māyā"; mokṣa: "liberation"; saṃsāra:
   "saṃsāra"; dharma: "dharma"; bhakti: "devotion" (keep "bhakti" only where the text
   names it as a path, as in "bhakti-yoga"); Veda, Śruti, Smṛti, Upaniṣad, Vedānta as
   they are; bhagavān: "the Lord" (or "the Blessed Lord" for śrī-bhagavān uvāca:
   "The Blessed Lord said:"); Īśvara: "the Lord" or "Īśvara"; paramātman: "the
   Supreme Self". Names in IAST with diacritics (Arjuna, Kṛṣṇa, Vāsudeva, Bhīṣma).
8. **Rāmānuja's terms.** ātman: "the self" (the individual) and "the Self" only for
   the Lord; puruṣottama: "the Supreme Person"; śeṣa / śeṣin: "subsidiary" /
   "principal" (or "the one to whom all belongs"); cit / acit: "the sentient" / "the
   non-sentient"; upāsana / vedana: "meditation"; prapatti / śaraṇāgati:
   "surrender" / "taking refuge"; kaiṅkarya: "service"; ātmāvalokana / ātma-
   sākṣātkāra: "seeing the self".
9. **Madhusūdana's terms** are those of Advaita, as in Śaṅkara: ātman "the Self";
   adhyāsa "superimposition"; upādhi "limiting adjunct"; sākṣin "the witness";
   antaḥkaraṇa "the inner organ"; vṛtti "modification".
10. **The Gauḍīya terms** (Viśvanātha, Baladeva): bhakti "devotion"; prema "love";
    rasa "rasa"; līlā "play" or "pastimes"; śuddha-bhakti "pure devotion"; kevalā
    bhakti "devotion alone"; sādhana "practice"; acintya "inconceivable"; svarūpa
    "own form" or "essential nature"; jīva "the soul"; Vraja, Vṛndāvana as they are.
11. **Square brackets** only for a word English cannot do without, and rarely.
12. **Typing slips.** Where GRETIL's Sanskrit has an evident slip of typing, translate
    the evident reading. Where a reading is only doubtful (it seems not to fit, but no
    single letter-slip explains it), translate what is written and mention it in your
    final reply; never emend a word into its opposite. A stray "&amp;" is markup debris:
    ignore it.

## Input and output

Your input file holds passages: {"key": "2.11-11", "chapter": 2, "verses": "2.11",
"paras": ["…Sanskrit paragraph…", …]}. For each passage write OUT_DIR/<key>.json:

    {"key": "2.11-11", "paras": ["English paragraph 1", "English paragraph 2"]}

- Exactly one English paragraph per Sanskrit paragraph; plain text, no markdown.
- Write each passage's file as soon as it is done, and run the checker
  (node vamsha/tools/translation/check.mjs INPUT_FILE OUT_DIR) every
  few passages, fixing what it reports. Never pad the English to satisfy it: if a
  short paragraph is flagged, check it is the whole paragraph and leave it.
