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
 *   that Devanagari cannot carry: "[BAU 4.4.22]" and "(bṛ.u.4 / 4 / 22)" are both
 *   "Bṛhadāraṇyakopaniṣad 4.4.22".
 * - avagraha(), quotations(): two habits of the files with Śaṅkara on the Upaniṣads.
 * - one dash (—) for "-", "--" and "---" between words, one ellipsis (…) for a row of dots.
 * - spaced(), closed(): a space after a comma and its like, and one form for the number that closes a comment.
 * - a final m before a vowel is m, not ṃ, as in the verses.
 *
 * The single slips, one word at a time, are in data/slips-upanisad.json (Śaṅkara on the Upaniṣads)
 * and data/slips-gita.json (the six commentaries on the Gītā), and go in before the rules here. */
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
    "upanisad/brhadaranyaka": [
        [/\(\? ?\)/g, ""], ["svam (ātmānam) apīto", "svam apīto"], ["vina(naṃ)ṣṭuṃ", "vinaṃṣṭuṃ"], ["//22..//", "//22//"], ["cet! na", "cet, na"],
        ["prakāśyate / to tvaipaniṣadam", "prakāśyate / taṃ tvaupaniṣadam"], [/^ADHYAYA \d$/, ""], ["4 -14", "4-14"],
        [/(?<=\(tai\.u\.2 \/ 1 \/ 1) \/ (?=\))/g, ""], ["gītā.4", "gītā 4"],
        ["'kuruteti:", "'kuruteti"], ["/ di pārivrājyam", "/ yadi pārivrājyam"],
        // letters taken for others that look like them, all through the file
        [/ttk/g, "kt"], [/(?<=viru|[bv]u|bo|śra|śu|ba|sami|ṣi|[^ā]si|khānuvi)dv/g, "ddh"], [/vuddh/g, "buddh"], [/vidhn/g, "vighn"], [/amiprāy/g, "abhiprāy"], [/śaḍk/g, "śaṅk"], [/vipay/g, "viṣay"], [/apu(?= )/g, "api"], [/cv/g, "ttv"], [/(?<= )ithi(?= )/g, "iti"],
    ],
    "upanisad/aitareya": [["(bṛ,u.", "(bṛ.u."]],
    "upanisad/chandogya": [
        ["yajūṃ#yeva", "yajūṃṣyeva"], ["vā#agvartanīṃ", "vāgvartanīṃ"], ["úāṇaśarīranetā", "prāṇaśarīranetā"], ["IN REE NICHT ZULÄSSIGE ZEICHEN:", ""],
        ["etaṃ (tamu eva) mukhyaṃ", "etaṃ mukhyaṃ"], ["vivṛtā[vivṛttā]", "vivṛtā"], ["dakṣiṇā(ṇa) diksambandhācca", "dakṣiṇadiksambandhācca"], ["divā(dyvā) kāśayos", "dyvākāśayos"],
        ["āstīrṇāni (na) dṛśyante", "āstīrṇāni dṛśyante"], ["bhūtastana (nya) pāna", "bhūtastanyapāna"], ["pratibhāntīti (taṃ hovāca) yathā", "pratibhāntīti taṃ hovāca yathā"], ["ulbaṃ (sa) samegho", "ulbaṃ sa megho"],
        [/[()](?=vyabhicarati tvaśvaṃ)|(?<=vā gām)\)/g, ""], [/[()](?=te cā'huḥ)|(?<=dhanasyeti)\)/g, ""], ["nivṛtte:,sa", "nivṛtteḥ, sa"], ["saptavidh.am", "saptavidhaṃ"], ["na as/iṣyāmi iti", "nāśiṣyāmi iti"], [/(?<=brahmavarcasy|tejasvy): annādo/g, " annādo"],
    ],
    "upanisad/mandukya": [[/\s*\(iti māṇḍūkyamūlamantrabhāṣyam\)/, ""]],
    "upanisad/svetasvatara": [[/ %$/, ""]],
    harivamsha: [
        [/\+ \+/g, ""], [/^\+|\+(?= ?\||$)/g, ""], ["vasasi*iha", "vasasīha"], ["tava*anugāḥ", "tavānugāḥ"], [/(?<=[ṃā])\*(?=\s)/g, ""], ["ām_āsa", "ām āsa"], [/ \((?:sic|\?)\)/g, ""],
        ["(gargaś ca) [gargo]", "gargo"], [/\[(pra|hi|nūnaṃ)\]/g, "$1"], ["bhāṇd.aṃ", "bhāṇḍaṃ"], ["vīrah. sa", "vīraḥ sa"], ["dhvajāh.", "dhvajāḥ"], ["śūrasenā? śaśāsa", "śūrasenāñ śaśāsa"], [/^\. (?=yāny ahaṃ)/, ""],
    ],
};

