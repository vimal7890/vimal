# English for the texts: what can be used

**The rule** (Vimal, 23 December 2026): a text without a readily available English translation is not
kept, "fewer is better", and a translation means that "at least 95% of verses have a direct English
translation". The build stops for a text below that. So this page is no longer a list of work to do. It
is what was found when the translations were looked for, on 21 to 23 December 2026, so that nobody has
to look again when a text is asked for.

**And it is not Claude's** (Vimal, 28 December 2026: “Get rid of all texts that are majority claude”).
Claude makes no translation of a text to get it in, or to bring it back. What it made that is still here
is the English of the six commentaries on the Gītā, the lines that the old translations lack
(`data/ours.json`), and the corrections to the Rāmāyaṇa's.

"PD" is the public domain, in the United States and in countries that count 70 years from the
translator's death; "PD (US)" is the United States only (published before 1931, the translator died after
1955 or it is not known when). Asked about those, Vimal said on 22 December 2026 to check whether they
are free in the United Kingdom too; the ones that are may be used, and the others wait for him.

How the United Kingdom counts: 70 years from the translator's death, or from publication where the
translator is anonymous (Copyright, Designs and Patents Act 1988, section 12); but a book first
published elsewhere by someone who was not a UK national has only the term it has at home (section
12(6)). India's is 60 years from death, or from publication where anonymous (Copyright Act 1957,
sections 22 and 23). So a translation first published in India is free in the United Kingdom once its
translator has been dead 60 years: in 2026, those who died in 1965 or before. Use only an edition
published before 1931, which the United States requires.

## In the library

