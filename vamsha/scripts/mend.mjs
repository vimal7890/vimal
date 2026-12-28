/* What GRETIL's files of the commentaries (and a few lines of the Harivaṃśa) need before they
 * can be set as Sanskrit. The importers pass every text through mend(), so nothing here is
 * done by hand in data/:
 *
 *   mend("gita/sridhara", text)
 *
 * - SLIPS: signs the files lost (ī̀a for ā, q for ṝ, æ for an avagraha), words mistyped, and
 *   the typists' and editors' own notes, taken out. An import stops if one of them is no longer
 *   in its file (unused()).
 * - cited(): the works that a commentator quotes, named in full instead of by an abbreviation
 *   that Devanagari cannot carry: "[BAU 4.4.22]" is "[Bṛhadāraṇyakopaniṣad 4.4.22]".
 * - avagraha(): that sign where it belongs.
 * - one dash (—) for "-", "--" and "---" between words, one ellipsis (…) for a row of dots.
 * - spaced(): a space after a comma and its like.
 * - a final m before a vowel is m, not ṃ, as in the verses.
 *
 * The single slips, one word at a time, are in data/slips-gita.json, and go in before the rules here.
 * (Rules for files that are no longer used are in git at 5e5795eb1.) */
import fs from "node:fs";
import { beforeVowel } from "./slips.mjs";

