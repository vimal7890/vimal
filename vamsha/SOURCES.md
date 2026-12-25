# The sources, in full

Where the Sanskrit and the English of the Indic Library come from, what was mended in them, and
what was looked for and not used. The site's own page, [Attributions](https://vimal.my/vamsha/attributions),
has a short entry for each book, written by the build; this is the long account, which says why each
choice was made. The rule for what is here is Vimal's, of 23 December 2026: a text whose English
covers at least 95 in a hundred of its verses directly. Fifty texts that had none, or less, were taken
off that day; they and what was known of their sources are in git at `10c3dcd18`.

What holds for all of them:

- **Slips of typing in the Sanskrit** are put right where a word is plainly not a word, or not the word
  that the sentence needs, and nothing else is touched; some 12,800 in all. `data/slips.json` lists 3,643
  by verse, as the file has them and as they should be; `data/slips-upanisad.json` 4,939 in Śaṅkara's
  commentary on the Upaniṣads; `data/slips-gita.json` 3,909 in the commentaries on the Gītā; and
  `data/bhagavata/notes.json` and `data/gita/notes.json` 327 and 15 more (`"kind": "slip"`). Claude read
  the commentaries right through for them, and looked in the verses for what is no word, breaks the
  metre or goes against the English; each was then judged in its sentence. More are surely left. A
  doubtful word that may be the edition's own reading stays, and in the Gītā and the Bhāgavata has a
  note on its page.
- **Words that had dropped out** are put back where the metre, the sense and the English show what stood
  there: in the Mārkaṇḍeya 8.111 *pautra*, 8.119 *kva*, 8.173 *daṣṭaṃ*, 28.24 *dehasya*, 29.19 *ca*,
  35.45 *anvakṣam icchayā*, 74.1 *bhuvi* and the last words of 87.15; in the Devī Gītā 1.74 *śrutvā*,
  5.40 *arkapatraiś* and 8.42 *mama*; *bhūta* in Vivekacūḍāmaṇi 97; and in Vaiśeṣika Sūtra 1.1.12
  and 2.2.17. What the Bhāgavata, the Upaniṣads and Śaṅkara's commentaries had lost is from other
  copies, which are named below.
- **A final m** is written one way: ṃ before a consonant, m before a vowel and at the end of a line
  (`level()` in `scripts/slips.mjs`). The files have it now one way and now the other; only the
  Kauṣītaki Brāhmaṇa's writes m throughout, and stays so.
- **Words run together** in the files of seven works, as Devanagari writes them, are set apart in the
  transliteration: Claude divided the Mārkaṇḍeya Purāṇa, the Devī Gītā, the Ṛtusaṃhāra, the
  Vivekacūḍāmaṇi and the Sāṃkhya, Nyāya and Vaiśeṣika Sūtras by eye (`data/texts/divided/`), and the
  import checks that no letter is changed.
- **Verses that a translation lacks**, 299 in all, are in Claude's English, made from the Sanskrit and
  not checked by a scholar: `data/ours.json`. A chapter that has some says which they are. Only
  fifteen sūtras of the Kāma Sūtra have no English, by choice (see there).
- **Names** have one form throughout, with their accents, whatever the translator's spelling; the
  Ṛgveda alone keeps Griffith's, but for the long vowels.
- **Quotation marks, dashes and capitals** follow one use in every translation: a speech in double marks,
  what is quoted within it in single ones, dashes without spaces. Who speaks is said as “X said:”,
  and is taken from the Sanskrit where a translation leaves it out.
- **Every line of GRETIL's files** has been looked for in what stands here (23 December 2026), so that
  nothing but headings, colophons, opening prayers and what an edition sets outside its text is missing.

## Bhagavad Gītā

### The verses and the translation

The Sanskrit verses are as printed in Annie Besant's *The Bhagavad-Gita* (4th edition, 1922), and the first of the two English translations is hers. Both are in the public domain. The text is the transcription on [English Wikisource](https://en.wikisource.org/wiki/Bhagavad-Gita_(Besant_4th)). Two verse numbers misprinted there are corrected here (17.19 and 18.14), as is the spelling of chapter 8's title, and one evident misprint in the Sanskrit of each of fourteen verses (2.3, 2.6, 2.41, 2.64, 4.6, 6.24, 12.18, 13.33, 15.2, 15.8, 16.9, 17.11, 18.51 and 18.73), each checked against the verse in GRETIL's texts below. The first half of 1.28 (“kṛpayā parayāviṣṭo…”), which the transcription sets as a stray line in the English, is put back in its verse. Besant's footnotes are given under each verse. The transliteration has the letters of the Devanagari, with its words set apart as they are in GRETIL's files named below; some twenty lines where the readings differ were divided by hand (`data/gita/iast.json`).

The second English translation, off until it is ticked under “Show”, is A. K. Aruna's, from [his page at UpasanaYoga](https://upasanayoga.org/BhG-T.htm) (version 4.1, 2019; first printed in 2013). That page licenses it [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), and it is shared here under the same licence. He reads the Gītā as Advaita Vedānta does, and the explanations in brackets are his. The words are as he has them, with five changes. In chapter 13 his verse numbers, which begin at 13.0, are raised by one to match these pages, in his references too. The letters “BhG-T.” are left off the verses he refers to. Where he takes two to four verses in one sentence, as he does with 84 of the 701, his words are set beside the verse they translate, their order unchanged; five times (2.42–43, 5.8–9, 8.8–9, 10.4–5 and 10.12–13) the sentence crosses its two verses, and it stays whole at the first. The hyphens with which he divides Sanskrit words are left out of names and single words (“Dhṛtarāṣṭra” for his “Dhṛta-rāṣṭra”), some twenty plain misprints are put right, each on a list in the import, and “The Lord said” is supplied at 4.1, the one speaker of sixty that he leaves out. His English was read against the Sanskrit, all 701 verses, on 24 December 2026: every verse is there and in its order, and what it passes over is five single words (in 1.15, 7.9, 10.6, 10.26 and 18.69). His introductions to the chapters are not included.

### The commentaries

