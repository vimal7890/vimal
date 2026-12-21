# Indology 101

The works and family trees of Hinduism: the scriptures and how they fit
together, the families of the Mahābhārata and the Rāmāyaṇa, and a live
Kali Yuga timer. Every line in the trees cites the chapter it comes from.

In the Vedic tradition a *vaṃśa* is a family line, and also the line of
teachers who hand a text down. The site follows both.

## Pages

- `index.html`: home
- `works.html`: the catalogue of the scriptures
- `family-trees.html`: six trees, from the beginnings of the two royal lines to the families of the epics
- `people.html`: the directory, with parents, marriages, children, works and sources for everyone in the trees
- `gita/`: the Bhagavad Gītā verse by verse, with Annie Besant's translation and six Sanskrit commentaries (generated)
- `bhagavata/`: the Bhāgavata Purāṇa chapter by chapter, every verse in Sanskrit and transliteration, an English translation made for the site by Claude (an AI model), and each chapter chanted (generated)
- `ramayana/`: the Rāmāyaṇa in seven kāṇḍas, 606 sargas and 18,761 verses, every verse in Sanskrit and transliteration from GRETIL's critical edition (generated)
- `rigveda/`: the Ṛgveda-Saṃhitā in ten maṇḍalas, 1,028 sūktas and 10,552 verses, with Vedic accents in Sanskrit and transliteration, and Griffith's English (generated)
- `harivamsha/`: the Harivaṃśa in 118 chapters and 6,072 numbered verses, with star passages in Sanskrit in IAST and Devanagari (generated)
- `pali/`: the Pāli Canon, the whole Tipiṭaka in 36 books, in Pāli, with English for the discourses and the discipline and the ancient commentaries in Pāli (generated)
- `dhammapada/`: the Dhammapada, with all 423 verses in 26 vaggas, in Pāli (IAST and Devanagari) with Bhikkhu Sujato's English (generated)
- `ADDING-A-TEXT.md`: what every new text comes with, and how it is added; `node vamsha/scripts/layers.mjs` prints what each reader has
- `pali-canon-plan.md`: what of the Pāli Canon is still to be translated or added
- `upanisad/`: nine of the principal Upaniṣads part by part, every passage in Sanskrit and transliteration, an English translation made for the site by Claude (an AI model), and Śaṅkara's Sanskrit commentary where GRETIL has it (generated)
- `texts/`: All Texts, and 81 other works in one shared reader, from the Purāṇas and law-books to the Arthaśāstra and the Kāma Sūtra: about 205,000 verses and sūtras in Sanskrit and transliteration (generated)
- `kali-yuga.html`: the Kali Yuga Tracker, in English, Sanskrit and Tamil, with the verse that dates the age read aloud
- `attributions.html`: every source and its terms

## Building

Plain HTML, CSS and JavaScript, no dependencies. The trees, the catalogue and
the directory and the readers are generated from `data/`:

Indology 101 lives in the `vamsha/` folder of the vimal.my repository and is served
at https://vimal.my/vamsha/. From the repository root:

```bash
node vamsha/scripts/build.mjs           # check the data and regenerate the pages
node vamsha/scripts/build.mjs --check   # fail if anything is inconsistent or out of date (CI)
python3 -m http.server 8123 --bind 127.0.0.1   # preview at http://127.0.0.1:8123/vamsha/
```

## Sources

The family lines come from Kisari Mohan Ganguli's translation of the
Mahābhārata and Ralph T. H. Griffith's translation of the Rāmāyaṇa, both in
the public domain, with the Bhāgavata Purāṇa for Kṛṣṇa's family. See the
sources section of the directory. The Rāmāyaṇa reader's Sanskrit is GRETIL's
e-text of the Baroda critical edition, whose numbering differs in places from
Griffith's.

The Ṛgveda reader uses GRETIL's Sanskrit with its Vedic accents retained.
Its English translation is not made yet; the public-domain Griffith
translation is linked from Attributions, not reproduced.

The Harivaṃśa reader uses GRETIL's constituted text based on Vaidya's Poona
critical edition. Its English translation is not made yet; M. N. Dutt's 1897
translation is linked from Attributions, not reproduced. The GRETIL source's
licence and unresolved copyright notice, the seven checked reference
corrections, and the source's numbering and star-passage exceptions are
documented there.

The Dhammapada reader uses SuttaCentral's Pāli root text in the `ms` edition;
SuttaCentral states that original Pāli texts are in the public domain. The
pinned source, import decisions and linked public-domain English translation
are documented in Attributions.

The Pāli Canon is SuttaCentral's text and translations (public domain and CC0),
with the commentaries as typed by the Vipassana Research Institute, which makes
them free for non-commercial use and asks for credit.

The other texts (`texts/`) are GRETIL's, CC BY-NC-SA 4.0; Attributions names each
file, its typist, its terms and what was changed.

The chant on the Kali Yuga page is Srimathi Jaya Ramamurthy's recitation of
Bhāgavata Purāṇa 12.2.33, cut from a recording on the Internet Archive that its
uploader marked public domain; see `assets/audio/CREDITS.txt`.

By [Vimal Vivegananda](https://vimal.my).
