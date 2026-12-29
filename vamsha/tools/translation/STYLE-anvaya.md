# The anvaya: style guide

An anvaya sets a verse's words in prose order, undoes the sandhi, and gives each word its meaning. It stands
under the verse on a non-commercial study site (vimal.my/vamsha), labelled as made by Claude, an AI model, and not
checked by a scholar. Its readers are learning to read the Sanskrit with it, so every word must be there, in its
right form, with the meaning it has in that verse. Being right matters more than being quick.

## The work

`A` stands for `node vamsha/tools/translation/anvaya.mjs`, run from the repository root.

1. `A show TEXT PART [FROM TO]` prints the verses, each with its id, its lines in IAST and the site's English (EN).
2. Work the verses out, then write the file: `vamsha/data/texts/anvaya/<key>/<chapter id>.txt` for a work in the catalogue,
   otherwise `vamsha/data/<text>/anvaya/<part>.txt`. Write the words and their meanings yourself, verse by verse, from
   the Sanskrit. No script may make them, and no published word-for-word translation may be looked up or used.
3. `A check TEXT PART` looks for every word in the verse by its sound, for stretches of the verse that no word covers, and for
   the usual slips of form. Mend what it finds: nearly always a word was left out or put in twice, or a form is wrong.
   It can be mistaken over a rare form or sandhi: then see that the word is right and leave it. Never bend a word, or
   add a false one, to please it. It cannot judge meanings or order: read your own lines over for those.