const SLIPS = {
    "gita/sankara": [
        ["āsane vā ' 'sa iti", "āsane vā''sa iti"],
        [/\|?\[\*NOTE: This last sentence not found in all editions\.\]\s*(?=\|\|)/, ""],
        [/\s*\[\*NOTE: Numbering of this adhyaya out of tune[^\]]*\]\s*/, "\n\n"], [/\s*\[\*NOTE: BhG 18 not included!\]/, ""],
        [/-\s*o\)O\(o\s*-\s*/g, ""], [/\n*\|\|5\|\|\n+(?=\(śaṅkarācārya)/, "\n\n"],
        [/\n*\((?:śrī|bhagavat-pāda-śrī|śaṅkar|śāṅkar)[^)\n]*bhāṣya[mḥ]\)\s*/g, (m) => (/^\n/.test(m) ? "\n\n" : " ")], // the title, printed again at a chapter's end
        ["Mabh", "Mbh"], ["MahāŚā 241.6", "Mbh 12.241.6"], ["Mahā. Strī. 2.13", "Mbh 11.2.13"], ["Taitt.Bhā.", "TaittB"], ["Nirukti", "Nirukta"], ["Mbh 12 208.8", "Mbh 12.208.8"],
        ["āha - -prīti", "āha - prīti"], ["ucyate ]", "ucyate]"],
    ],
    "gita/ramanuja": [
        // quotation marks that the file leaves out
        ["paramaṃ padam // iti paravidyā", 'paramaṃ padam //" iti paravidyā'], ['mayopadiṣṭam, "tadyuktakarmaṇi', "mayopadiṣṭam, tadyuktakarmaṇi"],
        ["nirviṣayaṃ manaḥ // iti //", 'nirviṣayaṃ manaḥ //" iti //'], ["labhate parām // iti saṃkṣipya", 'labhate parām //" iti saṃkṣipya'],
        ['pūrvoktajñānitvāt, bhūmir āpaḥ" ity', 'pūrvoktajñānitvāt, "bhūmir āpaḥ" ity'], ["teṣu te mayi // iti prakṛtidvayasya", 'teṣu te mayi //" iti prakṛtidvayasya'],
        ["paramāṃ gatim // ity anantaram", 'paramāṃ gatim //" ity anantaram'], ["jñānadīpena bhāsvatā // iti //", 'jñānadīpena bhāsvatā //" iti //'],
        ['sāpekṣatvāt", na karmāvibhāgād', 'sāpekṣatvāt", "na karmāvibhāgād'], ["māyinaṃ tu mheśvaram // iti //", 'māyinaṃ tu maheśvaram //" iti //'],
        ["nāśantamānaso", "nāśāntamānaso"], ["prajñānenainam āpnuyāt // ityādi", 'prajñānenainam āpnuyāt //" ityādi'],
        ["mano budhir eva ca / ahaṃkāra itīyaṃ me bhinnā prakṛtir aṣṭadhā // ityādinā", 'mano buddhir eva ca / ahaṃkāra itīyaṃ me bhinnā prakṛtir aṣṭadhā //" ityādinā'], ['sarvabhūtāśayasthitaḥ", ādityānām', 'sarvabhūtāśayasthitaḥ", "ādityānām'],
        ["sa me yuktatamo mataḥ // ity atroktam", 'sa me yuktatamo mataḥ //" ity atroktam'], ['viddhy anādī ubhāv api "mama yonir', 'viddhy anādī ubhāv api", "mama yonir'],
        ["ity ārabhya, yo 'kṣaram antare", 'ity ārabhya, "yo \'kṣaram antare'], ['jñānabalakriyā ca, "vijñātāram', 'jñānabalakriyā ca", "vijñātāram'],
        ['paśyanti sūrayaḥ, "te ha nākaṃ', 'paśyanti sūrayaḥ", "te ha nākaṃ'],
        ['pratiṣṭhitā"+iti', 'pratiṣṭhitā" iti'], ["ih+eva", "ihaiva"], ["asminn+eveti", "asminn eveti"], [/ā ?\+[aā]/g, "ā"],
        [/evo=\s*pādeyam/, "evopādeyam"], ["punar pi", "punar api"], ["bhavanti,;", "bhavanti;"], ["viduḥ ,,, te", "viduḥ ... te"], ["phalaviśeṣaḥ.", "phalaviśeṣaḥ;"],
    ],
    "gita/sridhara": [
        ["tṛṣṇāprāpter 'rthe", "tṛṣṇāprāpte 'rthe"], ["praṇavā̆bhyāsam", "praṇavābhyāsam"], ["prabhāva`aprapañcayiṣyan", "prabhāvaṃ prapañcayiṣyan"], ["xexam", "yeyam"], ["śreṣī̀oham", "śreṣṭham"], ["sattva- rajaḥ", "sattva-rajaḥ"], ["rajas- tamaḥ", "rajas-tamaḥ"],
        [/\n*\|\|1[012]\|\|\s*$/, ""],
    ],
    "gita/madhusudana": [
        ["jīvenā ' 'tmanā ' ' nupraviśya", "jīvenā''tmanā''nupraviśya"], ["bodhanen 'tiprasaṅgaḥ", "bodhane 'tiprasaṅgaḥ"],
        [/ā̆/g, "ā", "jñānādhikāram"], ["bhāta-bhāvodbhava", "bhūta-bhāvodbhava"], [/ æ(?=[ep])/g, " '"], ["āropit## |", "āropite |"], ["phalaṃ ##ṣṭāśva", "phalaṃ naṣṭāśva"],
        [/thī̀a/g, "thā"], ["kāraī̀ea", "kāraṇa"], [/ānī̀am/g, "ānām"], ["viṣayatv}at parm}atum", "viṣayatvāt parimātum"], ["na t”pekṣitavān", "na tūpekṣitavān"], ["vyavahāre,pi", "vyavahāre 'pi"],
        ["BAU 3.7.3 ff", "BAU 3.7.3-23"], ["(MD 4.3.4)", "(Vs 4.3.4)"], ["Bṛhad-vāmanaP 1.4.874", "Bṛhat.Vā 1.4.874"], ["YajuḥK 1.8.5, ", ""], [/ ?\[\]/g, ""], [/\|\|\|/g, "||"], ["āsīd.. ekam", "āsīd ekam"],
        ["bālukā- vivarjite", "bālukā-vivarjite"], ["āśaṅkya- ananya", "āśaṅkya - ananya"], [/\n*\|\|1[12]\|\|\s*$/, ""],
    ],
    "gita/visvanatha": [
        ["vrata-tapo- 'dhvaraiḥ", "vrata-tapo-'dhvaraiḥ"], [/ā̆/g, "ā"], ["tawsyām", "tasyām"], ["avyayātmāà", "avyayātmā"], ["æneneti", "'neneti"], ["sandhyopāsanādi# akarmaṇaḥ", "sandhyopāsanādi | akarmaṇaḥ"], ["yatayo |pi", "yatayo 'pi"],
        ["ruddha- sroto", "ruddha-sroto"], ["koṭi- koṭīṣv", "koṭi-koṭīṣv"], ["VEṛṣE ity", "sāttvikaḥ kārako 'saṅgī rāgāndho rājasaḥ smṛtaḥ | tāmasaḥ smṛti-vibhraṣṭo nirguṇo mad-apāśrayaḥ [BhP 11.25.26] ity"], ["īkṣ(y)ate", "īkṣyate"], [/\n*\|\|\d+\|\|\s*$/, "", "a chapter's number after its last comment"],
    ],
    "gita/baladeva": [
        // quotation marks that the file leaves out
        ["brahma-sadanam ity ādi-śravaṇād", 'brahma-sadanam" ity ādi-śravaṇād'],
        ["ato 'not 'pi", "ato 'nto 'pi"], ["yathā̆akula", "yathā kula"], ["jī̀iānī", "jñānī"], ["prabhāva`acābhidhāsyann", "prabhāvaṃ cābhidhāsyann"], ["abhīṣā̆tāni", "abhīṣṭāni"], ["tathī̀a", "tathā"], ["bubhī̀uṣā", "bubhūṣā"], ["tamo ætaḥ", "tamo 'taḥ"],
        ["p”ryann", "pūrayann"], [/ \[\?\]/g, ""], ["GTU 2.79?", "GTU 2.79"], ["parāt tat tac chakteḥ (? parāt tac-chruteḥ, 2.3.40)", "parāt tu tac-chruteḥ (Vs 2.3.40)"], ["yajña-dattasya,, pitā", "yajña-dattasya, pitā"],
        ["āha- vikāra", "āha - vikāra"], ["saṅkalpatā -lakṣaṇena", "saṅkalpatā-lakṣaṇena"], ["vastu -yāthātmya", "vastu-yāthātmya"], 
    ],
    harivamsha: [
        [/\+ \+/g, ""], [/^\+|\+(?= ?\||$)/g, ""], ["vasasi*iha", "vasasīha"], ["tava*anugāḥ", "tavānugāḥ"], [/(?<=[ṃā])\*(?=\s)/g, ""], ["ām_āsa", "ām āsa"], [/ \((?:sic|\?)\)/g, ""],
        ["(gargaś ca) [gargo]", "gargo"], [/\[(pra|hi|nūnaṃ)\]/g, "$1"], ["bhāṇd.aṃ", "bhāṇḍaṃ"], ["vīrah. sa", "vīraḥ sa"], ["dhvajāh.", "dhvajāḥ"], ["śūrasenā? śaśāsa", "śūrasenāñ śaśāsa"], [/^\. (?=yāny ahaṃ)/, ""],
    ],
};