Whose English each book has is on [Attributions](https://vimal.my/vamsha/attributions), and at more
length in `SOURCES.md`. Two of them need the rule above: Swami Madhavananda (Vivekacūḍāmaṇi) died on
6 October 1965, and M. R. Kale (Raghuvaṃśa, Ṛtusaṃhāra) is called "late" on the 1961 title page of his
grammar; both published in India.

## How direct the English is

Measured on 27 December 2026, when Vimal asked how much of each text's English is direct. Claude read
12,288 verses of these 35 books against the Sanskrit: 18 books whole, the others by stretches spread
over the whole text. (The ten that were Claude's own, taken off the next day, came out at 100%.) Two
readers worked apart, the second translating each verse before it saw the English, and a fault counts
when another reader confirmed it. A verse is not direct when a statement, a clause or one item of a list
is missing or wrong; words that stand a verse early or late are no fault. The sampled figures can be off
by one or two in the hundred, the Viṣṇu Purāṇa's, the Arthaśāstra's and the Kāma Sūtra's by four or
five. As a test, 40 mistakes were hidden in four of the AI translations: the readers found 39, and
faulted none of the 92 right lines around them.

Every verse at fault, with what is wrong in it, is in `tools/translation/not-direct.tsv`.

| Text | Direct | Verses read |
| --- | --- | --- |
| Brahmabindu Upaniṣad | 100.0% | all 22 |
| Rāmāyaṇa | 100.0% | 200 of 18,761 |
| Ṛtusaṃhāra | 100.0% | all 158 |
| Brahma Sūtra | 99.5% | 200 of 545 |
| Manusmṛti | 99.5% | 200 of 2,688 |
| Sāṃkhya Sūtra | 99.5% | 200 of 526 |
| Sūrya Siddhānta | 99.5% | 200 of 501 |
| Vaiśeṣika Sūtra | 99.2% | all 369 |
| Bhagavad Gītā | 99.0% | 200 of 701 |
| Gautama Dharmasūtra | 99.0% | 200 of 1,019 |
| Raghuvaṃśa | 99.0% | 200 of 1,570 |
| Ṛgveda | 98.7% | 600 of 10,552 |
| Viṣṇu Smṛti | 98.5% | 200 of 2,854 |
| Yoga Sūtra | 98.5% | all 195 |
| Baudhāyana Dharmasūtra | 98.0% | 200 of 1,260 |
| Vivekacūḍāmaṇi | 97.9% | all 580 |
| Nyāya Sūtra | 97.2% | all 533 |
| Kaivalya Upaniṣad | 96.2% | all 26 |
| Sāṃkhya Kārikā | 95.9% | all 73 |
| Kauṣītaki Brāhmaṇa | 95.8% | 601 of 6,914 |
| Aṣṭāvakra Gītā | 95.0% | all 298 |
| Yājñavalkya Smṛti | 94.7% | all 1,011 |
| Mārkaṇḍeya Purāṇa | 94.1% | 700 of 4,532 |
| Nārada Smṛti | 94.1% | all 929 |
| Parāśara Smṛti | 93.7% | all 583 |
| Gauḍapāda Kārikā | 93.0% | all 215 |
| Gheraṇḍa Saṃhitā | 93.0% | all 369 |
| Harivaṃśa | 92.7% | 601 of 6,073 |
| Viṣṇu Purāṇa | 91.0% | 301 of 5,648 |
| Nāradapañcarātra | 90.8% | all 1,005 |
| Nādabindu Upaniṣad | 90.0% | all 20 |
| Arthaśāstra | 89.0% | 200 of 5,399 |
| Devī Gītā | 88.0% | all 510 |
| Meghadūta | 87.4% | all 111 |
| Kāma Sūtra | 80.9% | 278 of 1,550 |

Of the texts that were taken off, those that had some English (some sixty verses of each, read once,
with a second opinion on each fault):

| Text | Verses with English | Direct, of all its verses |
| --- | --- | --- |
| Matsya Purāṇa | 100% | about 92% |
| Nirukta | 89% | about 89% |
| Kumārasambhava | 85% | about 76% |
| Śivamahimnastava | 76% | about 70% |
| Garbha Upaniṣad | 92% | about 67% |
| Agni Purāṇa | 94% | about 63% |
| Bṛhaspati Smṛti | 57% | about 54% |
| Garuḍa Purāṇa | 56% | about 49% |
| Saundaryalaharī | 40% | about 33% |
| Atharvaveda (Paippalāda) | 26% | about 26% |
| Mīmāṃsā Sūtra | 24% | about 23% |
| Kirātārjunīya | 16% | about 16% |

## Off the shelf, and what would bring them back

Ten were taken off on 28 December 2026 because Claude had translated them. They are whole in git at
`5e5795eb1`, with their anvaya, Śaṅkara's commentary on seven of the Upaniṣads, the notes and the scripts
that made their pages (`scripts/upanisad.mjs`, `scripts/bhagavata.mjs` and their importers). They need a
translation by a person:

| Text | English that may be used | What is wanting |
| --- | --- | --- |
| Īśa, Kaṭha, Praśna, Taittirīya, Aitareya, Chāndogya, Bṛhadāraṇyaka and Śvetāśvatara Upaniṣads | F. Max Müller, *Sacred Books of the East* 1 (1879) and 15 (1884); Robert Ernest Hume, *The Thirteen Principal Upanishads* (1921) | nothing but the work: a clean text of either, set against GRETIL's numbering, and a count of how direct it is |
| Māṇḍūkya Upaniṣad | Hume | the same; Müller left it out |
| Bhāgavata Purāṇa | M. N. Dutt, 1895–96 | found only as rough scans, of books 1 to 9 and a part of 10; J. M. Sanyal's (1929–41) may still be in copyright |

The rest had some English, but less than 95 in a hundred verses. They were taken off on 23 December 2026
and are in git at `10c3dcd18`, with their data and what had been matched.

| Text | English that may be used | What is wanting |
| --- | --- | --- |
| Haṭhayogapradīpikā | Pancham Sinh, 1914–15, all of it | PD (US); no date of death found, so not known to be free in the United Kingdom. If it is, this is the first to add |
| Pañcaviṃśa Brāhmaṇa | W. Caland, 1931, all of it | PD in Europe; in the United States from 1 January 2027 |
| Matsya Purāṇa | "a Taluqdar of Oudh", 1916–17 (anonymous: free in the US, the UK since 1988, and India) | free and often condensed, with verses grouped; 158.21–28 left out |
| Agni Purāṇa | M. N. Dutt, 1903–04 | made from another text, verses run together; chapters 30, 122 and 348–366 have none |
| Garuḍa Purāṇa | M. N. Dutt, 1908 | the first of its three books only |
| Atharvaveda, Paippalāda recension | the Zurich edition's, CC BY-NC-SA | books 1, 4, 10, 12 and 19 of twenty |
| Nirukta | Lakshman Sarup, 1921 | chapters 13 and 14 |
| Mīmāṃsā Sūtra | Ganganatha Jha, 1916, books 1–3; M. L. Sandal, 1923–25, all twelve | Sandal is PD (US); no date of death found |
| Kumārasambhava | Griffith, 1879, cantos 1–7 | canto 8, and it is free, in rhyme |
| Kirātārjunīya | M. R. Kale, 1925, cantos 1–3 | the other fifteen cantos |
| Saundaryalaharī | Arthur Avalon, 1924 | verses 42–103 |
| Śivamahimnastava | Arthur Avalon, 1925 | eleven of its closing verses; free in places |
| Bṛhaspati Smṛti | Julius Jolly, 1889 | he had 730 of its 1,272 verses |
| Garbha Upaniṣad | K. Narayanasvami Aiyar, 1914 | made from a much longer text in another order |

## English exists online, but may not be reused

In copyright, or (the Gītagovinda) too loose to set against the verses. These can be used only
with the publisher's permission:

- Purāṇas: Brahma, Brahmāṇḍa, Kūrma, Liṅga, Nārada and Śiva, and the Revākhaṇḍa of 232 chapters
  (Motilal Banarsidass's series; the last is G. V. Tagare's, on wisdomlib.org); Vāmana and
  Saromāhātmya (All-India Kashiraj Trust, 1968); Narasiṃha (a thesis on Shodhganga, 10603/189786, may
  hold one under CC BY-NC-SA; the site refuses programs, so a person has to look).
- Kātyāyana Smṛti (P. V. Kane); Atharvaśiras Upaniṣad (T. R. Srinivasa Ayyangar, 1953).
- Upadeśasāhasrī (Jagadananda; Mayeda), Gorakṣaśataka (Briggs, 1938), Śivasūtra, Spandakārikā and
  Vijñānabhairava (Jaideva Singh and others), Pāśupatasūtra (H. Chakraborti, 1970).
- Toḍala Tantra, Sātvata Tantra (Kusakratha), Mālinīvijayottara Tantra (1956), Pauṣkara Saṃhitā
  (P. P. Apte); Mātṛkābheda Tantra (M. Magee).
- Śivastotrāvalī (N. K. Kotru), Stotraratna (M. S. Rajajee, 2001), Mukundamālā, Nārāyaṇīya
  (Tapasyananda); Śiśupālavadha (P. Dundas, 2017); Gītagovinda (Arnold and Jones, PD, but free
  paraphrases).

No complete English was found, free or not, for the Gopatha Brāhmaṇa, the Viṣṇudharma, the Viṣvaksena
Saṃhitā, the Śiva Upaniṣad, the Revākhaṇḍa of 116 chapters, and the Svacchanda and Kubjikāmata Tantras.

## The Rāmāyaṇa: every translation that was found

Vimal asked for a better English than Dutt's on 23 December 2026. Some fifty candidates were looked at,
printed and online. What was wanted: one that may be used here, complete, and set against the critical
edition verse by verse.

- **Chosen: [SanskritSahitya.org](https://www.sanskritsahitya.org/ramayanam)'s**, made by Google's
  Gemini 2.5 Pro: all 18,761 verses of the critical edition under their own numbers, in plain modern
  English. Of 98 verses taken at random and read against the Sanskrit 95 were sound. "All data is available
  free to use on our GitHub" is its permission. Claude then read all of it and mended 2,703 verses.
  A line of confirmation from its maker, Antariksh Bothale, would settle the rights
  (<https://forms.gle/kh2tYdLwYaMheJmm8>); nobody has written to him.
- **The next best: Pramāṇa's** ([indike.org](https://indike.org/pramana/in.lit.ramayana.valmiki~en-mt)), by
  Gemini 3.8 Flash, also one to one with the critical edition, and marked CC0. It is stiffer and has more
  errors. It is what to turn to if the first ever has to go.
- **Free to use, but wanting:** M. N. Dutt (1889–94, the vulgate in prose, without verse numbers; the
  site's English until then), Griffith (1870–75, verse, cantos left out, no seventh book), Swami
  Vijnanananda (1935, four books of seven), C. R. Sreenivasa Ayyangar (1910–32, five books), Makhan Lal
  Sen (1927, abridged), R. C. Dutt (1899, condensed), Carey and Marshman (1806–10, two books); of those by
  machine, Sarvam's Vāgartha (CC BY 4.0, no seventh book) and modhare88's (MIT, but it follows IIT
  Kanpur's wording in places).
- **In copyright:** Goldman and others (Princeton, 1984–2017, the scholars' standard), Bibek Debroy
  (Penguin, 2017), Hari Prasad Shastri (1952–59; free in the United Kingdom from 2027, but in the
  United States only from 2048 to 2055), N. Raghunathan (1981–82), the Gita Press, IIT Kanpur's site, and
  valmikiramayan.net. P. R. Ramachander's, verse by verse on his blog, has no seventh book and says that it
  takes sentences from others.
- **Not to be trusted:** copies of these on Kaggle, Hugging Face and archive.org under open licences that
  the person who put them there had no right to give.