4. `A mend TEXT PART <<'EOF'` puts lines right: `[v12]`, `- the line as it stands`, `+ the line as it should be` (as many as you
   like, under each verse's id), `EOF`. To put a whole block in its place: `[v12]`, `*`, then all its lines.
5. Skip no verse and shorten none, however much it repeats another. Only a verse that describes a sexual act with a
   child is left out, and reported (`noAnvaya` in the catalogue). A law that names such an offence, or an age for
   marriage, is glossed plainly.
6. A second reader, who has not seen the work before, goes over all of it: `A read TEXT PART` prints the verses with their
   English and their anvaya. In the first sixteen works, one line in thirty-five had a small slip, and one in two hundred
   and twenty an error that would have misled a learner.

## The format

One text file for a chapter. A block for each verse, headed by its id exactly as `show` gives it; a line for each word,
`word = meaning`:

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

One space each side of a single `=`. No semicolons, angle brackets, markdown, comments, or full stops.

## The words

1. **Every word of the verse once, and nothing else.** A word that stands twice in the verse stands twice here.
   Particles (ca, eva, tu, hi, vai, ha, sma, iti) are words too.
2. **Undo the sandhi**: each word in the form it has when it stands alone. pāṇḍavāścaiva → pāṇḍavāḥ ca eva; 'pi → api;
   tac chrutvā → tat śrutvā; bhūtāny api → bhūtāni api; tasminn eva → tasmin eva; te 'bruvan → te abruvan;
   vāg eva → vāk eva; ubhāv api → ubhau api. A word that ends in ḥ alone ends in ḥ here (punaḥ, prātaḥ, antaḥ), and a
   final m is written m, not ṃ. Look at the grammar to tell what stood there: narā gacchanti is narāḥ, sa uvāca is
   saḥ, ta ūcuḥ is te, vana iva is vane, tasmā adāt is tasmai. Keep case, number and person: never a bare stem or a
   root.
3. **Compounds** stay one word, their members joined by hyphens, with one meaning for the whole: pāṇḍava-anīkam = the
   army of the Pāṇḍavas. Undo the sandhi between the members too, giving each the form it has alone: mahā-ātmā,
   parama-īśvaraḥ, jagat-nivāsaḥ, tat-parāyaṇāḥ, sat-śabdaḥ, vāk-kāya-mānasaḥ, tapaḥ-kriyāḥ, punaḥ-bhavaḥ, prāk-abhāvaḥ. Divide
   every compound, epithets too (mahā-vīram, cakra-pāṇiḥ). No hyphen after a prefix (upasaṅgamya; nirguṇaḥ, avidyā,
   sukṛtam, durlabhaḥ, atiprakāśaḥ), in a name (yudhiṣṭhiraḥ), before an ending or a suffix, or in what is simply one word.
   Two words that only stand side by side are not a compound (gantā āgantā).
4. **Prose order**: a vocative first; then the subject, with what describes it before it; then the object and the
   other cases with theirs, and absolutives where they belong; the verb last. A negative stands before what it denies.
   - **A relative clause comes first**, before the clause that answers it: yaḥ, yat, yāni, yadā, yathā … and then saḥ, tat, tadā,
     tathā, however the verse has them.
   - **Keep together what belongs together**: an adjective beside its noun, a genitive beside what it belongs to, a
     predicate beside its subject. Nothing may stand between that a reader could join to the wrong word.
   - **A particle keeps to its word**: ca, eva, api, tu, cit stay with the word they follow in the verse and stress.
   - In long prose take one sentence after another in the text's own order; where it is in prose order already, keep it.
5. **Grouping.** A line may hold two or three words that make one unit of sense: a noun with its ca or eva (kṛpaḥ ca =
   and Kṛpa), saḥ ha uvāca = he said, na eva = not at all. Otherwise one word to a line, and never a phrase.
6. **Words left to be understood** stand in round brackets, and only where the sentence does not stand without them:
   (he) before a vocative at the head of a sentence, (asti) = is, (saḥ) = he. Sparingly. Where a sentence runs over
   several verses, each verse has its own words only.
7. **A speaker's line** (śrībhagavān uvāca) is part of the verse: the first line of its block, in one piece.
8. IAST, small letters, ṃ for the anusvāra. No accents.

## The meanings

1. **Short, literal, and what the word means here.** Not a dictionary's list, not a commentary.
2. **The meaning shows the form**: dhīmatā = by the wise, hatvā = having killed, me = my, or to me, as the verse needs. A
   genitive is “of”, an instrumental “by” or “with” (or “than”, or “together with”), an adverb is an adverb (sphuṭam =
   clearly), a compound that describes something is “whose …”, “having …” or an adjective, not a statement.
3. An optative that lays down a rule is “should” or “let him”; one that defines or allows is “is” or “may be”. “Would be”
   is only for what is not so.
4. What you add that the word itself does not say goes in round brackets: pratītiḥ = (is) the notion.
5. Read in order, the meanings should make a stumbling English sentence that says what the verse says.
6. Plain modern English, British spelling. No capital at the start but for names.
7. **Names** in IAST with a capital (Kṛṣṇa, Yājñavalkya). A name for someone keeps its own form, with who is meant in
   brackets where a reader would not know: pārtha = O Pārtha (Arjuna). Kinds of beings and classes have small letters:
   rākṣasa, gandharva, brahmin, kṣatriya, śūdra.
8. **Terms**: dharma, yoga, karma (or action, by the sense), guṇa, brahman (Brahman; the priest, or the god Brahmā,
   where that is meant), ātman (self, or the Self when the supreme is meant), prakṛti (nature), puruṣa (person,
   spirit, by the sense). A thing with no English name keeps its own, with a word on it: darbha grass, soma.
9. The site's English stands beside the verse, so where it takes a word one way, keep to that unless the Sanskrit is
   against it. It is often free and sometimes wrong: then give the right sense. Do not copy its wording.
10. If the text looks corrupt, give the word it has, split as well as it can be, with its likeliest sense, and report the
    place. A plain slip of typing may be given in its right form.

## What second readers have had to mend most

- **A particle on the wrong word.** It stays on the word it follows in the verse, wherever that word is put: phalasiddhiś ca
  hetutaḥ is phala-siddhiḥ ca and hetutaḥ, never hetutaḥ ca; sukṛtenāpi karmaṇā is sukṛtena api, never karmaṇā api. And it has
  a meaning: a tu, hi, api, ca or eva is not left without one.
- **An “and”, a reason or a describing word that joins the wrong thing**, because of where it stands. Read the lines through
  in order, as an English sentence, and see what a reader would take with what.
- **A postposition after its noun**: saha, vinā, ṛte, prati, upari, antar go before it, as in English: vinā = without, bhāvaiḥ =
  the dispositions.
- **A case that does not show**: kāyasya = of the body, not “the body”. Where two words agree, the first in the order given has
  the “of”, “by” or “in”: gambhīrāyāḥ = of the Gambhīrā, saritaḥ = river. A locative absolute has its “when”: manasi ātma-sthe =
  when the mind, resting in the self.
- **A participle or a describing compound turned into a statement**: “claiming”, not “claims”.
- **A word of the main clause left before the relative clause.**
- **A ca that is only sandhi**: puṣpitāṃś cūta- is puṣpitān; no ca stands there.

## Sūtras

They are clipped, and count on the ones before. Give the words that are there; add in brackets only what a sūtra cannot
be read without. An ablative that gives a reason is “because of …”. A long compound is glossed as a whole.

## The Ṛgveda

- Its words are those of the padapāṭha, the old division of the text into words, in prose order, without its hyphens
  before endings, suffixes and prefixes (ṛṣi-bhiḥ: ṛṣibhiḥ), and with true compounds divided. A vowel that only the metre
  makes long is short (kila, śrudhi). ḻ stays as the verse has it. `A pada FILE` sets the anvaya against GRETIL's e-text of
  the padapāṭha (sa_RgvedasaMhitApadapATha.txt), which has slips of typing of its own: where it does not fit the verse,
  the verse is right.
- **A preverb goes with its verb**, before it on the same line, wherever it stands in the verse: pra vocam = I will proclaim,
  adhi sam avartata = arose. A preverb without a verb takes the verb it calls for, in brackets.
- Injunctives, subjunctives and aorists by the sense: “let …”, “may he …”, “has …”. Names of rare things by the sense
  Griffith gives them, unless the word is plainly something else.

## A text whose file runs its words together

- Some e-texts write words together across sandhi, as Devanagari does (satyaṃ paraṃ dhīmahi, papracchuridam, śrotum
  icchāmahe): divide them all.
