# Indic Library

The scriptures and classics of Hinduism as 45 books on one bookcase, each in Sanskrit with an
English translation beside it: https://vimal.my/vamsha/

A text is here if at least 95 in a hundred of its verses have a direct English translation that
may be used. Each is shown in Devanagari and in transliteration, and is read as a book, two pages
at a time or one on a phone.

## The books

- **Veda and Upaniṣads**: the Ṛgveda with its Vedic accents (Griffith's English), nine Upaniṣads
  with an anvaya, seven of them with Śaṅkara's commentary (English by Claude, an AI model), three
  short later Upaniṣads and the Kauṣītaki Brāhmaṇa.
- **Epics and Purāṇas**: the Rāmāyaṇa, all 18,761 verses of the critical edition; the Bhagavad Gītā
  with two translations, an anvaya and six commentaries, each also in English; the Harivaṃśa; the
  Bhāgavata, whole, with an anvaya; the Viṣṇu and Mārkaṇḍeya Purāṇas, the Devī Gītā and the
  Nāradapañcarātra.
- **Poetry and the arts**: Kālidāsa's Raghuvaṃśa, Meghadūta and Ṛtusaṃhāra, the Kāma Sūtra and the
  Sūrya Siddhānta.
- **Philosophy and yoga**: ten works, from the Sāṃkhya Kārikā to the Gheraṇḍa Saṃhitā.
- **Law and statecraft**: Manu, Yājñavalkya and five other law-books, and the Arthaśāstra.

With them are seven family trees of the Mahābhārata and the Rāmāyaṇa, in which every line cites the
chapter it comes from, and a clock of the Kali Yuga in English, Sanskrit and Tamil.

[Attributions](attributions.html) says whose every text, translation and picture is and on what terms;
`SOURCES.md` says what was done to each, and what was looked for and not used. The commentaries,
A. K. Aruna's Gītā and the Sanskrit e-texts are CC BY-NC-SA 4.0, so the site is not commercial.

## Building

Plain HTML, CSS and JavaScript, no dependencies. The pages are generated from `data/`. From the
root of the vimal.my repository, of which this is a folder:

```bash
node vamsha/scripts/build.mjs           # check the data and write the pages
node vamsha/scripts/build.mjs --check   # fail if anything is inconsistent or out of date (CI)
python3 -m http.server 8123 --bind 127.0.0.1   # preview at http://127.0.0.1:8123/vamsha/
```

`CLAUDE.md` explains how it all fits together, and `ADDING-A-TEXT.md` what a new text comes with.

In the Vedic tradition a *vaṃśa* is a family line, and also the line of teachers who hand a text
down; the folder keeps the site's first name.

By [Vimal Vivegananda](https://vimal.my).