for (const of of ["upanisad", "gita"]) {
    const { _about, ...lists } = JSON.parse(fs.readFileSync(new URL(`../data/slips-${of}.json`, import.meta.url), "utf8"));
    for (const [key, list] of Object.entries(lists)) SLIPS[`${of}/${key}`] = [...list, ...(SLIPS[`${of}/${key}`] || [])];
}

/** The avagraha where it belongs: the r or ṃ that Devanagari writes above a letter comes after it
 *  ("yor'thaḥ" is yo 'rthaḥ), and no space ("lomaśo ' haṃ"). */
export const avagraha = (text) => text.replace(/([eo])([rṃ]) ?'(?=\p{L})/gu, "$1 '$2").replace(/([eo]) ' (?=\p{L})/gu, "$1 '");
/** One sign typed for the avagraha and for quotation marks. An avagraha follows e, o or ā and goes before a letter. The
 *  others are marks: one at the end of a word or before "iti" closes a quotation, and the last one that began a word opened it. */
function quotations(text, work) {
    const marks = []; let open = -1;
    const stop = (i) => { throw new Error(`${work}: is the apostrophe an avagraha or a quotation mark? …${text.slice(Math.max(0, i - 60), i + 40)}…`); };
    for (const { index: i } of text.matchAll(/(?<!')'(?!')/g)) {
        const before = text.slice(0, i).replace(/"$/, ""), after = text.slice(i + 1), vowel = /[eo][23]?\s*$|ā[23]?$/.test(before); // 2 and 3 mark a drawled vowel
        if (/^(?:$|[^\p{L}]|it[iyī])/u.test(after) ? !(/[eo]\s+$/.test(before) && /^\s+(?!iti)\p{L}/u.test(after)) : /[iīea]$/.test(before) && /^t(?:i(?!\p{L})|y)/u.test(after)) {
            if (open < 0) stop(i);
            marks.push(open, i); open = -1;
        } else if (!vowel) { if (open >= 0) stop(open); open = i; }
    }
    if (open >= 0) stop(open);
    return marks.sort((a, b) => b - a).reduce((t, i) => `${t.slice(0, i)}"${t.slice(i + 1)}`, text);
}

/* Each work under every abbreviation the files have for it, the longer ones first, and its name in Sanskrit and (where that is another) in English. */
const WORKS = [
    [/bṛhat\.?\s*vā\.?/, "Bṛhadāraṇyakavārttika", "Bṛhadāraṇyaka Vārttika"], [/bṛh\. vā\. sa\./, "Sambandhavārttika", "Sambandha Vārttika"], [/b[ṛa]u|bāu|bṛh?a?\. ?u\.?/, "Bṛhadāraṇyakopaniṣad", "Bṛhadāraṇyaka Upaniṣad"],
    [/chā(?:nd)?u?|chu|cha?ā?\. ?u\./, "Chāndogyopaniṣad", "Chāndogya Upaniṣad"], [/śvetu|śvu|śve\. ?u\./, "Śvetāśvataropaniṣad", "Śvetāśvatara Upaniṣad"], [/kaṭha?u|kau|ka\. ?u\.?/, "Kaṭhopaniṣad", "Kaṭha Upaniṣad"], [/[mṃ]uṇḍu|mu\. ?u\.|mu/, "Muṇḍakopaniṣad", "Muṇḍaka Upaniṣad"],
    [/taittu|tai\. ?u\./, "Taittirīyopaniṣad", "Taittirīya Upaniṣad"], [/īśau|īśopaniṣad|īśo|īś[āa]\.(?:u\.)?|īu|ī\. ?u\./, "Īśopaniṣad", "Īśa Upaniṣad"], [/kenau|ke\. ?u\./, "Kenopaniṣad", "Kena Upaniṣad"], [/praśnau|praśu|pra\. ?u\./, "Praśnopaniṣad", "Praśna Upaniṣad"], [/aitu|ai\. ?u\./, "Aitareyopaniṣad", "Aitareya Upaniṣad"],
    [/[mṃ]nāu|mahānāru?|mahānārāyaṇau|mahānārāyaṇa upaniṣad|mahānā|mahā\. ?u\./, "Mahānārāyaṇopaniṣad", "Mahānārāyaṇa Upaniṣad"], [/gtu/, "Gopālatāpanyupaniṣad", "Gopālatāpanī Upaniṣad"], [/nāu/, "Nārāyaṇopaniṣad", "Nārāyaṇa Upaniṣad"], [/jāvāu|jā\. ?u\./, "Jābālopaniṣad", "Jābāla Upaniṣad"],
    [/kṣu|kauṣī\. ?u?\.?|kau\. ?u\./, "Kauṣītakyupaniṣad", "Kauṣītaki Upaniṣad"], [/kaivalya\./, "Kaivalyopaniṣad", "Kaivalya Upaniṣad"], [/maitryu\./, "Maitryupaniṣad", "Maitrī Upaniṣad"], [/nṛsi\. ?pū\./, "Nṛsiṃhapūrvatāpanyupaniṣad", "Nṛsiṃhapūrvatāpanī Upaniṣad"],
    [/māṇḍū\. ?kā\.|[mṃ]ā\. ?kā\./, "Māṇḍūkyakārikā", "Māṇḍūkya Kārikā"], [/mā\. ?u\./, "Māṇḍūkyopaniṣad", "Māṇḍūkya Upaniṣad"], [/vs\.?|bs/, "Brahmasūtra", "Brahma Sūtra"], [/gītā|bhg/, "Gītā"], [/bhp/, "Bhāgavatapurāṇa", "Bhāgavata Purāṇa"], [/vip/, "Viṣṇupurāṇa", "Viṣṇu Purāṇa"], [/skandap(?: kāśī-khaṇḍe)?/, "Skandapurāṇa", "Skanda Purāṇa"],
    [/[mṃ]bh/, "Mahābhārata"], [/hv|hari\./, "Harivaṃśa"], [/manus?\.?/, "Manusmṛti"], [/parāśara-smṛti/, "Parāśarasmṛti", "Parāśara Smṛti"], [/yajñ\.|yājñavalkya/, "Yājñavalkyasmṛti", "Yājñavalkya Smṛti"], [/yoga?s|ys/, "Yogasūtra", "Yoga Sūtra"], [/pāṇ/, "Aṣṭādhyāyī"],
    [/rv|ṛk|ṛ\. ?saṃ\./, "Ṛgveda"], [/yajuḥ\.saṃ\.|yaju[ḥ.]/, "Yajurveda"], [/taitt\.? ?br?\.?/, "Taittirīyabrāhmaṇa", "Taittirīya Brāhmaṇa"], [/taitt[āa]/, "Taittirīyāraṇyaka", "Taittirīya Āraṇyaka"], [/taitts/, "Taittirīyasaṃhitā", "Taittirīya Saṃhitā"], [/ai\. ?ā\.|aitā/, "Aitareyāraṇyaka", "Aitareya Āraṇyaka"], [/aitbr/, "Aitareyabrāhmaṇa", "Aitareya Brāhmaṇa"],
    [/śatapathab|śata\. ?brāhma\.|śbr/, "Śatapathabrāhmaṇa", "Śatapatha Brāhmaṇa"], [/lbhāg/, "Laghubhāgavatāmṛta"], [/brs/, "Bhaktirasāmṛtasindhu"], [/sa\. ?k\./, "Sāṃkhyakārikā", "Sāṃkhya Kārikā"], [/nyāyad/, "Nyāyasūtra", "Nyāya Sūtra"], [/saṃ\. ?śārī/, "Saṃkṣepaśārīraka"], [/[mṃ]ī\. ?da/, "Mīmāṃsāsūtra", "Mīmāṃsā Sūtra"],
    [/śaṅkara-bhāṣya/, "Śaṅkarabhāṣya", "Śaṅkara’s commentary"], [/nirukta/, "Nirukta"], [/gautama-dharma-sūtra/, "Gautamadharmasūtra", "Gautama Dharmasūtra"], [/baudh[aā]yana-dharma-sūtra/, "Baudhāyanadharmasūtra", "Baudhāyana Dharmasūtra"], [/ap\. ?śr\. ?s\./, "Āpastambaśrautasūtra", "Āpastamba Śrautasūtra"], [/puruṣa-bodhinī/, "Puruṣabodhinī"],
];
const NAMED = new Map(), named = (w, en) => {
    if (!NAMED.has(w)) { const l = w.toLowerCase(); NAMED.set(w, WORKS.find(([re]) => new RegExp(`^(?:${re.source})$`).test(l))); }
    const e = NAMED.get(w); return e && (en && e[2] || e[1]);
};
/** Every reference in brackets with its work named in full (`en`: in English) and its numbers as "4.4.22". */
export const cited = (text, en = false) => text.replace(/([[(])([^[\]()]{1,160})([\])])/g, (all, a, inside, b) => {
    const s = inside.replace(/(\d)\s*[/,]\s*(?=\d)/g, (m, d, i, t) => (/,\s/.test(m) ? m : `${d}.`)).replace(/(\d)\s*[-–]\s*(?=\d)/g, "$1–").replace(/\s+/g, " ").trim();
    let known = false;
    const parts = s.split(/\s*[;,]\s*/).map((p) => {
        const m = /^(\D*?)\s*(\d[\d.–]*[ab]?)?\.?$/u.exec(p), w = m && m[1] && (named(m[1].trim(), en) || named(`${m[1].trim()}.`, en));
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
/** Śaṅkara on the Upaniṣads: his compounds are typed without hyphens, so that one between two words is a dash ("āha-yathā");
 *  a full stop is a daṇḍa; and the number that closes a comment has one form, "//21//" or "//8-9//" ("//4,4.21//", "//21 // //"). */
const closed = (text) => text.replace(/(?<=[\p{L}\p{M}?!"”)\]])-(?=[\p{L}"“'(])/gu, " — ").replace(/(?<=[\p{L}\p{M}])\.(?=\s+\p{L}|\s*$)/gu, " /")
    .replace(/\s*\/\/\s*(?:[\d.,]*[.,])?(\d+)((?:\s*[-–—]+\s*\d+)*)\s*\/\/(?:\s*\/\/)?/g, (m, one, more) => ` //${one}${more ? `-${/\d+$/.exec(more)[0]}` : ""}//`);

const used = new Set();
/** `verse`: a line of the text itself, whose marks are left as the file has them. */
export function mend(work, text, verse = false) {
    let t = text.normalize("NFC").replace(/(?<=^|\s|asaṃ)k p(?=t)/g, "kḷp"); // a lost ḷ
    (SLIPS[work] || []).forEach(([from, to], i) => { const was = t; t = typeof from === "string" ? t.split(from).join(to) : t.replace(from, to); if (t !== was) used.add(`${work} ${i}`); });
    if (work === "harivamsha") return t;
    t = avagraha(t);
    if (work.startsWith("upanisad/")) t = quotations(t.replace(/ār'(?=\p{L})/gu, "ā'r"), work);
    t = cited(t).replace(/\.{2,}/g, "…").replace(/,,/g, ",");
    // a compound of the four commentaries broken by a space ("pūjya- pūjya-pūjā") is one again
    if (/^gita\/(?:sridhara|madhusudana|visvanatha|baladeva)$/.test(work)) t = t.replace(/([\p{L}\p{M}])- (?=\p{L})/gu, "$1-");
    t = loose(t);
    if (work.startsWith("upanisad/") && !verse) t = closed(t);
    return beforeVowel(verse ? dashes(t) : spaced(t)).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
/** The slips of these works that nothing needed: the file has changed, or the entry is wrong. */
export const unused = (...works) => works.flatMap((w) => (SLIPS[w] || []).filter((s, i) => s[2] !== 0 && !used.has(`${w} ${i}`)).map((s) => `${w}: ${s[0]}`));
