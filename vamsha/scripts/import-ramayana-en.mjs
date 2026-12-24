/* Builds data/ramayana/en-1…7.json, the English of Vālmīki's Rāmāyaṇa. Run by hand, not in CI:
 *
 *   node vamsha/scripts/import-ramayana-en.mjs SOURCE_DIR
 *
 * SOURCE_DIR must hold ramayanam1.json … ramayanam8.json of https://github.com/sanskritsahitya-com/data,
 * whose `es` is one English sentence or so for each of the 18,761 verses of the critical edition, made
 * for https://www.sanskritsahitya.org by Google's Gemini 2.5 Pro. The site says: "All data is
 * available free to use on our GitHub."
 *
 * What is done to it:
 *   - `house`, below: British spelling, curly quotation marks, small letters for the kinds of beings
 *     and for king, queen and lord, one form for each name (the one the rest of the library uses).
 *     A verse that is all speech has no quotation marks of its own, as in the Bhāgavata, and
 *     elsewhere speech stands in double marks (`speech`);
 *   - `beings`: where the source says "demon", the Sanskrit's own word (rākṣasa, asura, dānava …);
 *   - data/ramayana/ours.json, {"kāṇḍa.sarga.verse": "…"}, is put in its place: the verses that
 *     were read against the Sanskrit and found wrong, incomplete or unclear, and those whose English
 *     in the source is another translation's. To correct a verse, write it there and run this again. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DATA = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data", "ramayana");
const W = "\\p{L}\\p{M}";
const word = (list) => new RegExp(`(?<![${W}])(?:${list})(?![${W}])`, "gu");
const START = /(?:^|[.?!:“]["”’)]?\s*|[“‘(]\s*)$/u; // what stands before a word that begins a sentence

/* ---- spelling ---- */
const OUR = "hono|splend|col|fav|arm|val|lab|vap|od|ferv|rum|savi|behavi|harb|neighb|hum|vig|clam|ard|cand|endeav|ranc|parl|dishono|disfav|disco|sav|succ".split("|");
const ISE = "real|recogn|agon|pulver|civil|harmon|organ|symbol|general|memor|emphas|critic|apolog|author|util|material|personal|visual|final|equal|tranquil|antagon|solemn|terror|scrutin|monopol|patron|sympath|ideal|energ|pressur|neutral|stabil|crystal|immortal|mesmer|homogen|demoral|jeopard|minim|maxim|victim|fertil|ostrac|revital|fossil|character|colon|epitom|immobil|mobil|paral|summar|synchron".split("|");
const BRITISH = [
    [new RegExp(`(?<![${W}])(${OUR.join("|")})(?:o)?r(?=(?:s|ed|ing|able|ably|ful|fully|less|er|ers|ite|ites|hood|hoods|ly|y|al|ist)?(?![${W}]))`, "giu"), null],
    [new RegExp(`(?<![${W}])((?:un|re|dis|de)?(?:${ISE.join("|")}))iz(e|es|ed|ing|er|ers|ation|ations|able)(?![${W}])`, "giu"), "$1is$2"],
    [/analyz/gi, "analys"], [/paralyz/gi, "paralys"],
    [/(?<=\b[Cc])enter(?=s?\b|ed\b)/g, "entre"], [/\b([Cc])entreed\b/g, "$1entred"], [/\b([Ss])cepter/g, "$1ceptre"], [/\b([Ss])omber/g, "$1ombre"], [/\b([Ll])uster\b/g, "$1ustre"], [/\b([Tt])heater/g, "$1heatre"], [/\b([Ff])iber/g, "$1ibre"], [/\b([Ss])pecter/g, "$1pectre"], [/\b([Mm])eager/g, "$1eagre"],
    [/\b(travel|quarrel|marvel|jewel|counsel|level|revel|signal|cancel|model|label|shovel|unravel|grovel|channel|equal|kennel|rival|unrival|dispel|swivel|bedevil|chisel|panel|tassel|enamel|carol|duel|fuel)(ed|ing|er|ers|ous|ously|or|ors)\b/gi, (m, a, b) => a + (a.at(-1) === "L" ? "L" : "l") + b],
    [/\b([Jj])ewelry\b/g, "$1ewellery"], [/\b([Ss])killful/g, "$1kilful"], [/\b([Ww])illful/g, "$1ilful"], [/\b([Ff])ulfill(s|ment)?\b/g, "$1ulfil$2"], [/\b([Ee])nthrall(s)?\b/g, "$1nthral$2"], [/\b([Ii])nstill(s)?\b/g, "$1nstil$2"], [/\b([Dd])istill(s)?\b/g, "$1istil$2"],
    [/\b([Gg])ray/g, "$1rey"], [/\b([Pp])low(?=s|ed|ing|share|\b)/g, "$1lough"], [/\b([Mm])ustache/g, "$1oustache"], [/\b([Dd]ef|[Oo]ff)ense/g, "$1ence"], [/\b([Pp])retense/g, "$1retence"], [/\b([Mm])old(?=s|ed|ing|y|\b)/g, "$1ould"], [/\b([Ss])molder/g, "$1moulder"], [/\b([Pp])ractic(ed|ing)\b/g, "$1ractis$2"], [/\b([Tt])oward\b/g, "$1owards"], [/\b([Aa])x\b/g, "$1xe"], [/\b([Aa])ging\b/g, "$1geing"], [/\bpajama/g, "pyjama"], [/\b([Cc])ozy/g, "$1osy"], [/\b([Ss])keptic/g, "$1ceptic"], [/\b([Aa])rtifact/g, "$1rtefact"], [/\b([Mm])aneuver(s?)\b/g, "$1anoeuvre$2"], [/\b([Mm])aneuver(ed|ing)\b/g, "$1anoeuvr$2"], [/\b([Aa])mid\b/g, "$1mid"], [/\b([Cc])hild-bearing\b/g, "$1hildbearing"],
    [/\b(dishevel|shrivel)(ed|ing)\b/gi, "$1l$2"], [/\b([Ll])usterless/g, "$1ustreless"], [/\b([Ll])ackluster/g, "$1acklustre"], [/\b([Pp])lowm[ae]n/g, "$1loughman"], [/\b([Ww])oolen/g, "$1oollen"], [/\b([Aa])fterward\b/g, "$1fterwards"], [/\b([Pp]riorit|[Cc]ategor)ize/g, "$1ise"],
    // one word for one thing
    [/\b(wind|sun|fire|moon|rain|sky|ocean|sea|creator)-god\b/gi, "$1 god"], [/(?<=monkey|serpent|vulture|mountain|bird|elephant)-(?=(?:king|queen|lord|chief|leader|commander|hero|host)(?:e?s)?\b)/g, " "], [/\b([Cc])ar-warrior/g, "$1hariot-warrior"], [/\b([Gg]reat|[Nn]oble)-souled/g, (m, x) => (/[GN]/.test(x[0]) ? "High-souled" : "high-souled")],
];
/* "honored" → "honoured": the stem above ends before "or"; honorary, laborious, vaporous, humorous and valorous keep their o. */
BRITISH[0][1] = (m, stem) => (/o$/i.test(stem) && /^(?:dis)?hono$/i.test(stem) ? `${stem}ur` : `${stem}our`);

