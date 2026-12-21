/* The line of controls every reader's page of text shares, above the title: the
 * way back up on the left; the verse menu and "Choose what to show" on the right.
 * reader.js runs it, site.css lays it out. */

/** The way up, ending at the page's parent: the title below names the page itself.
 *  `links` is [[href, HTML label], …], outermost first. */
export const crumbs = (links) =>
    `<nav class="crumbs" aria-label="Breadcrumb">${links.map(([href, label]) => `<a href="${href}">${label}</a>`).join(" › ")}</nav>`;

/** "Choose what to show". `key` names the reader's choice in localStorage; `groups` is
 *  [[legend, [{ key, label, on, na }]], …], `na` marking a text this page does not have. */
const showPanel = (key, groups) => [
    `<details class="show">`,
    `    <summary>Choose what to show</summary>`,
    `    <div class="show-form" role="group" aria-label="What to show" data-key="${key}">`,
    ...groups.flatMap(([legend, items]) => [
        `        <fieldset>`,
        `            <legend>${legend}</legend>`,
        ...items.map((s) => s.na
            ? `            <label class="na" title="Not available for this verse"><input type="checkbox" id="show-${s.key}" disabled> ${s.label}</label>`
            : `            <label><input type="checkbox" id="show-${s.key}"${s.on ? " checked" : ""}> ${s.label}</label>`),
        `        </fieldset>`,
    ]),
    `    </div>`,
    `</details>`,
].join("\n");

/** The whole line. `jump` is the verse menu's data attributes: data-verses for verses on
 *  this page, or data-count and data-verse where each verse has a page of its own. */
export const readerBar = ({ up, key, groups, jump, label = "Verse" }) => `<div class="reader-bar">
${crumbs(up)}
<div class="reader-tools">
<div class="jump" ${jump} hidden><label>${label} <select></select></label></div>
${showPanel(key, groups)}
</div>
</div>`;

/** Prose English that does not divide verse by verse: `passages` ([{v: [first, last], en}],
 *  numbers as strings) laid over a chapter's verse numbers. Returns runs in order, each
 *  {from, to, en}, positions in `numbers`; a verse no passage covers is a run of its own
 *  with no `en`. Throws if a passage names a verse that is not there, or overlaps. */
export function englishRuns(numbers, passages, where) {
    const runs = [];
    let at = 0;
    for (const { v: [first, last], en } of passages) {
        const from = numbers.indexOf(first), to = numbers.indexOf(last);
        if (from < at || to < from || !en.trim()) throw new Error(`${where}: the English for ${first}-${last} does not fit its verses`);
        while (at < from) runs.push({ from: at, to: at++ });
        runs.push({ from, to, en });
        at = to + 1;
    }
    while (at < numbers.length) runs.push({ from: at, to: at++ });
    return runs;
}
