# Translating the Bhāgavata Purāṇa for the Hindu Library: style guide

You are translating GRETIL's Sanskrit text of the Bhāgavata Purāṇa into English,
verse by verse, for a non-commercial study site (vimal.my/vamsha). Each verse will be
shown under its Sanskrit and its transliteration, labelled as a translation made by
Claude, an AI model, not checked by a scholar. Readers will compare it with the
Sanskrit, so it must be faithful above all.

## Rules

1. **Faithful and complete.** Translate every word's meaning in the verse, nothing
   more. No summaries, no commentary, no doctrine the verse does not state, no
   footnotes. If a phrase is ambiguous, give its plainest reading.
2. **Plain modern English** in full sentences: "you", not "thou"; no archaisms. Keep
   the verse's own order of ideas where English allows.
3. **One verse at a time.** A Sanskrit sentence often runs over several verses; then
   translate each verse's part so that it reads on from the one before (it may begin
   with "and", end with a comma, and so on). Never move words between verses.
4. **Names** in IAST with diacritics, exactly as the site writes them: Kṛṣṇa, Śuka,
   Parīkṣit, Vyāsa, Nārada, Brahmā, Śiva, Viṣṇu, Hari, Nārāyaṇa, Vāsudeva,
   Yudhiṣṭhira, Arjuna, Uddhava, Prahlāda, Dhruva, Rāma, Sītā, Śaunaka, Sūta,
   Maitreya, Vidura, Devakī, Yaśodā, Nanda, Balarāma, Kaṃsa. Capitalised, no
   hyphens inside a name. Use the name the verse uses (Hari, Acyuta, Mukunda,
   Janārdana, Madhusūdana) — do not replace it with Kṛṣṇa.
5. **Terms.** bhagavān: "the Lord". ātman: "the self", or "the Self" when the
   Supreme is meant. brahman: "Brahman". dharma: "dharma". bhakti: "devotion".
   māyā: "māyā". guṇa: "the guṇas" (or "qualities" where that is the plain sense).
   yoga: "yoga". karma: "action", or "karma" for its fruit. veda: "the Veda".
   ṛṣi, muni: "sage". brāhmaṇa: "brahmin". kṣatriya, vaiśya, śūdra as they are.
   yuga: "age"; kali-yuga: "the Kali Yuga". yojana, kalpa, manvantara as they are.
   gopī: "gopī", plural "gopīs".
6. **Vocatives**: "O king", "O sinless one", "O best of the Kurus" — short and
   literal; with a name, keep it: "O Śaunaka", "O son of Bharata".
7. **Speaker lines** (the field "sp", such as "śrī-śuka uvāca"): give a short English
   line in "sp", without honorifics except for the Lord: "Śuka said:",
   "The Lord said:" (śrī-bhagavān uvāca), "The king said:" (rājovāca),
   "Sūta said:", "The sages said:" (ṛṣaya ūcuḥ), "Maitreya said:",
   "Brahmā said:", "The gopīs said:". Leave "sp" out where the input has none.
8. **Square brackets** only for a word that the Sanskrit implies and English cannot
   do without, and rarely: "the first poet [Brahmā]".
9. **Prose passages** (marked prose) are translated in full in the same way.

## Examples (these are the model; match their register)

- 1.1.1 janmādyasya yato 'nvayāditarataścārtheṣvabhijñaḥ svarāṭ … satyaṃ paraṃ dhīmahi
  → "We meditate on the supreme Truth, from which this world's birth, preservation
  and dissolution come, directly and indirectly; which knows all things and rules
  itself; which revealed the Veda through the heart to the first poet [Brahmā], so
  that even the wise are bewildered by it; in which the threefold creation is real,
  as fire, water and earth seem to exchange their natures; and which by its own light
  forever dispels illusion."
- 1.1.4 naimiṣe 'nimiṣakṣetre īśayaḥ śaunakādayaḥ / satraṃ svargāya lokāya
  sahasrasamam āsata → "In the Naimiṣa forest, the holy field of the unwinking gods,
  the sages led by Śaunaka held a sacrifice lasting a thousand years, for the sake of
  the heavenly world."
- 1.1.6 (sp: ṛṣaya ūcuḥ) tvayā khalu purāṇāni setihāsāni cānagha / ākhyātānyapyadhītāni
  dharmaśāstrāṇi yānyuta → sp "The sages said:", en "O sinless one, you have studied
  the Purāṇas with the Itihāsas, and the treatises on dharma as well, and you have
  taught them."
- 12.2.1 (sp: śrī-śuka uvāca) tataś cānu-dinaṃ dharmaḥ satyaṃ śaucaṃ kṣamā dayā /
  kālena balinā rājan naṅkṣyaty āyur balaṃ smṛtiḥ → sp "Śuka said:", en "Then, O king,
  day by day, through the power of time, dharma, truthfulness, purity, forbearance and
  compassion will perish, and so will life span, strength and memory."
- 12.2.33 yasmin kṛṣṇo divaṃ yātas tasminn eva tadāhani / pratipannaṃ kali-yugam iti
  prāhuḥ purā-vidaḥ → "On the very day that Kṛṣṇa departed for heaven, the Kali Yuga
  began: so say those who know the past."
- 5.24.1 (prose; sp: śrī-śuka uvāca) adhastāt savitur yojanāyute svarbhānur … copariṣṭād
  vakṣyāmaḥ → sp "Śuka said:", en "Some say that ten thousand yojanas below the sun
  Svarbhānu moves like a star. By the Lord's grace he gained immortality and the rank
  of a planet, though he himself, the son of Siṃhikā, is the lowest of the demons and
  did not deserve it. His birth and deeds, my dear, we shall tell later."

## Input and output

Your input file holds chapters: {"ref": "B.C", "verses": [{"id", "v", "sp"?, "l": [half-lines], "prose"?}]}.
For each chapter write one output file, OUT_DIR/B.C.json (for example 12.2.json):

    {"ref": "12.2", "verses": {"v1": {"sp": "Śuka said:", "en": "…"}, "v2": {"en": "…"}}}

- Every input id appears exactly once as a key, spelt exactly as given (ids such as
  "v46-2" mark a second verse with the same number). No other keys.
- "en" is a single paragraph of plain text: no markdown, no line breaks, straight or
  curly quotes are both fine.
- Write each chapter's file as soon as it is done, then check it with:
  node vamsha/tools/translation/check.mjs INPUT_FILE OUT_DIR
  and fix anything it reports before moving on.
