# Pāli Canon reader plan

## Scope and catalogue policy

The bounded first goal is the **Pāli Tipiṭaka**, the three baskets of Theravāda
canonical texts: Vinaya, Sutta and Abhidhamma. "Entire canon" means the root
canonical (Mūla) collection, not every later work in the Theravāda tradition.
The Aṭṭhakathā commentaries, Ṭīkā subcommentaries, manuals and chronicles form a
separate possible library layer, never silently mixed into the canon.

The book list differs by regional recension, particularly in the Khuddaka
Nikāya. Use the Chaṭṭha Saṅgāyana (Sixth Council) table of contents as the
coverage checklist because it provides a broad, explicit catalogue; record the
edition and recension on every reader, and represent differences rather than
flattening them into one supposedly universal text. The online [E-Piṭaka
catalogue](https://epitaka.org/en/canon) distinguishes Mūla from Aṭṭhakathā and
Ṭīkā and exposes this wider catalogue. It is a discovery/checklist reference,
not an import or redistribution source.

## Reader hierarchy

- **Vinaya Piṭaka:** readers for the Suttavibhaṅga (Bhikkhu and Bhikkhunī
  Vibhaṅga, with their Pārājika and Pācittiya divisions), the Mahāvagga and
  Cūḷavagga of the Khandhaka, and the Parivāra. Include separate Bhikkhu and
  Bhikkhunī Pātimokkha readers where the chosen edition supplies separately
  licensed texts.
- **Sutta Piṭaka:** one reader each for Dīgha, Majjhima, Saṃyutta and
  Aṅguttara Nikāya, organized by their traditional divisions and discourses
  (three vaggas in Dīgha, three paṇṇāsas in Majjhima, five vaggas in Saṃyutta,
  and eleven nipātas in Aṅguttara in the chosen Chaṭṭha Saṅgāyana catalogue);
  a Khuddaka landing page with distinct readers for the selected recension's
  Khuddakapāṭha, Dhammapada, Udāna, Itivuttaka, Sutta Nipāta, Vimānavatthu,
  Petavatthu, Theragāthā, Therīgāthā, Jātaka, Niddesa (Mahāniddesa and
  Cūḷaniddesa), Paṭisambhidāmagga, Apadāna, Buddhavaṃsa and Cariyāpiṭaka.
  The Burmese Chaṭṭha Saṅgāyana collection also includes Nettippakaraṇa,
  Peṭakopadesa and Milindapañha; treat those as recension-specific works,
  not as universally present or silently interchangeable with the common
  fifteen-work list.
- **Abhidhamma Piṭaka:** readers for Dhammasaṅgaṇī, Vibhaṅga, Dhātukathā,
  Puggalapaññatti, Kathāvatthu, Yamaka and Paṭṭhāna, subdivided according to
  each edition's structure.

Each Piṭaka gets an overview; each book gets a reader with stable hierarchical
references, navigation, text search, script/transliteration controls, and
edition-specific attribution. Verse and section shortcuts should work from the
site-wide search. Pāli text is the base layer; add translations or commentary
only after their separate text, translation and licence are verified.

## Delivery stages

Each book comes with every layer in `ADDING-A-TEXT.md`, the commentaries (the
Aṭṭhakathā on that book) included, shown as commentary under the text and never
mixed into it. That replaces what this plan says elsewhere about adding them later.

1. **Dhammapada (done):** import SuttaCentral's Pāli root text,
   validate its 26 vaggas and 423 verse numbers, render the Pāli in IAST and
   Devanagari, and test chapter/verse navigation and `Dhp n` search.
2. **Khuddaka Nikāya:** add its remaining works using the chosen recension's
   checklist, preserving each work's own internal divisions and numbering.
3. **Four principal Nikāyas:** add Dīgha, Majjhima, Saṃyutta and Aṅguttara with
   their complete internal book and discourse hierarchies.
4. **Vinaya Piṭaka:** import each book and its rule/case structure, retaining
   the edition's cross-references and separate Pātimokkha texts where
   appropriate.
5. **Abhidhamma Piṭaka:** import all seven treatises, including their
   edition-specific subdivisions and dense tables or matrices without
   flattening their structure.
6. **Optional wider library:** consider Aṭṭhakathā, Ṭīkā and other
   post-canonical Pāli works as a distinct, separately attributed collection.

Each stage must keep build freshness, internal-link/fragment, search-reference
and responsive-reader checks green before the next corpus batch is added.

## Source, rights and editorial controls

No whole-canon text source is assumed to have one blanket licence. Before
importing each book, inspect its complete source header, edition metadata,
licence and any scholarly-use or copyright notices. Do not copy a translation
or commentary based only on the age of its underlying text. Record source URLs,
copyright holders, contributors, licence, recension, import decisions and any
corrections in the importer and in Attributions; put a concise source/licence
credit on every reader page.

The pilot uses SuttaCentral's [Pāli root text in the `ms` edition](https://github.com/suttacentral/sc-data/tree/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/sc_bilara_data/root/pli/ms/sutta/kn/dhp),
pinned to revision `c36ef7d039acb7ec7b17ad0c0293b5a7755817c5`. SuttaCentral's
[licensing statement](https://suttacentral.net/licensing?lang=en) says original
Pāli texts are in the public domain. The importer validates all 26 source vagga
headings and boundaries, every number from 1 to 423, and contiguous source
segments. It omits source story headings and the identical duplicate of verse
416, while retaining the 26 colophons, a recitation marker, and the final
unnumbered uddāna separately. The English is Bhikkhu Sujato's translation from the same repository
(`translation/en/sujato`, CC0), which is aligned to the root text segment by
segment. The same repository has his translations of the four principal Nikāyas,
so each of those readers can have English from the start.
