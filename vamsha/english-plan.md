# English for the texts: what can be used

**The rule** (Vimal, 23 December 2026): a text without a readily available English translation is not
kept, "fewer is better", and a translation means that "at least 95% of verses have a direct English
translation". And no AI may have made it (28 December 2026). Nothing is translated to get a text in.

The build stops for a text in which fewer than 95 in a hundred verses have English that no AI made. It
counts the verses that have English, and cannot tell how direct that is: see the measurement below.

What Claude made of the English that is here: the six commentaries on the Gītā, and the lines that the
old translations lack (`data/ours.json`).

What was found when translations were looked for in December 2026, for texts that are not here now, is in
this page at `5e5795eb1`, for when he asks for one himself. It is not to be brought up otherwise.

## Which translations may be used

One that is freely licensed, or that is in the public domain both in the United States (published before
1931, as of 2026) and in the United Kingdom. Asked about those that are free in the United States only,
Vimal said on 22 December 2026 to check the United Kingdom too: the ones that are free there may be
used, and the others wait for him.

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
12,088 verses of these 34 books against the Sanskrit: 18 books whole, the others by stretches spread
over the whole text. Two readers worked apart, the second translating each verse before it saw the
English, and a fault counts when another reader confirmed it. A verse is not direct when a statement, a
clause or one item of a list is missing or wrong; words that stand a verse early or late are no fault.
The sampled figures can be off by one or two in the hundred, the Viṣṇu Purāṇa's, the Arthaśāstra's and
the Kāma Sūtra's by four or five. As a test of the readers, 40 mistakes were hidden among lines known to
be right: they found 39, and faulted none of the 92 right lines around them.

Every verse at fault, with what is wrong in it, is in `tools/translation/not-direct.tsv`. Three of the
Kāma Sūtra's there (2.3.29, 3.3.11 and 7.1.24) are not among the 278 that were measured, and its figure
also counts its fifteen sūtras without English as not direct.

| Text | Direct | Verses read |
| --- | --- | --- |
| Brahmabindu Upaniṣad | 100.0% | all 22 |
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
| Aṣṭāvakra Gītā | 94.97% | all 298 |
| Yājñavalkya Smṛti | 94.7% | all 1,011 |
| Mārkaṇḍeya Purāṇa | 94.1% | 700 of 4,532 |
| Nārada Smṛti | 94.1% | all 929 |
| Parāśara Smṛti | 93.5% | all 583 |
| Gauḍapāda Kārikā | 93.0% | all 215 |
| Gheraṇḍa Saṃhitā | 93.0% | all 369 |
| Harivaṃśa | 92.7% | 601 of 6,073 |
| Viṣṇu Purāṇa | 91.0% | 301 of 5,648 |
| Nāradapañcarātra | 90.8% | all 1,005 |
| Nādabindu Upaniṣad | 90.0% | all 20 |
| Arthaśāstra | 89.0% | 200 of 5,399 |
| Devī Gītā | 88.0% | all 510 |
| Meghadūta | 87.4% | all 111 |
| Kāma Sūtra | 80.5% | 278 of 1,550 |

Fifteen are below 95 by this measure, the Aṣṭāvakra Gītā by a single verse. Whether they stay is for
Vimal to say.