/* ---- small letters ---- */
const KINDS = "Rākṣasas?|Rākṣasīs?|Vānaras?|Vānarīs?|Gandharvas?|Gandharvīs?|Yakṣas?|Yakṣīs?|Apsaras(?:es)?|Dānavas?|Daityas?|Nāgas?|Nāgīs?|Asuras?|Asurīs?|Kinnaras?|Kinnarīs?|Kiṃnaras?|Kiṃpuruṣas?|Kiṃpuruṣīs?|Cāraṇas?|Siddhas?|Vidyādharas?|Vidyādharīs?|Piśācas?|Piśācīs?|Guhyakas?|Kṣatriyas?|Vaiśyas?|Śūdras?|Niṣādas?|Caṇḍālas?|Golāṅgūlas?|Golāṅgūlīs?|Kiṅkaras?|Bhūtas?|Uragas?|Pannagas?|Sūtas?|Māgadhas?|Bandins?|Night-(?:stalker|walker|ranger|rover)s?";
const RANKS = "King|Kings|Queen|Queens|Prince|Princes|Princess|Lord|Lords|Lady|Sage|Sages|Goddess|Goddesses|Gods|Monkeys?|Bears?|Bulls?|Tiger|Lion|Demons?|Vultures?|Charioteer|Emperor|Ruler|Commander|Chief|Minister|Brother|Mother|Father|Child|Hero|Heroes|Noble|Venerable|Righteous|Illustrious|Best|Knower|Destroyer|Protector|Vanquisher|Increaser|Giver|Scion|Foremost|Mighty|Mighty-armed|Eminent|Distinguished|Preeminent|Crown Prince|Beloved|Dear|Excellent|Brave|Heroic|Blessed|Holy|Auspicious|Gentle|Great|Sinless|Mango|Rose-apple|Jackfruit|Jujube|Myrobalan|Banyan|Crown|Mountain|Mountains|River|Rivers|Discus|Dharma|Horse Sacrifice|Bird|Birds|Serpents?";
const A_NAME = /^\s+(?:of the [a-z]+ )?["“‘]?[A-ZĀĪŪṚŚṢṬḌṆÑ]/u; // King Daśaratha, Lord Viṣṇu, Mount Meru, River Gaṅgā
const lower = (x) => x[0].toLowerCase() + x.slice(1);
const small = (t) => t
    .replace(word(KINDS), (m, i) => (START.test(t.slice(0, i)) || m === "Niṣāda" ? m : lower(m)))
    .replace(word(RANKS), (m, i) => {
        const before = t.slice(0, i), after = t.slice(i + m.length);
        if (START.test(before)) return m;
        // Dharma as a god, not as what is right
        if (m === "Dharma" && (/^\s+(?:personified|incarnate|himself|\(Yama\))/u.test(after) || /(?:\bKing of|\bson of|\blike(?: another)?|personification of|\bHe is)\s$/u.test(before))) return m;
        if (/^(?:King|Queen|Prince|Princess|Lord|Lady|Sage|Goddess|Mother|River|Mountain|Emperor|Crown Prince)$/.test(m) && A_NAME.test(after) && !/^\s+O\b/u.test(after)) return m;
        return m.toLowerCase();
    });

/* ---- names and words ---- */
const NAMES = {
    Rama: "Rāma", Ravana: "Rāvaṇa", Lakshmana: "Lakṣmaṇa", Lakshman: "Lakṣmaṇa", Sita: "Sītā", Hanūmān: "Hanumān", Hanuman: "Hanumān", Hanumat: "Hanumān", Hanūman: "Hanumān", Sugriva: "Sugrīva", Dasaratha: "Daśaratha", Dāśarathī: "Dāśarathi",
    Lankā: "Laṅkā", Lanka: "Laṅkā", Vaidehi: "Vaidehī", Vaideha: "Vaidehī", Vālī: "Vālin", Vāli: "Vālin", Vali: "Vālin", Rakṣasas: "rākṣasas", Rakshasas: "rākṣasas", Vanaras: "vānaras", Vanara: "vānara", Jānaki: "Jānakī", Janakī: "Jānakī", Brahmana: "brahmin",
    Angada: "Aṅgada", Viswamitra: "Viśvāmitra", Vishwamitra: "Viśvāmitra", Maithili: "Maithilī", Vashistha: "Vasiṣṭha", Vasishta: "Vasiṣṭha", Kauśalyā: "Kausalyā", Kausalya: "Kausalyā", Satrughna: "Śatrughna", Ayodhya: "Ayodhyā", Visnu: "Viṣṇu", viṣṇu: "Viṣṇu", Ikshvaku: "Ikṣvāku", Ikshvakus: "Ikṣvākus", Ikṣvākūs: "Ikṣvākus",
    Ganga: "Gaṅgā", Varuna: "Varuṇa", Dandaka: "Daṇḍaka", Daṇḍakā: "Daṇḍaka", Jāmbavat: "Jāmbavān", Jambavān: "Jāmbavān", Maruti: "Māruti", Mārutī: "Māruti", Danavas: "dānavas", Garuda: "Garuḍa", Devi: "Devī", Vedās: "Vedas", Jatayu: "Jaṭāyu", Mithila: "Mithilā", Triśirā: "Triśiras", Kusha: "Kuśa", Prajapati: "Prajāpati",
    Pampa: "Pampā", Himavān: "Himavat", Dwivida: "Dvivida", Viśvakarmā: "Viśvakarman", Sumālī: "Sumālin", Sumāli: "Sumālin", Mālī: "Mālin", Māli: "Mālin", Mahāmālī: "Mahāmālin", Mahāmāli: "Mahāmālin", Mālyavat: "Mālyavān", Sampati: "Sampāti", Viradha: "Virādha", Ṛṣyamūka: "Ṛśyamūka", Rishyamuka: "Ṛśyamūka", Ṛṣyaśṛṅga: "Ṛśyaśṛṅga", "Raghu-nandana": "Raghunandana",
    Vivasvān: "Vivasvat", Viśravā: "Viśravas", Yamuna: "Yamunā", Sutikshna: "Sutīkṣṇa", Trijaṭa: "Trijaṭā", Anasuya: "Anasūyā", Jambumālī: "Jambumālin", Jambūmālī: "Jambumālin", Jambumāli: "Jambumālin", Kesarin: "Kesarī", Keśarī: "Kesarī", Jabāli: "Jābāli", Vivasvat: "Vivasvān", Vivasvāt: "Vivasvān",
    Kusadhwaja: "Kuśadhvaja", Gomati: "Gomatī", Ingudī: "iṅgudī", Iṅgudī: "iṅgudī", Vatapi: "Vātāpi", Śatabalī: "Śatabali", Vasuki: "Vāsuki", Matanga: "Mataṅga", Durvāsā: "Durvāsas", Urmila: "Ūrmilā", Surabhī: "Surabhi", Pramāthī: "Pramāthin", Vidyunmālī: "Vidyunmālin", Nishakara: "Niśākara", Vegadarśī: "Vegadarśin",
    Uśanā: "Uśanas", Araja: "Arajā", Maghavān: "Maghavan", Maghavat: "Maghavan", Srutakirti: "Śrutakīrti", Pramadavana: "Pramadāvana", Trimūrdha: "Trimūrdhā", Saṃhrādī: "Saṃhrādi", Svayamprabhā: "Svayaṃprabhā", Golāngūlīs: "golāṅgūlīs", Pāriyātra: "Pāriyātra", Pariyātra: "Pāriyātra", Brahmasiras: "Brahmaśiras", "Brahma-śiraḥ": "Brahmaśiras", vaiḍūrya: "vaidūrya", pattiśas: "paṭṭiśas", paṭṭisas: "paṭṭiśas", Sudhanvā: "Sudhanvan", Śataghni: "śataghnī", śataghnis: "śataghnīs", Śataghnīs: "śataghnīs", Raghava: "Rāghava", Rāghavā: "Rāghava",
    Himalayas: "Himālayas", "Uttara-kurus": "Uttarakurus", Uttarakuru: "Uttarakuru", "Uttara-kāṇḍa": "Uttara Kāṇḍa", Uttarakāṇḍa: "Uttara Kāṇḍa", Nandiśvara: "Nandīśvara", marmaträṇa: "marmatrāṇa", Dhanendra: "Dhanendra", Brahmarishi: "brahmin sage",
    Apsarā: "apsaras", Apsarās: "apsarases", apsarās: "apsarases", Apsarasas: "apsarases", apsarasas: "apsarases", Devas: "gods", devās: "gods", devas: "gods", Suras: "gods", Brāhmaṇas: "brahmins", brāhmaṇas: "brahmins", Brāhmaṇa: "brahmin", brāhmaṇa: "brahmin", Brahmin: "brahmin", Brahmins: "brahmins", brahmana: "brahmin", brahmanas: "brahmins", Brahmanas: "brahmins", Brāhmaṇī: "brahmin woman", Brahmanical: "brahmin",
    ṛṣi: "sage", ṛṣis: "sages", Ṛṣi: "sage", Ṛṣis: "sages", maharṣi: "great sage", maharṣis: "great sages", Maharṣi: "great sage", Maharṣis: "great sages", Brahmarṣi: "brahmin sage", Brahmarṣis: "brahmin sages", brahmarṣi: "brahmin sage", brahmarṣis: "brahmin sages", Rājarṣi: "royal sage", Rājarṣis: "royal sages", rājarṣi: "royal sage", rājarṣis: "royal sages", Devarṣi: "divine sage", Devarṣis: "divine sages", devarṣi: "divine sage", devarṣis: "divine sages",
    Windgod: "wind god", "Wind-god": "wind god", "Sun-god": "sun god", "Fire-god": "fire god", "Moon-god": "moon god", "Ocean-god": "ocean god", Monkeyking: "monkey king", "Brahma-sage": "brahmin sage", "Brahma-sages": "brahmin sages", Wind: "wind", Sun: "sun", Moon: "moon", Earth: "earth", Fire: "fire", Ocean: "ocean",
};
const LIST = Object.keys(NAMES).sort((a, b) => b.length - a.length);
const named = (t) => t.replace(/(?<=\p{L})-s(?!\p{L})/gu, "s").replace(word(LIST.join("|")), (m, i) => {
    const to = NAMES[m];
    return START.test(t.slice(0, i)) && to[0] !== to[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to;
}).replace(/\ban? (?=(?:apsaras|asura)(?![\p{L}\p{M}]))/gu, "an ").replace(/(?<![\p{L}\p{M}])([Aa])n (?=(?:brahmin|sage|great|royal|divine|gods)(?![\p{L}\p{M}]))/gu, "$1 ")
    // Kakutstha is the ancestor, Kākutstha his descendant
    .replace(/(?<![\p{L}\p{M}])(?<!\bof (?:the )?|\bfrom |\blike |\bking )Kakutstha(?!['’]s (?:line|race|lineage|family|dynasty|descendant))/giu, "Kākutstha").replace(/\b([Ll]ine|[Rr]ace|[Ll]ineage|[Ff]amily|[Dd]ynasty|[Dd]escendant|[Ss]cion|[Ss]on|[Hh]ouse) of (the )?Kākutstha/gu, "$1 of $2Kakutstha");

/* ---- quotation marks ---- */
/** Straight marks turned; a mark that stands for a letter ("Rāma's", "'tis") is an apostrophe. */
const curly = (t) => t.replace(/(^|[\s(\[—–“‘])"/g, "$1“").replace(/"/g, "”").replace(/(^|[\s(\[—–“])'(?=\S)/g, "$1‘").replace(/'/g, "’").replace(/“'/g, "“‘");
/** A verse in one pair of marks from end to end loses them, and what is quoted in it moves up a step. */
function bare(t) {
    const m = t.match(/^“([^“”]*)”$/u);
    if (!m) return t;
    return m[1].replace(/‘((?:[^‘’]|(?<=\p{L})’(?=\p{L})|(?<=s)’(?= \p{Ll}))*)’(?!\p{L})/gu, "“$1”");
}

/** Speech stands in double marks, and what is quoted in it in single ones. */
export function speech(t) {
    if (!/^[^“]*(?<![^\s([—–])‘/u.test(t)) return t;
    const open = [];
    return [...t].map((c, i, s) => {
        if (c === "“" || c === "‘") return open.push(c) % 2 ? "“" : "‘";
        if (c !== "”" && (c !== "’" || open.at(-1) !== "‘" || /[\p{L}\p{M}]/u.test(s[i + 1] ?? ""))) return c;
        return open.length && open.pop() && open.length % 2 ? "’" : "”";
    }).join("");
}

export function house(text) {
    let t = text.normalize("NFC").replace(/ṛ̥|r̥/g, "ṛ").replace(/R̥/g, "Ṛ").replace(/[̥৷]/g, "").replace(/ä/g, "ā").replace(/\s+/g, " ").trim();
    t = bare(curly(t));
    for (const [from, to] of BRITISH) t = t.replace(from, to);
    t = t.replace(/\b(Wind|Sun|Fire|Moon|Ocean|Sea|Sky|Thunder|Love|River) God\b/g, (m) => m.toLowerCase()).replace(/\bpractices (?=austerit|penance|dharma|righteous|truth)/g, "practises ");
    return small(named(t)).replace(/ ?— ?/g, "—").replace(/\s+([,.;:?!])/g, "$1");
}

/* ---- demons ---- */
/* The source says "demon" where the Sanskrit has rākṣasa, asura, dānava, daitya or niśācara. The word
 * is the Sanskrit's own, as everywhere else in the library: the verse tells which. */
const RAKSHASA = /rāk?ṣas|rākas|rakṣas|rakṣo|rakṣaḥ|rakṣā[mṃṅñ]|rakṣ[ao]?bhi|yātudhān|piśitāśan|nairṛt/u;
const NIGHT = /(?:niś[āi]|rajanī|kṣapā|rātri[mṃñ]?|naiśā|naktaṃ)c[āa]r/u;
const ASURA = /(?<asura>(?<!d)(?:[aā]|')sur(?=[aāeoī])|devāsur)|(?<dānava>dānav)|(?<daitya>daity)/u;
/** Asuras whom the Sanskrit of the verse calls only "he", or by name: Andhaka, Māyāvin, Namuci, Dundubhi, Śambasādana. */
const NAMED = new Set(["3.29.27", "4.9.5", "4.10.11", "4.10.14", "4.10.16", "4.11.22", "4.11.24", "4.11.39", "5.33.74"]);
const cased = (from, to) => (from[0] === from[0].toUpperCase() && from[0] !== from[0].toLowerCase() ? to[0].toUpperCase() + to.slice(1) : to);
export function beings(id, text, sanskrit) {
    const a = NAMED.has(id) ? "asura" : Object.entries(sanskrit.match(ASURA)?.groups ?? {}).find(([, x]) => x)?.[0];
    const r = RAKSHASA.test(sanskrit) ? "rākṣasa" : NIGHT.test(sanskrit) ? "night-stalker" : "rākṣasa";
    return text
        .replace(/\b(gods?\b[^.;:?!]{0,40}?)\bdemons\b/gu, (m, x) => (a ? `${x}${a}s` : m))
        .replace(/\bdemons(?=(?:,| or| and| nor)(?: the)? gods)/gu, (m) => (a ? `${a}s` : m))
        .replace(/\b([Dd]emon|[Oo]gr)ess(es)?\b/gu, (m, x, s) => cased(m, `rākṣasī${s ? "s" : ""}`))
        .replace(/\b[Dd]emonic\b/gu, (m) => cased(m, "rākṣasa"))
        .replace(/\b[Dd]emon(s?)\b/gu, (m, s) => cased(m, (a && (NAMED.has(id) || !(RAKSHASA.test(sanskrit) || NIGHT.test(sanskrit))) ? a : r) + s))
        .replace(/\b(?:[Nn]ight-(?:ranger|walker|prowler|rover)|[Nn]octurnal (?:being|creature|stalker|roamer|wanderer)|[Nn]iśācara)(s?)(?![\p{L}\p{M}])/gu, (m, s) => cased(m, `night-stalker${s}`))
        .replace(/\bO Night-/gu, "O night-")
        .replace(/\b[Ff]emale rākṣasa(s?)(?![\p{L}\p{M}])|\b[Rr]ākṣasa (?:woman|lady|(women|ladies))\b/gu, (m, one, many) => cased(m, `rākṣasī${one || many ? "s" : ""}`))
        .replace(/\b([Aa]) (?=asura)/gu, "$1n ");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const src = process.argv[2];
    if (!src) { console.error("usage: node vamsha/scripts/import-ramayana-en.mjs SOURCE_DIR"); process.exit(1); }
    const letters = (s) => s.normalize("NFC").replace(/[^क-ह]/g, "");
    const theirs = new Map();
    for (let n = 1; n <= 8; n++) for (const r of JSON.parse(fs.readFileSync(path.join(src, `ramayanam${n}.json`), "utf8")).data) theirs.set(`${r.c}.${r.n}`, r);
    const file = path.join(DATA, "ours.json"), ours = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
    const used = new Set(), short = [];
    const { toDevanagari } = await import("./translit.mjs");
    for (let k = 1; k <= 7; k++) {
        const sargas = {};
        for (const s of JSON.parse(fs.readFileSync(path.join(DATA, `text-${k}.json`), "utf8")).sargas) {
            sargas[s.n] = s.verses.map((v) => {
                const id = `${k}.${s.n}.${v.v}`, r = theirs.get(id);
                if (!r) throw new Error(`${id} is not in the source`);
                const a = letters(toDevanagari(v.l.join(" "))), b = letters(r.v);
                if (a.slice(0, 5) !== b.slice(0, 5) && a.slice(-5) !== b.slice(-5)) throw new Error(`${id}: their Sanskrit is not ours\n${a}\n${b}`);
                if (ours[id]) used.add(id);
                else if (Math.abs(a.length - b.length) > 6) short.push(id); // their Sanskrit, and so their English, is not the whole verse
                return { v: [String(v.v), String(v.v)], en: bare(speech(beings(id, ours[id] ?? house(r.es), v.l.join(" ")))) };
            });
        }
        fs.writeFileSync(path.join(DATA, `en-${k}.json`), `{"sargas":{\n${Object.entries(sargas).map(([n, list]) => `"${n}": [\n${list.map((x) => JSON.stringify(x)).join(",\n")}\n]`).join(",\n")}\n}}\n`);
    }
    const lost = Object.keys(ours).filter((id) => !used.has(id));
    if (lost.length) throw new Error(`ours.json: no such verse: ${lost.join(", ")}`);
    if (short.length) console.error(`not the whole verse in the source, and to be written in ours.json: ${short.join(", ")}`);
    console.log(`${theirs.size} verses, ${used.size} of them ours`);
}
