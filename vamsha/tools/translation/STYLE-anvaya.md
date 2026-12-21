# The anvaya: style guide

An anvaya sets a verse's words in prose order, undoes the sandhi, and gives each word
its meaning. It is shown on a non-commercial study site (vimal.my/vamsha) under the
verse, labelled as made by Claude, an AI model, and not checked by a scholar. Its
readers are learning to read the Sanskrit (or Pāli) with it, so every word must be
there, in its right form, with the meaning it has in that verse.

## The format

One text file per chapter (part), `vamsha/data/<text>/anvaya/<part>.txt`. A block per
verse, headed by its id exactly as the input gives it; a line per word, `word = meaning`:

    [v1]
    dhṛtarāṣṭraḥ uvāca = Dhṛtarāṣṭra said
    (he) sañjaya = O Sañjaya
    dharma-kṣetre = on the field of dharma
    kuru-kṣetre = at Kurukṣetra
    samavetāḥ = assembled
    yuyutsavaḥ = eager to fight
    māmakāḥ = my people
    pāṇḍavāḥ ca eva = and the sons of Pāṇḍu too
    kim = what
    akurvata = did they do

One space each side of a single `=`. No semicolons, no angle brackets, no markdown,
no comments, no full stop at the end of a line.

## The words

1. **Every word of the verse, once, and nothing else.** A word that stands twice in the
   verse stands twice here. Particles (ca, eva, tu, hi, vai, ha, iti) are words too.
2. **Undo the sandhi.** Each word in the form it has standing alone: pāṇḍavāścaiva →
   pāṇḍavāḥ ca eva; kimakurvata → kim akurvata; 'pi → api; tānbravīmi → tān bravīmi.
   Nominatives and the like end in ḥ, not s or r (punaḥ, prātaḥ); a final m is written
   m, not ṃ (vacanam). Keep case, number and person: never a bare stem or a root.
3. **Compounds** stay one word, their members joined by hyphens, with one meaning for
   the whole: pāṇḍava-anīkam = the army of the Pāṇḍavas. Undo the sandhi between members
   where that is clear (bhīma-arjuna-samāḥ, mahā-rathaḥ). Do not hyphenate prefixes
   (upasaṅgamya), names (duryodhanaḥ), or a word that is simply one word.
4. **Prose order**: a vocative first; then the subject with what describes it before it;
   then the object and other cases with theirs, and absolutives where they belong; the
   verb last. A relative clause (yaḥ, yat, yadā, yathā) comes before the clause that
   answers it (saḥ, tat, tadā, tathā). A negative stands before its verb. In a long prose
   passage take one sentence after another in the text's own order, and set in prose
   order within each; where the text is already in prose order, keep it.
5. **Grouping.** A line may hold two or three words that make one unit of sense: a noun
   with its ca or eva (kṛpaḥ ca = and Kṛpa), saḥ ha uvāca = he said, na eva = not at all.
   Otherwise one word to a line. Never a whole phrase or clause.
6. **Words left to be understood** go in round brackets, and only where the sentence
   does not stand without them: (he) before a vocative at the head of a sentence, (asti) =
   is, (bhavati), (saḥ) = he. Bracketed words are not looked for in the verse. Use them
   sparingly.
7. **Speaker lines** (śrībhagavān uvāca) are part of the verse: the first line of its
   block, in one piece.
8. IAST throughout, lower case, ṃ for the anusvāra. **Pāli** follows the text's own
   letters (ṁ, ḷ), lower case; its niggahīta stays ṁ at the end of a word
   (padaṁ), and sandhi is undone the same way (nāhaṁ → na ahaṁ, cakkaṁva → cakkaṁ iva).

## The meanings

1. **Short, literal and contextual**: the meaning the word has in this verse, in its
   grammatical form: dhīmatā = by the wise, hatvā = having killed, me = my or to me as the
   verse needs. Not a dictionary's list of senses, not a commentary.
2. The meanings, read in order, should make sense as a stumbling English sentence.
3. Plain modern English, no archaisms. No capital at the start except for names.
4. **Names** in IAST, capitalised (Kṛṣṇa, Arjuna, Yājñavalkya). A name for someone keeps
   its own form, with who is meant in brackets when a reader would not know:
   pārtha = O Pārtha (Arjuna), hṛṣīkeśaḥ = Hṛṣīkeśa (Kṛṣṇa).
5. **Terms**: dharma, yoga, karma (or action, by the sense), guṇa, brahman (Brahman; the
   priest or the god Brahmā where that is meant), ātman (self, or the Self when the
   supreme is meant), prakṛti (nature), puruṣa (person, spirit, by the sense).
   In Pāli: dhamma, nibbāna (Nibbāna), kamma, bhikkhu (mendicant), arahant.
6. Where the English on the site takes a word one way, keep to that unless the Sanskrit
   is plainly against it: the reader has both in view. Do not copy its wording;
   Besant's English in particular is of 1922.
7. If the text itself looks corrupt, give the word the site's text has, split as well as
   it can be, with its likeliest sense, and report the place. A plain slip of typing
   (jayatyi, brāmaṇaḥ) may be given in its right form (jayati, brāhmaṇaḥ).

## Checking

    node vamsha/tools/translation/anvaya.mjs show TEXT PART        the verses, with the site's English
    node vamsha/tools/translation/anvaya.mjs check TEXT PART       after writing the file

The check looks for every word in the verse by its sound, and for stretches of the
verse that no word covers. Mend what it reports: nearly always a word was left out, or
put in twice, or a form is wrong. It can be mistaken over a rare sandhi: then see that
the word is right, never bend a word or add a false one to please it, and report the
place. It cannot judge meanings or order: read your own lines over for those.

## The Bhāgavata

- Names and terms as in `STYLE-bhagavata.md`, rules 4 and 5. Its English is this site's own,
  so the anvaya may agree with it word for word where that is the literal sense.
- `show` prints the site's notes on doubtful places under a verse. Where a note gives a
  reading ("read …"), the anvaya gives that word, so that all three say the same, and
  the check accepts it. If the site's English is plainly wrong, give the right sense and
  report the place: the English is then mended too.
- A vocative that opens a verse takes "(he)" before it: (he) mune = O sage.
- The e-text runs words together across sandhi (satyaṃ paraṃ dhīmahi, papracchuridam,
  śrotum icchāmahe): divide them all.