const { _about, ...lists } = JSON.parse(fs.readFileSync(new URL("../data/slips-gita.json", import.meta.url), "utf8"));
for (const [key, list] of Object.entries(lists)) SLIPS[`gita/${key}`] = [...list, ...(SLIPS[`gita/${key}`] || [])];

/** The avagraha where it belongs: the r or ṃ that Devanagari writes above a letter comes after it
 *  ("yor'thaḥ" is yo 'rthaḥ), and no space ("lomaśo ' haṃ"). */
export const avagraha = (text) => text.replace(/([eo])([rṃ]) ?'(?=\p{L})/gu, "$1 '$2").replace(/([eo]) ' (?=\p{L})/gu, "$1 '");

/* Each work under every abbreviation the files have for it, the longer ones first, and its name. */
const WORKS = [
    [/bṛhat\.?\s*vā\.?/, "Bṛhadāraṇyakavārttika"], [/bṛh\. vā\. sa\./, "Sambandhavārttika"], [/bau/, "Bṛhadāraṇyakopaniṣad"],
    [/chā(?:nd)?u?/, "Chāndogyopaniṣad"], [/śvetu/, "Śvetāśvataropaniṣad"], [/kaṭha?u/, "Kaṭhopaniṣad"], [/[mṃ]uṇḍu/, "Muṇḍakopaniṣad"],
    [/taittu/, "Taittirīyopaniṣad"], [/īśau|īśopaniṣad|īśo/, "Īśopaniṣad"], [/kenau/, "Kenopaniṣad"], [/praśnau/, "Praśnopaniṣad"],
    [/[mṃ]nāu|mahānāru?|mahānārāyaṇau|mahānārāyaṇa upaniṣad|mahānā/, "Mahānārāyaṇopaniṣad"], [/gtu/, "Gopālatāpanyupaniṣad"], [/nāu/, "Nārāyaṇopaniṣad"], [/jāvāu/, "Jābālopaniṣad"],
    [/[mṃ]ā\. ?kā\./, "Māṇḍūkyakārikā"], [/vs\.?|bs/, "Brahmasūtra"], [/gītā/, "Gītā"], [/bhp/, "Bhāgavatapurāṇa"], [/vip/, "Viṣṇupurāṇa"], [/skandap(?: kāśī-khaṇḍe)?/, "Skandapurāṇa"],
    [/[mṃ]bh/, "Mahābhārata"], [/hv/, "Harivaṃśa"], [/manus?\.?/, "Manusmṛti"], [/parāśara-smṛti/, "Parāśarasmṛti"], [/yajñ\.|yājñavalkya/, "Yājñavalkyasmṛti"], [/yoga?s|ys/, "Yogasūtra"], [/pāṇ/, "Aṣṭādhyāyī"],
    [/rv|ṛk/, "Ṛgveda"], [/yajuḥ/, "Yajurveda"], [/taitt\.? ?br?\.?/, "Taittirīyabrāhmaṇa"], [/taitt[āa]/, "Taittirīyāraṇyaka"], [/taitts/, "Taittirīyasaṃhitā"], [/ai\. ?ā\./, "Aitareyāraṇyaka"],
    [/śatapathab/, "Śatapathabrāhmaṇa"], [/lbhāg/, "Laghubhāgavatāmṛta"], [/brs/, "Bhaktirasāmṛtasindhu"], [/sa\. ?k\./, "Sāṃkhyakārikā"], [/nyāyad/, "Nyāyasūtra"], [/saṃ\. ?śārī/, "Saṃkṣepaśārīraka"], [/[mṃ]ī\. ?da/, "Mīmāṃsāsūtra"],
    [/śaṅkara-bhāṣya/, "Śaṅkarabhāṣya"], [/nirukta/, "Nirukta"], [/gautama-dharma-sūtra/, "Gautamadharmasūtra"], [/baudh[aā]yana-dharma-sūtra/, "Baudhāyanadharmasūtra"], [/ap\. ?śr\. ?s\./, "Āpastambaśrautasūtra"], [/puruṣa-bodhinī/, "Puruṣabodhinī"],
];
const NAMED = new Map(), named = (w) => {
    if (!NAMED.has(w)) { const l = w.toLowerCase(); NAMED.set(w, WORKS.find(([re]) => new RegExp(`^(?:${re.source})$`).test(l))); }
    return NAMED.get(w)?.[1];
};
/** Every reference in brackets with its work named in full and its numbers as "4.4.22". */
const cited = (text) => text.replace(/([[(])([^[\]()]{1,160})([\])])/g, (all, a, inside, b) => {
    const s = inside.replace(/(\d)\s*[/,]\s*(?=\d)/g, (m, d, i, t) => (/,\s/.test(m) ? m : `${d}.`)).replace(/(\d)\s*[-–]\s*(?=\d)/g, "$1–").replace(/\s+/g, " ").trim();
    let known = false;
    const parts = s.split(/\s*[;,]\s*/).map((p) => {
        const m = /^(\D*?)\s*(\d[\d.–]*[ab]?)?\.?$/u.exec(p), w = m && m[1] && (named(m[1].trim()) || named(`${m[1].trim()}.`));
        if (w) known = true;
        return w ? w + (m[2] ? ` ${m[2]}` : "") : p;
    });
    return known || /^[\d.–]+(?:; ?[\d.–]+)*$/.test(s) ? a + parts.join("; ") + b : all;
});

const dashes = (text) => text
    .replace(/(^|[ \n])-+(?=[ \n]|$)/g, "$1—").replace(/([^\s-])-{2,}(?=\s|$)/g, "$1 —").replace(/(\s)-{2,}(?=\S)/g, "$1— ").replace(/([^\s-])-{2,}(?=[^\s-])/g, "$1 — ")
    .replace(/([^\s—]) ?—(?=\S)/g, "$1 — ").replace(/—(?: —)+/g, "—");
/** A hyphen that touches one word only: a dash too, once the compounds broken in two are mended (SLIPS). */
const loose = (text) => text.replace(/([^\s\d-])-(?=\s|$)/g, "$1 —").replace(/(\s)-(?=[^\s\d-])/g, "$1— ").replace(/(\?|\/|\||")\s*-(?=\S)/g, "$1 — ");

/** The space a mark needs, where a file leaves it out or has it on the wrong side: after a comma, a semicolon, a question
 *  mark; round a dash, a daṇḍa, a reference in brackets. (Quotation marks are seen to when the page is made: quoted().) */
export const spaced = (text) => dashes(text.replace(/—{2,}/g, "—").replace(/(?<=[^\s—])—(?=\s|$)/g, " —"))
    .replace(/(?<=\S)[^\S\n]+(?=[;,](?:\s|$|["\p{L}]))/gu, "").replace(/([;,?!])(?=[\p{L}'])/gu, "$1 ")
    .replace(/(?<=[\p{L}\p{M}])(\/\/?|\|\|?)(?=["\s]|$)/gu, " $1").replace(/(?<=\s)(\/\/?|\|\|?)(?=[\p{L}[(])/gu, "$1 ")
    .replace(/(?<=[\p{L}\p{M}/|])(\[[^\]\n]*\d[^\]\n]*\])/gu, " $1").replace(/(\[[^\]\n]*\d[^\]\n]*\])(?=\p{L})/gu, "$1 ");

const used = new Set();
export function mend(work, text) {
    let t = text.normalize("NFC").replace(/(?<=^|\s|asaṃ)k p(?=t)/g, "kḷp"); // a lost ḷ
    (SLIPS[work] || []).forEach(([from, to], i) => { const was = t; t = typeof from === "string" ? t.split(from).join(to) : t.replace(from, to); if (t !== was) used.add(`${work} ${i}`); });
    if (work === "harivamsha") return t;
    t = cited(avagraha(t)).replace(/\.{2,}/g, "…").replace(/,,/g, ",");
    // a compound of the four commentaries broken by a space ("pūjya- pūjya-pūjā") is one again
    if (/^gita\/(?:sridhara|madhusudana|visvanatha|baladeva)$/.test(work)) t = t.replace(/([\p{L}\p{M}])- (?=\p{L})/gu, "$1-");
    return beforeVowel(spaced(loose(t))).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
/** The slips of these works that nothing needed: the file has changed, or the entry is wrong. */
export const unused = (...works) => works.flatMap((w) => (SLIPS[w] || []).filter((s, i) => s[2] !== 0 && !used.has(`${w} ${i}`)).map((s) => `${w}: ${s[0]}`));