The six Sanskrit commentaries are e-texts from [GRETIL](https://gretil.sub.uni-goettingen.de/), the Göttingen Register of Electronic Texts in Indian Languages. They are distributed under the [Creative Commons Attribution-NonCommercial-ShareAlike 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) licence, and the reader's pages that show them are shared under the same licence.

| Commentary | GRETIL file | Input by |
|---|---|---|
| Śaṅkara, *Gītābhāṣya* (ascribed; chapters 1–17; for chapter 18 see below) | [sa_bhagavadgItA-comm](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_bhagavadgItA-comm.xml) | Gaudiya Grantha Mandira |
| Rāmānuja, *Gītābhāṣya* | [sa_rAmAnuja-bhagavadgItAbhASya](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_rAmAnuja-bhagavadgItAbhASya.xml) | Sadanori Ishitobi |
| Śrīdhara Svāmī, *Subodhinī*; Madhusūdana Sarasvatī, *Gūḍhārthadīpikā*; Viśvanātha Cakravartī, *Sārārthavarṣiṇī*; Baladeva Vidyābhūṣaṇa, *Gītābhūṣaṇa* | [sa_bhagavadgItA-4comm](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_bhagavadgItA-4comm.xml) | Gaudiya Grantha Mandira |

GRETIL's files were normalised by Reinhold Grünendahl and converted to TEI by Maximilian Mehner. GRETIL writes them in Roman transliteration; here they are converted to Devanagari mechanically. GRETIL numbers chapter 13 from “idaṃ śarīram”, which Besant counts as 13.2, so each passage is placed by matching the verse it comments on, not by its number. Two faults of encoding are mended: a Q that stands for a lost ṝ in five words of Rāmānuja's file (“pitQn” for “pitṝn”), and a garbled “Gītā” in four of Śaṅkara's references in chapter 3. In Rāmānuja's file, verse 10.12 is tagged as 1.10 (its comment is tagged correctly); it is shown under 10.12. In the file of four commentaries, two names that open a commentator's part are mistyped (“ṃadhusūdanaḥ” at 3.17 and “vīśvāṇaṭḥaḥ” at 14.19); those parts are shown under Madhusūdana and Viśvanātha, not run on into the commentary before them. In several places a verse, or the start of a comment, stands in the files as a line on its own outside the usual markup; these lines are read too, so that each comment is shown under its own verse. In the file of four commentaries, sixteen verses lack the heading that opens their group (“BhG 10.26”), one has its verse inside the heading (8.11), one its heading inside the verse (13.35), once (8.23) Viśvanātha’s part begins inside Madhusūdana’s paragraph, and where Viśvanātha quotes Madhusūdana by name (14.27, 15.18) the quotation stays in Viśvanātha’s comment; each is placed by its verse number and words, so its comments are not run on into the verse before.

The works that the commentators quote are named in full here (“Bṛhadāraṇyakopaniṣad 4.4.22” for the files' “BAU 4.4.22” or “bṛ.u.4 / 4 / 22”), since Devanagari has no way to print the abbreviations; the typists' own notes and signs are taken out, and signs that the files lost are put back. `scripts/mend.mjs` lists all of it.

Claude read all six right through in December 2026, and 3,909 slips of typing are put right (`data/slips-gita.json`: 457 in Śaṅkara's, 402 in Rāmānuja's, 532 in Śrīdhara's, 1,064 in Madhusūdana's, 531 in Viśvanātha's and 923 in Baladeva's). Śaṅkara's was then compared with [the edition of the Sringeri Maṭha](https://advaitasharada.sringeri.net/), and what the file had lost is put back from it: the whole introduction to chapter 5, and a line or more on 2.55, 2.69, 7.23, 11.21, 11.35, 13.23 and 16.1. In the other five, places where words seem to be missing are left as they are, many of them with a note.

### Śaṅkara on chapter 18

GRETIL's text of Śaṅkara's commentary stops at chapter 17 (“BhG 18 not included”). Chapter 18 is transcribed for this site from *The Works of Sri Sankaracharya*, vol. 12 (Sri Vani Vilas Press, Srirangam, 1910), which is in the public domain: pages 488 to 572 of the [Internet Archive's scan](https://archive.org/details/BhagavadGitaBhashyaAdiSankara2). The transcription was made from the page images by Claude, an AI model made by Anthropic, with the scan's own OCR only as an aid, and it has not been checked by a scholar. Each of the 78 verses as printed was compared letter by letter with the verse shown on this site; where they differ, it is the edition's reading. That copy lacks two stretches: page 563, and the end of the comment on 18.1 with verse 2 and the start of its comment (between pages 488 and 489). These are transcribed in the same way from the edition of Hari Raghunath Bhagavat (Ashtekar & Co., Poona, 1929; [Internet Archive](https://archive.org/details/iorq_gita-bhashya-of-shankara-acharya-edited-by-hari-raghunath-1929-ashtekar-co.-puna)), pages 255–256 and 296, without the catchwords that edition puts before each comment. Fifty-five evident misprints of the 1910 edition are corrected (*anātmavit* for *aṃnātmavit*, *guhyataraṃ* for *guhyanaraṃ* and the like); each is listed in `vamsha/data/gita/sankara-18.json`. As in GRETIL, the colophons are left out. It is shown in the Devanagari of the print, which keeps more of the words apart than the rest does, and also kept in Roman transliteration.

### The commentaries in English

All six commentaries are also given in a new English translation made for this site by Claude, an AI model made by Anthropic: Śaṅkara's and Rāmānuja's, each the whole of it with its introduction (Śaṅkara's chapter 18 translated from the 1910 text described above), and Śrīdhara's, Madhusūdana's, Viśvanātha's and Baladeva's, the whole of each as GRETIL has it. Each was made passage by passage from GRETIL's Sanskrit, one English paragraph for each Sanskrit one, to a written style guide and without consulting any published translation, and each is translated in its own school's terms. It has not been checked by a scholar: read it with the Sanskrit, and trust the Sanskrit where they differ. Where a word of the text is doubtful, a note under the English says what was read. As a translation of a CC BY-NC-SA text, it is shared under the same licence. On a verse's page each can be ticked under “Show”.

### What is not here, and why

The Gita Supersite of IIT Kanpur, its successor Heritage IITKanpur and Gita Online also show modern translations and commentaries, and translations of the classical commentaries. Among them:

- **Translations:** Swami Sivananda, Swami Gambhirananda, Swami Tejomayananda, Swami Ramsukhdas and others.

These belong to their authors and publishers. Those sites show them by permission, which does not extend to anyone else. So they are not reproduced here.

## Bhāgavata Purāṇa

### The Sanskrit

The text is GRETIL's e-text of the whole Purāṇa, [sa_bhAgavatapurANa](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_bhAgavatapurANa.xml). Its data entry is by Ulrich Stiehl, who contributed it to GRETIL. Reinhold Grünendahl normalised it and Maximilian Mehner converted it to TEI. It is distributed under the [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) licence, and the reader's pages are shared under the same licence. The Devanagari, and the daṇḍas of both scripts, are set mechanically.

GRETIL marks the file as under revision. Its verse numbers are kept, with these mends:

- **Wrong chapter:** a verse tagged with another chapter's number in the middle of a chapter is shown where it stands. These are 3.31.22–48 (tagged 3.32), 7.10.47, 8.7.3 and 9.11.20.

- **Split verses:** a verse split in two is shown whole. These are 5.17.17, 10.15.11 and 10.33.3.

- **Repeated half-lines:** a half-line typed twice in a row, as it is in many verses in the longer metres, is shown once.

- **Lost ṝ:** in 17 words of Books 3, 4, 5 and 9, the long ṝ of nouns like *pitṛ* and *bhrātṛ* has dropped out of GRETIL's text, leaving a hyphen (*pit-n*, *bhrāt-ṃs*). It is put back (*pitṝn*, *bhrātṝṃs*).

- **Words run together:** six of the books have their words run together, as Devanagari writes them (*manurāsīditi*). In the transliteration they are set apart by the words of the anvaya (*manur āsīd iti*: `scripts/divide.mjs`); no letter changes.

- **Speakers:** seven slips in the lines that say who speaks are put right, and three speakers typed into the line of a verse, or on to the end of the verse before (10.59.1, 11.19.28 and 11.19.33), stand above it.

- **Lost passages:** four that the file lacks are put in from other copies. Since the numbers here are the file's, 5.1.33, on the seven seas, is a second 5.1.32, and 5.3.20, the birth of Ṛṣabha, is 5.3.19; they and 5.21.19 are as [SanskritSahitya.org](https://www.sanskritsahitya.org/) has them. Where 10.89.56 should be, the file has 10.89.55 a second time; it is as [Vedabase](https://vedabase.io/en/library/sb/10/89/54-56/) has it.

Where GRETIL skips a number (3.25.33, 4.21.45, 8.7.5, 11.11.13), or gives two verses one number (4.29.46, 47, 76 and 77, and 5.26.2), the chapter says so.

### The English translation

The English is a new translation made for this site by Claude, an AI model made by Anthropic. It was made verse by verse from GRETIL's Sanskrit, to a written style guide, without consulting any published translation. It has not been checked by a scholar: read it with the Sanskrit, and trust the Sanskrit where they differ. Evident slips of typing (*īlā* for *līlā* in 1.1.18, for one) are put right in the Sanskrit too; where a word is doubtful, a note at the foot of the chapter says what the English follows. As a translation of a CC BY-NC-SA text, it is shared under the same licence. Every verse of all twelve books is translated.

### What is not here, and why

- **Dutt's translation:** the one English translation in the public domain is Manmatha Nath Dutt's prose version (Calcutta, 1895–96). It survives online only in scans with rough machine-read text: [books 1 to 6](https://archive.org/details/in.ernet.dli.2015.272582), [books 1 and 2](https://archive.org/details/proseenglishtran12dutt), and [books 7 to 9 with part of 10](https://archive.org/details/india.history.resource.40625), whose pages are bound out of order. The rest of book 10, and books 11 and 12, could not be found. It is linked rather than reproduced until a clean text can be made.

- **Other translations:** J. M. Sanyal's translation (1929–41) may still be in copyright. Those of A. C. Bhaktivedanta Swami Prabhupāda and G. V. Tagare are. None is used.

- **Commentaries:** GRETIL lists Śrīdhara Svāmī's commentary on chapters 10.29–33, but its file is no longer on GRETIL's server. No other Sanskrit commentary on the Bhāgavata with a licence that allows it here has been found yet.

## Rāmāyaṇa

### The Sanskrit

The text is GRETIL's e-text of the Rāmāyaṇa, [sa_rAmAyaNa](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_rAmAyaNa.xml): the constituted text of the Baroda critical edition (1960–75), from John Smith's Rāmāyaṇa-Page. Its data entry is by Muneo Tokunaga, its first revision by John Smith, and it was proofread by Robert Chen, Yves Codet, James L. Fitzgerald, Giulio Geymonat, Arlo Griffiths, Krešimir Krnic, Kirti Kulkarni, Christopher Minkowski, Sven Sellmer and Michael Slouber. Reinhold Grünendahl normalised it and Maximilian Mehner converted it to TEI. It is distributed under the [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) licence, and the reader's pages are shared under the same licence. The Devanagari, and the daṇḍas of both scripts, are set mechanically.

The numbering is clean: its seven kāṇḍas have 76, 111, 71, 66, 66, 116 and 100 sargas, 606 in all, and 18,761 verses, numbered without a gap or a repeat; the import stops if that ever changes. In 5.15 two lines share one line id in GRETIL's file; the reader anchors by verse, not by line id, so nothing is affected. The words are not quite so clean: 504 slips of typing are put right.

The numbering is the critical edition's, which is shorter than the vulgate. The family trees cite the Rāmāyaṇa by Ralph T. H. Griffith's book and canto, which follow the vulgate, and those citations are left as they are; the numbers differ in places.

### The English translation

The English is that of [SanskritSahitya.org](https://www.sanskritsahitya.org/), a site by Antariksh Bothale: a sentence or two for each of the 18,761 verses of this same critical edition, made with Google's Gemini 2.5 Pro. The site says of its data: “All data is available free to use on our GitHub” ([sanskritsahitya-com/data](https://github.com/sanskritsahitya-com/data)). That is a permission in words, with no licence file beside it. It is used here with this credit and will be taken down if he asks.

Claude, an AI model made by Anthropic, read all of it against the Sanskrit, and changed or remade the English of 2,703 verses: what was wrong, incomplete or unclear, and the 194 verses in which the source repeats another translation's words (that of IIT Kanpur's site, which is in copyright) or breaks off. `data/ramayana/ours.json` has them all. The spelling, the names and the words for the kinds of beings (rākṣasa, not “demon”) are brought to this library's use; `scripts/import-ramayana-en.mjs` says how. Neither the machine's translation nor the corrections have been checked by a scholar.

Until 23 December 2026 the English was Manmatha Nath Dutt's (1891–94). It translates the vulgate, which is longer and otherwise divided, in prose without verse numbers, so that it could only be laid over the critical edition's verses roughly, and 107 verses had none. It is in git at `10c3dcd18`.

### What is not here, and why

- **The public domain's translations:** Dutt's (above) and Ralph T. H. Griffith's in verse (1870–74), [The Rámáyan of Válmíki](https://www.gutenberg.org/ebooks/24869), which leaves out many cantos and most of the last book. Both are of the vulgate, and neither can be set against this text verse by verse.

- **In copyright:** Robert Goldman's and his collaborators' translation of the critical edition (Princeton, 1984–), the best there is; those of Hari Prasad Shastri, Makhan Lal Sen, N. Raghunathan, C. Rajagopalachari, Arshia Sattar and Bibek Debroy; and the verse-by-verse translation on IIT Kanpur's site. None is used.

## Harivaṃśa

### The Sanskrit

The reader uses GRETIL's [sa_harivaMza.xml](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_harivaMza.xml), its constituted text with star passages, based on Parashuram Lakshman Vaidya's *Harivaṃśa* (Bhandarkar Oriental Research Institute, Poona, 1969). The legacy header credits data entry by Atul Agarwala, J. Wayne Bass, Julie Bélanger, Peter Bisschop, Horst Brinkhaus, John Brockington, Eva De Clercq, André Couture, James Fitzgerald, Arlo Griffiths, N. Hanemann, Petteri Koskikallio, Kreshimir Krnic, Anne Mossner, Luther Obrock, François Painchaud, Utz Podzeit, Peter Schreiner, Sandra Smets, Renate Söhnen-Thieme, Christophe Vielle and Andreas Viethsen; corrections by Peter Scharf. GRETIL records that the file was converted from its earlier corpus format and says its header markup may be suboptimal. The Devanagari and IAST display are generated mechanically from this Roman text.

The legacy header labels this as text with pāda markers and points to a separate introduction on the Zürich server; that introduction and the source's editorial notes are not reproduced here.

GRETIL distributes the e-text under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), and the reader pages are shared under the same licence. GRETIL's licence statement is accompanied by a notice that the file was provided in good faith and will be removed pending resolution if a copyright claim is made. That unresolved notice is disclosed here; the reader follows the licence GRETIL publishes and does not include the edition's apparatus or introduction.

The importer checks the 118 chapters, 6,072 numbered verses, 1,633 star passages and 4,650 star-passage lines against this source version, including their order and line numbering. It corrects seven unmistakable reference slips, without changing Sanskrit: `HV_58` to 58.58 between 58.57 and 59.1; `HV_24` to 64.24 between 64.23 and 65.1; `HV_70-18` (with `n="HV_70,18"`) to 70.18 between 70.17 and 70.19; the second `HV_105.6` after 106.5 to 106.6, before 106.7; `HV_108.4` between 109.3 and 109.5 to 109.4; `HV_09.29` between 109.28 and 109.30 to 109.29; and `*HV_197.85*1201` between 107.85 and 107.86 to `*HV_107.85*1201`. Chapter 65 has no main verse 65.28; the source instead places star passage `*HV_65.28*742` within verse 65.29, and the reader preserves that numbering gap. The unusual chapter-108 IDs `xHV_108x1205.3x1205A` and `xHV_108x1259.3x1259A` are retained. The source splits `*HV_113.44cd*1512` around other star passages; its unsuffixed lead and its :1 and :2 lines remain separate and in source order. 155 slips of typing in the verses are put right; one line of a star passage in 113, “śrāvayitvā tu pā.ne”, is broken in the file and could not be made out.

### The English translation

The English is Manmatha Nath Dutt's (*A Prose English Translation of Harivamsha*, Calcutta, 1897), in the public domain, from [a modern reprint at the Internet Archive](https://archive.org/details/a-prose-english-translation-of-harivamsha) ([Project Gutenberg](https://www.gutenberg.org/ebooks/61937) has it too). The words are his; his footnotes are left out, and plain misprints are corrected, some of them the reprint’s.

He translated the vulgate, more than twice as long as the critical edition and with chapters and verses of its own. For this site his sentences were matched to the critical edition's verses by the names and words the two share, with a program and then by reading, by Claude; no scholar has gone over the match. Where a sentence of his runs over several verses they are shown together, and where he follows another reading his English differs from the Sanskrit beside it. What stands only in the vulgate, the star passages among it, is not shown in English; […] marks a place where sentences of his were left out for that reason. The opening salutation and six verses (13.50, 47.54, 63.34, 108.6, 116.16 and 118.49) have none in his book, or none that could be placed with confidence, and are in Claude's English.

## Ṛgveda

### The Sanskrit

The text is GRETIL's [Ṛgveda-Saṃhitā](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_Rgveda-edAufrecht.xml) e-text, based on Theodor Aufrecht's 1877 edition. Data entry is by Barend A. Van Nooten and Gary B. Holland; Detlef Eichler revised it, and Reinhold Grünendahl and Maximilian Mehner handled its normalization and TEI conversion. GRETIL distributes it under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/); the reader's pages are shared under the same licence. The importer keeps GRETIL's Vedic accent marks: udātta and anudātta appear in both scripts. The source has no legacyheader note; its header says apparent errors have been silently corrected. This site's importer makes no further mends. It checks all ten maṇḍalas, 1,028 sūktas and 10,552 verses for gaps, repeats and changed counts. The padapāṭha is not included.

### The English translation

The English is Ralph T. H. Griffith's, *The Hymns of the Rigveda* (second edition, Benares, 1896–97), now in the public domain (Griffith died in 1906). The transcription is [VedaWeb's](https://github.com/VedaWebProject/vedaweb-data), from the University of Cologne, which gives each of our verses its own English, under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). It was read from the page by machine and never proofread, so the whole of it was compared for this site, word by word and mark by mark, with scans of the printed volumes at the Internet Archive: 5,175 corrections in 3,893 verses, among them a dozen verses that had lost a line or gained the next verse's (`data/rigveda/en-mends.json`). It also ran his verse lines together; they are set apart again as he printed them (`en-lines.json`).

Changed throughout: the long vowels in names, which Griffith marks with a circumflex, are written ā, ī, ū; his Ṣ (as in “Aṣvins”) is written Ś; and the capitals that open each hymn are set as ordinary words. The rest of his spelling is kept (Vishṇu, Ṛishi, Purusha). He would not attempt 10.106.5–8, “in which nearly every word is a difficult riddle”; VedaWeb gives another translator's words there, by the style H. H. Wilson's after Sāyaṇa, and they are kept. Griffith gives eleven verses in Latin, or leaves them out, for their plain speaking about sex: 1.126.6–7, 1.179.3–4, 10.61.5–9 and 10.86.16–17. Those were translated for this site from the Sanskrit by Claude, an AI model made by Anthropic; they have not been checked by a scholar, several are obscure, and the pages say which they are.

## Upaniṣads

### The Sanskrit and Śaṅkara's commentary

The nine Upaniṣads are GRETIL's e-texts, each distributed under the [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) licence; the reader's pages are shared under the same licence. Reinhold Grünendahl normalised the files and Maximilian Mehner converted them to TEI.

- **Īśa, Praśna, Māṇḍūkya, Aitareya, Chāndogya and Bṛhadāraṇyaka**, each with the commentary ascribed to Śaṅkara: data entry by members of the SANSKNET project ([Īśa](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_IzopaniSad-or-IzAvAsyopaniSadkANva-recension-comm.xml), [Praśna](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_praznopaniSad-comm.xml), [Māṇḍūkya](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_mANDUkyopaniSad-comm.xml), [Aitareya](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_aitareyopaniSad-comm.xml), [Chāndogya](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_chAndogyopaniSad-comm.xml), [Bṛhadāraṇyaka](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_bRhadAraNyakopaniSadkANva-recension-comm.xml)). The Īśa and the Bṛhadāraṇyaka are in the Kāṇva recension.

- **Taittirīya**, with Śaṅkara's commentary: data entry by Ivan Andrijanić, from *Ten Principal Upaniṣads with Śaṅkarabhāṣya* (Motilal Banarsidass, 1964): [sa_taittirIyopaniSad-zaMkarabhASya](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_taittirIyopaniSad-zaMkarabhASya.xml).

- **Kaṭha**: data entry by the Vienna University Student Team, from the text in Patrick Olivelle's *The Early Upaniṣads* (1998): [sa_kathopaniSad](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_kathopaniSad.xml).

- **Śvetāśvatara**: data entry by S. H., proofread by John Manetta: [sa_zvetAzvataropaniSad](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_zvetAzvataropaniSad.xml).

GRETIL's numbering is kept, written as the Upaniṣads are usually cited (Kaṭha 1.2.3 for GRETIL's 2.3; Aitareya 2.1.4 for its 2.4). The Devanagari, and the daṇḍas of both scripts, are set mechanically. The peace chants (śānti) and the closing lines of each part (“iti …”) are not shown, nor are the editors' headings, the editors' marks left in the Bṛhadāraṇyaka (“add.”, a variant in brackets at 3.8.8) and two reference numbers typed into the Taittirīya. Gauḍapāda's kārikās on the Māṇḍūkya, which the file gives between its passages, are left out with Śaṅkara's commentary on them. Where the files are irregular:

- **Kaṭha:** thirteen verses have no number in the file. Twelve end in the refrain “etad vai tat”, set as a line of its own with the number, which is joined to the verse; the other, 1.2.15, takes the number after the verse before it.

- **Chāndogya:** five passages (3.15.5, 4.7.1, 4.7.2, 6.2.4 and 8.3.5) are given only in a second typing, numbered “//5//” after a reference outside the text; they are taken from it. Passage 4.17.10 is typed twice, once without its number; it is shown once. In 1.8.4 a word that had dropped out (*prāṇasya*, “breath”) is put back.

- **Praśna:** some words of the commentary, typed into the text of 2.9, are taken out, and the lines of 6.8 part where they should.

- **Bṛhadāraṇyaka:** the ślokas of 3.9.28 are numbered 3.9.28 (1) to (7) as in the file, which gives the seventh a second time with its last words, “tiṣṭhamānasya tadvida iti”; it is shown once, whole. A half-line repeated after 3.8.9 is shown once. What the file had lost is put back from the Sringeri edition (see below): the second half of 4.4.22, the question in 3.4.1, “ity adhidaivatam” at the end of 3.7.14 and one of the two Gautamas in the line of teachers in 2.6.3.

- **Taittirīya:** Śaṅkara's comment that begins 1.6 stands before its text in the file, and his comment on the end of 2.1 is numbered 2.1.5; both are shown with the passage they explain, as is his comment on 2.8.5, which the file has elsewhere. The last line of 1.4.2, typed twice, is given once, and 3.10.2 has its first words, “ya evaṃ veda”.

The commentary is GRETIL's, shown in Devanagari. The files were typed from poor copies, the Bṛhadāraṇyaka's above all: letters are taken for others that look like them in the script, words and whole lines are left out, and in several files one sign stands for both the avagraha and quotation marks. In December 2026 Claude read them through, and then compared them, and the Upaniṣads they explain, with [the edition of the Sringeri Maṭha](https://advaitasharada.sringeri.net/), as one would with a printed book. What the sentence settles is put right when the text is imported: 4,939 places in the commentary, listed in `data/slips-upanisad.json` as the file has them and as they should be (3,188 of them in the Bṛhadāraṇyaka), 411 in the Upaniṣads themselves (`data/slips.json`), and the letters that the Bṛhadāraṇyaka's file confuses throughout (`scripts/mend.mjs`: *ttk* for *kt*, *dv* for *ddh*). Where the edition reads otherwise and both make sense, GRETIL's reading stays.

What the files had lost of the commentary is put back from that edition: a line or more in 121 places, the longest in the introduction to the Taittirīya and in the comments on Māṇḍūkya 7, Chāndogya 2.2.1, 2.23.1, 3.6.1 and 8.7.1, and Bṛhadāraṇyaka 5.1.1, 5.2.3, 6.4.1 and 6.4.3. The edition's site reserves its rights; what is taken from it is only the words of texts many centuries old, and nothing of its own.

The marks are set by rule: a space after a comma and its like, a dash where a hyphen stood between two words, and one form for the number that closes a comment. It is the commentary tradition ascribes to Śaṅkara; whether he wrote every part of it is not settled here.

### The English translation

The English is a new translation made for this site by Claude, an AI model made by Anthropic. It was made passage by passage from GRETIL's Sanskrit, to a written style guide, without consulting any published translation. It has not been checked by a scholar: read it with the Sanskrit, and trust the Sanskrit where they differ. Words in square brackets are supplied for the sense. As a translation of a CC BY-NC-SA text, it is shared under the same licence. Śaṅkara's commentary is not translated yet.

### What is not here, and why

- **The Kena, Muṇḍaka, Kauṣītaki and Maitrī Upaniṣads:** GRETIL has them only as restricted downloads from TITUS, and the other e-texts found (sanskritdocuments.org) are offered for personal study only. They will be added when a text with a licence that allows it is found.

- **Public-domain translations:** F. Max Müller's (*Sacred Books of the East* 1, 1879, and 15, 1884; twelve Upaniṣads, without the Māṇḍūkya) and Robert Ernest Hume's *The Thirteen Principal Upanishads* (1921) are in the public domain. Neither is reproduced yet: a clean, checked text of each, set against GRETIL's numbering, still has to be made.

- **Other translations:** those of S. Radhakrishnan, Swami Nikhilananda, Swami Gambhirananda, Patrick Olivelle and others are in copyright. None is used.

## The other texts

### The Sanskrit

The texts under [All Texts](https://vimal.my/vamsha/texts/) that have no section of their own on this page come from [GRETIL](https://gretil.sub.uni-goettingen.de/), the Göttingen Register of Electronic Texts in Indian Languages, each from the file named below. GRETIL distributes them under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), and the reader's pages are shared under the same licence. GRETIL adds that its files are provided in good faith and will be removed, pending resolution, if a copyright claim is made; so will they be here.

The import takes the text and leaves out what surrounds it: headings, colophons, footnotes, lists of variants and the editors' marks. It numbers the verses as the file does and mends only what is plainly a slip of typing: a verse tagged with the wrong chapter in the middle of another, a number that breaks the run it stands in, digits and codes left inside words, and words that are no words (`data/slips.json`). Where a file skips a number, repeats one or misnumbers a verse, the chapter's page says so. The Devanagari, and the daṇḍas of both scripts, are set mechanically. Most of the files were never proofread against print, and some slips of typing will remain in them. Two books of the Baudhāyana Dharmasūtra and fourteen sūtras of the Arthaśāstra, which an earlier import had lost, are here since 23 December 2026.

#### Śruti and Vedāṅga

- **[Kauṣītaki Brāhmaṇa](https://vimal.my/vamsha/texts/kaushitaki-brahmana/)**: [sa_kauSItakibrAhmaNa](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_kauSItakibrAhmaNa.xml), data entry by Muneo Tokunaga, from E. R. Sreekrishna Sarma’s edition (Wiesbaden, 1968). The file sets a dot between words and between the parts of compounds; each is shown as a space, so compounds stand divided. English by Arthur Berriedale Keith, from [Rigveda Brahmanas (Harvard Oriental Series 25, Cambridge, Mass., 1920)](https://archive.org/details/ryfa-rigveda-brahmanas-the-aitareya-and-kausitaki-trans); in the public domain. Words in round brackets are his additions. He followed Lindner’s edition, so his section numbers and some readings differ from the Sanskrit here, and one sentence of his may cover several lines. A sentence may stand a line early or late. Thirty-seven lines have none of their own: 32 are in Claude's English, and the rest are covered by the line beside them. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Kaivalya Upaniṣad](https://vimal.my/vamsha/texts/kaivalya-upanishad/)**: [sa_kaivalyopaniSad](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_kaivalyopaniSad.xml), data entry by Jost Gippert, from a text by Anshuman Pandey, from Ramamaya Tarkaratna’s edition (Calcutta, 1872). English by A. Mahadeva Sastri, from [Minor Upanishads, vol. 1: Amritabindu and Kaivalya (Madras: Thompson, 1898)](https://archive.org/details/amritabindukaiva00mahauoft); in the public domain. Words in brackets are his additions. In verse 11 his text has “bond” where the Sanskrit here has “sin”, and his verse 24 is shorter. Taken from a scan and matched to the verses here for this site; his notes are left out.

- **[Brahmabindu Upaniṣad](https://vimal.my/vamsha/texts/brahmabindu-upanishad/)**: [sa_brahmabindUpaniSad](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_brahmabindUpaniSad.xml), data entry by Oliver Hellwig, from Ramamaya Tarkaratna’s edition (Calcutta, 1872). English by A. Mahadeva Sastri, from [Minor Upanishads, vol. 1: Amritabindu and Kaivalya (Madras: Thompson, 1898)](https://archive.org/details/amritabindukaiva00mahauoft); in the public domain. He calls it the Amṛtabindu Upaniṣad, another name for the same text. Words in brackets are his additions. Taken from a scan and matched to the verses here for this site; his notes are left out.

- **[Nādabindu Upaniṣad](https://vimal.my/vamsha/texts/nadabindu-upanishad/)**: [sa_nAdabindUpaniSad](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_nAdabindUpaniSad.xml), data entry by Oliver Hellwig, from Ramamaya Tarkaratna’s edition (Calcutta, 1872). English by K. Narayanasvami Aiyar, from [Thirty Minor Upanishads (Madras, 1914)](https://archive.org/details/thirtyminorupani00xxxxuoft); in the public domain. Words in brackets are his additions. He translated a longer version, and what follows the twenty verses here is left out. Taken from a scan and matched to the verses here for this site; his notes are left out.

#### Purāṇa

- **[Viṣṇu Purāṇa](https://vimal.my/vamsha/texts/vishnu-purana/)**: [sa_viSNupurANa-crit](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_viSNupurANa-crit.xml), data entry by Peter Schreiner, from M. M. Pathak’s critical edition (Vadodara, 1997–99). The star passages and two insertions (after 5.38.53 and 6.1.1), which the critical edition sets outside its text, and its list of variants are left out. English by Manmatha Nath Dutt, from [A Prose English Translation of Vishnupuranam (Calcutta, 1896), based on H. H. Wilson’s](https://www.gutenberg.org/ebooks/66208); in the public domain. From Project Gutenberg. He translated the text printed in his day, in prose and without verse numbers. His English was matched to the critical edition for this site, so a sentence may stand a verse early or late, most often in the genealogies of book 4, and the few passages the edition does not have are left out. One verse, 2.14.26, is in Claude's English. His footnotes are left out and plain misprints corrected.

- **[Mārkaṇḍeya Purāṇa](https://vimal.my/vamsha/texts/markandeya-purana/)**: [sa_mArkaNDeyapurANa1-93](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_mArkaNDeyapurANa1-93.xml), data entry by members of the SANSKNET project. GRETIL has chapters 1–93, through the Devī Māhātmya. In 69.53 the file has some letters garbled; they are left out and shown as …. In 89.10 it has 89.9 a second time; what should stand there is from the usual text of the Devī Māhātmya. It was typed carelessly: 1,076 slips are put right. English by F. Eden Pargiter, from [The Mārkaṇḍeya Purāṇa (Bibliotheca Indica, Calcutta: Asiatic Society, 1904)](https://archive.org/details/cu31924022991974); in the public domain. He translated the Calcutta edition of 1862. Thirteen verses here are not in it and are in Claude's English: 52.32, 74.61, 75.77, 76.58, 82.19, 83.20, 83.41, 83.42, 85.27, 85.31, 85.33, 87.20 and 91.11. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Devī Gītā](https://vimal.my/vamsha/texts/devi-gita/)**: [sa_devIgItA](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_devIgItA.xml). English by Swami Vijnanananda, from [The Srimad Devi Bhagawatam (Sacred Books of the Hindus 26, Allahabad, 1921–22)](https://archive.org/details/SrimadDeviBhagavatamEnglish); in the public domain. The e-text is by sacred-texts.com. This is chapters 31 to 40 of book 7. His translation is free and expanded, with explanations of his own worked into it, so it often says more than the Sanskrit. His separate notes are left out. Matched to the verses here for this site.

#### Dharmaśāstra

- **[Manusmṛti](https://vimal.my/vamsha/texts/manusmriti/)**: [sa_manusmRti](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_manusmRti.xml), data entry by Michio Yano and Yasuke Ikari, from the editions with Kullūka’s and Medhātithi’s commentaries. English by Georg Bühler, from [The Laws of Manu (Sacred Books of the East 25, Oxford, 1886)](https://archive.org/details/lawsofmanu00manuuoft); in the public domain. Words in round brackets are his additions. Four extra verses here, 7.87, 7.207, 7.208 and 7.209 marked m, are not in his text and are in Claude's English. Where the file gives two readings of a word, the first is taken. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Yājñavalkya Smṛti](https://vimal.my/vamsha/texts/yajnavalkya-smriti/)**: [sa_yAjJavalkyasmRti](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_yAjJavalkyasmRti.xml), data entry by Muneo Tokunaga, from N. R. Acharya’s edition (Bombay, 1949). English by Vishvanāth Nārāyan Mandlik, from [Vyavahāra Mayūkha, or Hindu Law, with the Smṛiti of Yājñavalkya (1880)](https://archive.org/details/in.ernet.dli.2015.93083); in the public domain. Words in square brackets are his additions. From 1.234 to 1.368 his verses run half a verse apart from those here, so some of the English there begins or ends in the middle of a sentence. 1.308A is not in his text and is in Claude's English. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Parāśara Smṛti](https://vimal.my/vamsha/texts/parashara-smriti/)**: [sa_parAzarasmRti-AcAra-prAyazcitta](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_parAzarasmRti-AcAra-prAyazcitta.xml), data entry by Muneo Tokunaga, from V. S. Islāmpurkar’s edition (Bombay, 1893–1906). English by Krishnakamal Bhattacharyya, from [The Institutes of Parāśara (Bibliotheca Indica, Calcutta: Asiatic Society, 1887)](https://archive.org/details/institutesparar00pargoog); in the public domain. His text divides many verses differently, so an English verse here may begin or end in the middle of a sentence. Eleven verses are not in his text and are in Claude's English: 1.62, 3.12, 3.13, 3.25 to 3.28, 3.32, 4.7, 4.8 and 12.20; 1.9 is covered by the verse before. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Nārada Smṛti](https://vimal.my/vamsha/texts/narada-smriti/)**: [sa_nAradasmRti](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_nAradasmRti.xml), data entry by Yasuke Ikari, from Richard W. Lariviere’s critical edition (Philadelphia, 1989). English by Julius Jolly, from [The Minor Law-Books, part 1 (Sacred Books of the East 33, Oxford, 1889)](https://archive.org/details/p1minorlawbooks00jolluoft); in the public domain. Words in round brackets are his additions. The Sanskrit here is the critical edition, and he translated an Indian version of the text which often differs. Where it does, the English is taken from what he gives in the same book of the Nepalese manuscript and of verses quoted by later writers. Chapter 20, on ordeals, is pieced together in this way, and some of its verses are only partly in English. His figures differ in two places: 132 branches of law, not 108, and seven circles in the ordeal by fire, not eight. Six verses are in Claude's English: 1.71, 12.86, 19.7, 19.8, 20.22 and 20.38. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Viṣṇu Smṛti](https://vimal.my/vamsha/texts/vishnu-smriti/)**: [sa_viSNusmRti](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_viSNusmRti.xml), from V. Krishnamacharya’s edition (Adyar, 1964). English by Julius Jolly, from [The Institutes of Vishnu (Sacred Books of the East 7, Oxford, 1880)](https://archive.org/details/institutesofvish00vishuoft); in the public domain. Words in round brackets are his additions, mostly from Nandapaṇḍita’s commentary. 5.137 and 81.18 are in Claude's English: the first he joins to the verse before, and the second is not in his text. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Gautama Dharmasūtra](https://vimal.my/vamsha/texts/gautama-dharmasutra/)**: [sa_gautama-dharmasUtra](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_gautama-dharmasUtra.xml). It gives the Ānandāśrama edition (Pune, 1910) with the numbers and the variants of A. F. Stenzler's (London, 1876). The numbers here are Stenzler's, which the English follows; four sūtras that only the first has, after 5.16, 9.1, 10.57 and 15.30, are left out. English by Georg Bühler, from [The Sacred Laws of the Āryas, part 1 (Sacred Books of the East 2, Oxford, 1879)](https://archive.org/details/pt1sacredlawsof02bhuoft); in the public domain. Words in round brackets are his additions. Where he joins or divides the sūtras differently, his English is set against them as they stand here. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Baudhāyana Dharmasūtra](https://vimal.my/vamsha/texts/baudhayana-dharmasutra/)**: [sa_baudhAyanadharmasUtra](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_baudhAyanadharmasUtra.xml), data entry by Masato Fujii and Mieko Kajihara, from E. Hultzsch’s edition (Leipzig, 1922). The file splits compounds and words for grammatical study; they are joined again here by the ordinary rules for vowels, so a joining may differ from the printed text. Its variants in brackets are left out. English by Georg Bühler, from [The Sacred Laws of the Āryas, part 2 (Sacred Books of the East 14, Oxford, 1882)](https://archive.org/details/pt2sacredlawsof14bhuoft); in the public domain. Words in round brackets are his additions. Where he joins or divides the sūtras differently, his English is set against them as they stand here. Five sūtras that he left out, or whose page is cut off in the scan, are in Claude's English: 1.5.11.16, 1.7.15.32 and 1.8.16.13 to 15. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

#### Darśana

- **[Yoga Sūtra](https://vimal.my/vamsha/texts/yoga-sutra/)**: [sa_pataJjali-yogasUtra](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_pataJjali-yogasUtra.xml), data entry by Philipp A. Maas, from K. Ś. Āgāśe’s edition (Pune, 1904). English by James Haughton Woods, from [The Yoga-System of Patañjali (Harvard Oriental Series 17, 1914)](https://archive.org/details/yogasystemofpata00wooduoft); in the public domain. The sūtras are given as he set them together at the front of the book, taken from a scan and proofread for this site; words in square brackets are his additions. His Içvara is written Īśvara.

- **[Sāṃkhya Kārikā](https://vimal.my/vamsha/texts/samkhya-karika/)**: [sa_IzvarakRSNa-sAMkhyakArikA-alt](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_IzvarakRSNa-sAMkhyakArikA-alt.xml), data entry by the Young Buddhist Association of the University of Tokyo, from V. P. Sarma’s edition with the Māṭharavṛtti (Varanasi, 1970). English by John Davies, from [Hindu Philosophy: The Sānkhya Kārikā of Īswara Krishna (London: Trübner, 1881)](https://archive.org/details/hinduphilosophys00davi); in the public domain. Verse 66, which the file lacks, is taken from GRETIL's other text of the Kārikā, [sa_IzvarakRSNa-sAMkhyakArikA](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_IzvarakRSNa-sAMkhyakArikA.xml). Words in round brackets are his. The last verse here, the seventy-third, is not in his book and is in Claude's English. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Sāṃkhya Sūtra](https://vimal.my/vamsha/texts/samkhya-sutra/)**: [sa_kapila-sAMkhyasUtra](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_kapila-sAMkhyasUtra.xml), data entry by members of the SANSKNET project. English by James R. Ballantyne, from [The Sānkhya Aphorisms of Kapila (third edition, London: Trübner, 1885)](https://archive.org/details/snkhyaaphorism00kapiiala); in the public domain. Words in square brackets are his additions, and a number after § is a cross-reference to his own numbering. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Nyāya Sūtra](https://vimal.my/vamsha/texts/nyaya-sutra/)**: [sa_gautama-nyAyasUtra](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_gautama-nyAyasUtra.xml), data entry by members of the SANSKNET project. English by Satīśa Chandra Vidyābhūṣaṇa, from [The Nyāya Sūtras of Gotama (Sacred Books of the Hindus 8, Allahabad, 1913)](https://archive.org/details/TheNyayaSutrasOfGotama); in the public domain. Seven sūtras here are not in his text and are in Claude's English: 2.1.20, 2.2.43, 3.1.28 to 3.1.30, 4.1.62 and 4.2.51. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Vaiśeṣika Sūtra](https://vimal.my/vamsha/texts/vaisheshika-sutra/)**: [sa_kaNAda-vaizeSikasUtra-alt](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_kaNAda-vaizeSikasUtra-alt.xml), data entry by members of the SANSKNET project. English by Archibald Edward Gough, from [The Vaiśeshika Aphorisms of Kaṇāda (Benares: Lazarus, 1873)](https://archive.org/details/vaiseshikaaphori00kanaiala); in the public domain. Words in brackets are his additions. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Brahma Sūtra](https://vimal.my/vamsha/texts/brahma-sutra/)**: [sa_bAdarAyaNa-brahmasUtra](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_bAdarAyaNa-brahmasUtra.xml), data entry by members of the SANSKNET project. English by George Thibaut, from [The Vedânta-Sûtras with the Commentary by Râmânuja (Sacred Books of the East 48, 1904), Project Gutenberg’s edition](https://www.gutenberg.org/ebooks/7297); in the public domain. Only his English for the sūtras is given here, which follows Rāmānuja’s reading of them; his edition passes over the number 2.2.32, so its later sūtras in that pāda stand one lower here.

- **[Gauḍapāda Kārikā](https://vimal.my/vamsha/texts/gaudapada-karika/)**: [sa_mANDUkyopaniSatkArikA](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_mANDUkyopaniSatkArikA.xml), data entry by members of the SANSKNET project. English by Manilal Nabhubhai Dvivedi, from [The Māṇḍūkyopaniṣad with Gauḍapāda’s Kārikās and the Bhāṣya of Śaṅkara (Bombay, 1894)](https://archive.org/details/mandukyopanisha00agoog); in the public domain. Where he puts two verses into one sentence, it is divided between them. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Vivekacūḍāmaṇi](https://vimal.my/vamsha/texts/vivekachudamani/)**: [sa_zaMkara-vivekacuDAmaNi](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_zaMkara-vivekacuDAmaNi.xml). English by Swami Madhavananda, from [Vivekachudamani of Sri Sankaracharya (Mayavati: Advaita Ashrama, 1921)](https://archive.org/details/vivekachudamanio00sankrich); in the public domain. From the first edition. Words in round brackets are his. Where he puts two or three verses into one sentence, they share one passage here. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Aṣṭāvakra Gītā](https://vimal.my/vamsha/texts/ashtavakra-gita/)**: [sa_aSTAvakragItA](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_aSTAvakragItA.xml). English by John Henry Richards, from [The Ashtavakra Gita (second edition, 1997)](https://realization.org/p/ashtavakra-gita/richards.ashtavakra-gita/richards.ashtavakra-gita.html); he gave his translation to the public domain.

- **[Gheraṇḍa Saṃhitā](https://vimal.my/vamsha/texts/gheranda-samhita/)**: [sa_gheraNDasaMhitA](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_gheraNDasaMhitA.xml), data entry by Peter Thomi, from Peter Thomi’s edition (Wichtrach, 1993). English by Śrīś Chandra Vasu, from [The Gheranda Samhita (Sacred Books of the Hindus 15, Allahabad, 1914–15)](https://archive.org/details/india.history.resource.88861); in the public domain. He translated a shorter text: 4.3, 4.5, 4.8 to 4.18 and 6.17 are in Claude's English. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

#### Āgama and Tantra

- **[Nāradapañcarātra](https://vimal.my/vamsha/texts/narada-pancharatra/)**: [sa_jJAnAmRtasArasaMhitA](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_jJAnAmRtasArasaMhitA.xml). GRETIL has the first of its five nights (rātras). English by Swami Vijnanananda, from [Śrī Nārada Pañcharātram: The Jñānāmṛita Sāra Saṃhitā (Sacred Books of the Hindus 23, Allahabad, 1920)](https://archive.org/details/gyjk_the-scared-book-of-hindus-volume-xxiii-sri-narada-pancharatram-the-jnanamrita-sa); in the public domain. Twenty verses that stood at page edges cut off in the scan are in Claude's English. A word in square brackets has been supplied for this site. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

#### Kāvya

- **[Raghuvaṃśa](https://vimal.my/vamsha/texts/raghuvamsha/)**: [sa_kAlidAsa-raghuvaMza](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_kAlidAsa-raghuvaMza.xml), from A. Scharpé’s Kālidāsa Lexicon (Bruges, 1964). Mistakes of typing in 508 lines, some forty of them a neighbour's line typed in place of the right one, were corrected for this site from M. R. Kale’s edition (Bombay, 1922–30): `data/texts/fixes/raghuvamsha.json` has each as it was and as it is. The 69 verses that the edition marks as interpolated (with a star or a letter) are left out. Three that the file lacks, 4.52, 16.14 and 16.15, are taken from Kale's edition. English by M. R. Kale, from [The Raghuvaṁśa of Kālidāsa (Bombay, 1922–30)](https://archive.org/details/raghuvamsaofkali00kliduoft); in the public domain. A literal prose translation, made for students; words in brackets are his. Pages of cantos 11, 12, 13 and 15 are missing or cannot be read in the only copy found: 11.7–8, 11.12–40, 12.63–74, 13.53–61, 15.66–69 and 15.90–93, with 10.19, are in Claude's English. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Meghadūta](https://vimal.my/vamsha/texts/meghaduta/)**: [sa_kAlidAsa-meghadUta](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_kAlidAsa-meghadUta.xml). English by Arthur W. Ryder, from [Kalidasa: Translations of Shakuntala and Other Works (London, 1912)](https://archive.org/details/kalidasatranslat00kali); in the public domain. A translation in rhymed verse, so it is free in places. His headings are left out, as are four stanzas (his Latter Cloud 4, 8, 11 and 50) whose Sanskrit is not in the text here; three others stand in the order of the Sanskrit. After Project Gutenberg’s copy, with five lines it lacks added from the printed book.

- **[Ṛtusaṃhāra](https://vimal.my/vamsha/texts/ritusamhara/)**: [sa_kAlidAsa-RtusaMhAra](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_kAlidAsa-RtusaMhAra.xml). English by M. R. Kale, from [The Ṛitusaṁhāra of Kālidāsa (Bombay: Vaman Yashwant, 1916)](https://archive.org/details/gss.102.ritusamharaofkal0000mrka); in the public domain. A literal prose translation, made for students; words in brackets are his. Fourteen verses here are ones he printed in an appendix as later additions: 2.19, 3.23, 3.24, 4.10, 6.3, 6.11 and 6.30 to 6.37. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

#### Śāstra

- **[Arthaśāstra](https://vimal.my/vamsha/texts/arthashastra/)**: [sa_kauTilya-arthazAstra](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_kauTilya-arthazAstra.xml), data entry by Muneo Tokunaga, proofread by the Kyoto Joint Seminar on Law and Society, from R. P. Kangle’s edition (Bombay, 1969). The file’s makers, the Kyoto Joint Seminar, allow it to be freely distributed and used for scholarly purposes, and ask that anyone wishing to use it commercially apply to them. The file splits compounds and words for grammatical study; they are joined again here by the ordinary rules for vowels, so a joining may differ from the printed text. English by R. Shamasastry, from [Kautilya’s Arthashastra (Bangalore: Government Press, 1915)](https://archive.org/details/r.-shamasastry-kautilyas-arthashastra-1915); in the public domain. The first English translation, made from the Mysore text, so its readings, figures and order sometimes differ from the edition here. He wrote in prose without numbers, and often makes one sentence of several sūtras; Sixty sūtras that are not in his text, or that he passes over, are in Claude's English. The names of plants, and the question marks, are his. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

- **[Kāma Sūtra](https://vimal.my/vamsha/texts/kama-sutra/)**: [sa_vAtsyAyana-kAmasUtra](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_vAtsyAyana-kAmasUtra.xml), data entry by Jean Fezas. The file numbers 7.2 as a second 7.1; it is set right here, as are its slips of typing (*suptasaya* for *suptasya* in 2.3.24 and the like). English by Richard Burton, F. F. Arbuthnot, Bhagvanlal Indraji and Shivaram Parashuram Bhide, from [The Kama Sutra of Vatsyayana (Kama Shastra Society, 1883)](https://www.gutenberg.org/ebooks/27827); in the public domain. A free version, which often paraphrases, adds explanations and runs sūtras together; names are spelt as on the rest of the site. Fifty-four sūtras that it leaves out are in Claude's English. By choice fifteen have none, 2.4.13, 2.8.11, 2.8.12, 2.8.14, 3.2.10, 3.2.22 to 3.2.28, 3.4.28, 7.1.18 and 7.1.20: they describe sexual contact with someone very young or unwilling. Text from Project Gutenberg, matched to the sūtras here for this site; the footnotes, preface and concluding remarks are left out.

- **[Sūrya Siddhānta](https://vimal.my/vamsha/texts/surya-siddhanta/)**: [sa_sUryasiddhAnta](https://gretil.sub.uni-goettingen.de/gretil/corpustei/sa_sUryasiddhAnta.xml), data entry by Michio Yano, from F.-E. Hall’s edition (Calcutta, 1854–59) and others. English by Ebenezer Burgess, from [Translation of the Sûrya-Siddhânta (Journal of the American Oriental Society 6, New Haven, 1860)](https://archive.org/details/surya-siddhanta-burgess-translation); in the public domain. Made with the help of the Society’s Committee of Publication. His sentences often run on from one verse to the next. Taken from a scan, corrected and matched to the verses here for this site; his notes are left out, and names are spelt as on the rest of the site.

### The English translations

They are older translations in the public domain, or freely licensed, each named with its text above. Their words are the translators', read from scans and corrected, and set against the numbering of the Sanskrit here. Some seventy misprints of the printed books were put right as well.

### What is not here, and why

- **Mahābhārata:** GRETIL's text is the Bhandarkar Oriental Research Institute's, which allows it for reference only. No other text with a licence that allows it here has been confirmed.

- **Sāmaveda and Yajurveda:** GRETIL's Sāmaveda is for academic and scholarly use only, and no text of the Yajurveda's Saṃhitās with a licence that allows it here has been found.

- **Āpastamba and Vāsiṣṭha Dharmasūtras:** GRETIL's files split every compound and undo the joining of words for grammatical study, and the running text cannot be restored from them with certainty.

- **Mṛgendra Tantra:** the file's numbering of the text is tangled with its commentary's.

- **Padma, Bhaviṣya, Brahmavaivarta and Varāha Purāṇas, and most of the Skanda:** no complete text of them has been found under a licence that allows it here.

- **Yaśodhara's commentary on the Kāma Sūtra, the Jayamaṅgalā:** it was found only as scans of printed books, with no text that can be used; GRETIL and Sanskrit Wikisource have the sūtras alone. The English translations of it, by Alain Daniélou (1994) and, in excerpts, by Wendy Doniger and Sudhir Kakar (2002), are in copyright.

## The anvaya

An anvaya sets the words of a verse in prose order. Under every verse of the Bhagavad Gītā, every passage of the nine Upaniṣads, every verse of the Bhāgavata Purāṇa and 1,424 of the 1,550 sūtras of the Kāma Sūtra, the site gives one with the sandhi undone, compounds divided by hyphens and the meaning of each word. Words the verse leaves to be understood are in round brackets.

It was made for this site by Claude, an AI model made by Anthropic, word by word from the text on the page, to a written style guide and without consulting any published word-for-word translation. Each verse is checked mechanically: every word given must be found in the verse, and every part of the verse must have its word. The check works by sound and can miss a short word in a long passage. Where the text has an evident misprint, the anvaya may give the word it stands for. The meanings and the order have not been checked by a scholar, and a verse can often be construed in more than one way. Like the texts it is made from, the anvaya of the Upaniṣads, the Bhāgavata and the Kāma Sūtra is shared under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).

### What is not here, and why

A verse's words belong to nobody, and arranging them in prose order is an old exercise. A particular author's word-by-word translation, though, is that author's writing, with its choice of meanings and wording, and is in copyright like any other translation. So the modern ones, such as those of Swami Sivananda and A. C. Bhaktivedanta Swami Prabhupāda, are not reproduced. Annie Besant and Bhagavān Dās's word-for-word Gītā (1905) is in the public domain in the United States, but the e-texts found of it are machine readings of the scan in which the Sanskrit is unreadable, so it was not used either.

In the Kāma Sūtra, 126 sūtras are left without an anvaya by choice, among them the whole of chapter 3.3: they describe sexual contact with, or harm to, a child, a young girl or someone unwilling. Each chapter says at its foot which they are.

## The sound of the pages

Six recordings of a page being turned (2, 4, 6, 14, 16 and 19) from
["Book sound effects"](https://archive.org/details/book-sound-effects), put on the Internet Archive on
3 October 2017 by someone who gives no name, and released under CC0 1.0. `tools/sound/pages.py` cuts
each to the turning itself, takes out its rumble, makes it a little darker, as thick paper is, and
brings all six to one loudness, in one file: `library/pages.mp3`. The other recordings there are not
used: they are longer or shorter than a leaf takes here, or have a snap in them.
