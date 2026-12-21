#!/usr/bin/env node
/**
 * Site build. Stamps every root HTML page with two marker-delimited blocks and
 * regenerates sitemap.xml:
 *
 *   <!-- header:start --> … <!-- header:end -->  the shared site header: the
 *                                          name, the menu bar (in the style of
 *                                          aadi.net.in) and, on the homepage and
 *                                          the resume, the Substack / LinkedIn /
 *                                          Email / GitHub links; always the first
 *                                          thing in <body>. Left out of
 *                                          pages marked `standalone`.
 *   <!-- seo:start --> … <!-- seo:end -->   description, canonical, Open Graph,
 *                                          Twitter card, theme-color, JSON-LD
 *
 * Idempotent: the content between markers is replaced on every run and nothing
 * else in a page is touched. Canonical URLs are extensionless because GitHub
 * Pages serves /polio for polio.html.
 *
 *   node scripts/build.mjs          # write pages + sitemap.xml
 *   node scripts/build.mjs --check  # exit 1 if anything would change (CI)
 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const checkMode = process.argv.includes("--check");

const ORIGIN = "https://vimal.my";
const SITE_NAME = "Vimal Vivegananda";
const OG_IMAGE = `${ORIGIN}/assets/og-card.png`;
// Same file as the @font-face in site.css; preloading starts the fetch alongside the stylesheet.
const FONT_URL = "https://cdn.jsdelivr.net/gh/sebsan/bagnard/Bagnard.otf";
const CONTACT = "mailto:vimal134@pm.me";

const PERSON = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: SITE_NAME,
    url: `${ORIGIN}/`,
    description: "Recent MSc graduate in Social and Geographic Data Science at UCL, after reading International Politics at City, University of London.",
    alumniOf: [
        { "@type": "CollegeOrUniversity", name: "University College London" },
        { "@type": "CollegeOrUniversity", name: "City, University of London" },
    ],
    hasCredential: [
        {
            "@type": "EducationalOccupationalCredential",
            name: "MSc Social and Geographic Data Science",
            credentialCategory: "Master's degree",
            recognizedBy: { "@type": "CollegeOrUniversity", name: "University College London" },
        },
        {
            "@type": "EducationalOccupationalCredential",
            name: "BSc (Hons) International Politics",
            credentialCategory: "Bachelor's degree",
            recognizedBy: { "@type": "CollegeOrUniversity", name: "City, University of London" },
        },
    ],
    sameAs: ["https://substack.com/@vimal0", "https://www.linkedin.com/in/vimalvivegananda/", "https://github.com/vimal7890"],
};

/** Per-page metadata. Every page in the repo root must be listed here.
 *  `article: true` adds Article JSON-LD; `published` (an ISO date) dates it.
 *  `themeColor` is for a page with a palette of its own: it replaces the
 *  site's light/dark theme-color pair with that one colour.
 *  `standalone: true` is for a project that is a site of its own: it gets the
 *  SEO block and a sitemap entry, but not the shared header. */
const PAGES = {
    "index.html": {
        description:
            "Vimal Vivegananda — recent MSc graduate in Social and Geographic Data Science at UCL, after reading International Politics at City, University of London.",
        ogType: "website",
        jsonld: PERSON,
    },
    "work.html": {
        description:
            "Selected work by Vimal Vivegananda — data-driven research on censorship, privacy law, and political trends.",
        ogType: "website",
    },
    "polio.html": {
        description:
            "Tracking the global eradication of polio: vaccination campaigns have pushed endemic transmission down to just two countries.",
        ogType: "article",
    },
    "mapping-the-papacy.html": {
        description:
            "A data visualisation tracing where the last eleven popes were born, and how the papacy's centre of gravity has shifted away from Italy.",
        ogType: "article",
    },
    "courant.html": {
        description:
            "Nieuw-Amsterdamsche Courant — a daily bulletin from New Amsterdam in 1658, the newspaper Lower Manhattan might have read. In Dutch, with an English edition.",
        ogType: "website",
        standalone: true,
    },
    // The timer moved into Vaṃśa (vamsha/, a site of its own with its own
    // build); this page only redirects old links there.
    "kali-yuga-timer.html": {
        description: "The Kali Yuga timer has moved to the Hindu Library, at vimal.my/vamsha/kali-yuga.",
        ogType: "website",
        standalone: true,
        noindex: true,
    },
    "song-archive.html": {
        description: "An archive of Vimal's Song of the Month picks, with the story behind each one.",
        ogType: "website",
    },
    "blog.html": {
        description:
            "Writing by Vimal Vivegananda — Etymology of the Week, a series on the stories behind everyday words.",
        ogType: "website",
    },
    // Blog posts, first published on Substack (vimal0.substack.com). `published` is the Substack post date.
    "blog-etymology-of-the-week-1.html": {
        description:
            "Religious figures in the English lexicon: how Jagannath, a Hindu god revered in Odisha, gave English the word juggernaut.",
        ogType: "article",
        article: true,
        published: "2026-10-02T13:27:41.827Z",
    },
    "blog-etymology-of-the-week-2.html": {
        description:
            "Try this on your next date: queen traces back through Old English and Proto-Germanic to the Proto-Indo-European word for woman.",
        ogType: "article",
        article: true,
        published: "2026-10-02T13:46:39.582Z",
    },
    "blog-etymology-of-the-week-3.html": {
        description:
            "Amerindian: a name built from Amerigo Vespucci and Columbus's belief that he had reached India — and why the history of the Americas deserves more attention.",
        ogType: "article",
        article: true,
        published: "2026-10-03T14:17:55.968Z",
    },
    "resume.html": {
        description:
            "Vimal Vivegananda's education, experience, selected projects, extra-curricular, skills, languages and interests.",
        ogType: "website",
    },
    "report-calgary-cambridge.html": {
        description:
            "Analysing mobility patterns in Cambridge with street-network routing and stop detection, plus machine-learning sentiment classification of Calgary restaurant reviews.",
        ogType: "article",
        article: true,
    },
    "report-london-house-prices.html": {
        description:
            "Using a GraphSAGE graph neural network on London's LSOA adjacency graph to predict median house prices, beating non-spatial baselines (R² = 0.767).",
        ogType: "article",
        article: true,
    },
    "report-housing-fertility.html": {
        description:
            "Housing constraints contribute to Europe's fertility decline through space, affordability, and tenure insecurity — with three policy recommendations.",
        ogType: "article",
        article: true,
    },
    "404.html": {
        description: "Page not found.",
        ogType: "website",
        noindex: true,
    },
};

/** The homepage is the About Me page, so "About Me" points at the site root. */
const NAV_LINKS = [
    { label: "About Me", href: "/" },
    { label: "My Work", href: "/work" },
    { label: "Resume", href: "/resume" },
    { label: "Blog", href: "/blog" },
    { label: "Song of the Month", href: "/song-archive" },
];

/** File -> menu href, so the menu can mark the current page. */
const NAV_CURRENT = {
    "index.html": "/",
    "work.html": "/work",
    "song-archive.html": "/song-archive",
    "blog.html": "/blog",
    "resume.html": "/resume",
};

/** The menu entry a page belongs under when it is not in the menu itself, marked too: it
 *  says where you are and is the way back, so pages carry no back link of their own. */
const navParent = (file) => {
    if (file.startsWith("blog-")) return "/blog";
    if (file.startsWith("report-") || file === "polio.html" || file === "mapping-the-papacy.html") return "/work";
    return null;
};

/** The pages about Vimal carry the social links; everywhere else the header is the name
 *  and the menu, so the page's own text comes first. */
const WITH_SOCIALS = new Set(["index.html", "resume.html"]);

/** The social links that sit under the name in the header. */
const SOCIAL_LINKS = [
    {
        label: "Substack",
        href: "https://substack.com/@vimal0?",
        className: "social-link",
        external: true,
        path: "M22.539 8.242H1.46V5.406h21.08v2.836zM1.46 10.812V24L12 18.11 22.54 24V10.812H1.46zM22.54 0H1.46v2.836h21.08V0z",
    },
    {
        label: "LinkedIn",
        href: "https://www.linkedin.com/in/vimalvivegananda/",
        className: "social-link linkedin-link",
        external: true,
        path: "M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.95v5.66H9.35V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.38-1.85 3.61 0 4.27 2.38 4.27 5.48v6.26ZM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14ZM7.12 20.45H3.56V9h3.56v11.45Z",
    },
    {
        label: "Email",
        href: CONTACT,
        className: "social-link email-link",
        path: "M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 4-8 5-8-5V6l8 5 8-5v2z",
    },
    {
        label: "GitHub",
        href: "https://github.com/vimal7890",
        className: "social-link github-link",
        external: true,
        path: "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
    },
];

function escapeAttr(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function decodeEntities(value) {
    return String(value)
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&ndash;/g, "–")
        .replace(/&mdash;/g, "—");
}

function extractTitle(html) {
    const match = html.match(/<title>([\s\S]*?)<\/title>/i);
    return match ? decodeEntities(match[1].replace(/\s+/g, " ").trim()) : SITE_NAME;
}

function canonicalFor(file) {
    return file === "index.html" ? `${ORIGIN}/` : `${ORIGIN}/${file.replace(/\.html$/, "")}`;
}

/** Replace the block between `<!-- marker:start/end -->`, or insert it at `insertAt(html)`.
 *  An existing block keeps its current indentation (pages differ: some indent
 *  the whole body, some do not); `indent` is only used when inserting. */
function stamp(html, marker, lines, indent, insertAt) {
    const found = html.match(new RegExp(`([ \\t]*)<!-- ${marker}:start -->[\\s\\S]*?<!-- ${marker}:end -->`));
    if (found) {
        const at = found[1] || indent;
        const block = [
            `${at}<!-- ${marker}:start -->`,
            ...lines.map((line) => at + line),
            `${at}<!-- ${marker}:end -->`,
        ].join("\n");
        return html.replace(found[0], () => block);
    }
    const block = [
        `${indent}<!-- ${marker}:start -->`,
        ...lines.map((line) => indent + line),
        `${indent}<!-- ${marker}:end -->`,
    ].join("\n");
    const at = insertAt(html);
    if (at === -1) throw new Error(`Could not place the ${marker} block`);
    return `${html.slice(0, at)}${block}\n${html.slice(at)}`;
}

/** Remove the block between `<!-- marker:start/end -->`, if the page has one. */
function unstamp(html, marker) {
    return html.replace(new RegExp(`[ \\t]*<!-- ${marker}:start -->[\\s\\S]*?<!-- ${marker}:end -->\\n?`), "");
}

function seoLines(file, html, meta) {
    const title = extractTitle(html);
    const canonical = canonicalFor(file);
    const description = meta.description;
    let jsonld = meta.jsonld || null;
    if (!jsonld && meta.article) {
        jsonld = {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: title,
            description,
            url: canonical,
            image: OG_IMAGE,
            ...(meta.published ? { datePublished: meta.published } : {}),
            author: { "@type": "Person", name: SITE_NAME, url: `${ORIGIN}/` },
        };
    }
    const lines = [
        `<link rel="preload" href="${FONT_URL}" as="font" type="font/otf" crossorigin>`,
        `<meta name="description" content="${escapeAttr(description)}">`,
        `<link rel="canonical" href="${canonical}">`,
        `<meta property="og:site_name" content="${escapeAttr(SITE_NAME)}">`,
        `<meta property="og:type" content="${meta.ogType}">`,
        `<meta property="og:title" content="${escapeAttr(title)}">`,
        `<meta property="og:description" content="${escapeAttr(description)}">`,
        `<meta property="og:url" content="${canonical}">`,
        `<meta property="og:image" content="${OG_IMAGE}">`,
        `<meta property="og:image:width" content="1200">`,
        `<meta property="og:image:height" content="630">`,
        `<meta name="twitter:card" content="summary_large_image">`,
        `<meta name="twitter:title" content="${escapeAttr(title)}">`,
        `<meta name="twitter:description" content="${escapeAttr(description)}">`,
        `<meta name="twitter:image" content="${OG_IMAGE}">`,
        ...(meta.themeColor
            ? [`<meta name="theme-color" content="${escapeAttr(meta.themeColor)}">`]
            : [
                  `<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">`,
                  `<meta name="theme-color" content="#15130f" media="(prefers-color-scheme: dark)">`,
              ]),
    ];
    if (meta.published) lines.push(`<meta property="article:published_time" content="${escapeAttr(meta.published)}">`);
    if (meta.noindex) lines.push(`<meta name="robots" content="noindex">`);
    if (jsonld) lines.push(`<script type="application/ld+json">${JSON.stringify(jsonld)}</script>`);
    return lines;
}

/** The header block: name, social links (on WITH_SOCIALS pages) and menu. The name is
 *  the homepage's <h1>, and a plain <p> elsewhere so the other pages keep their own
 *  <h1>. It is not a link; the menu's "About Me" goes home. */
function headerLines(file) {
    const home = file === "index.html";
    const name = home
        ? `    <h1 class="site-name">Vimal</h1>`
        : `    <p class="site-name">Vimal</p>`;

    const socials = SOCIAL_LINKS.flatMap((link) => {
        const target = link.external ? ` target="_blank" rel="noopener noreferrer"` : "";
        return [
            `        <a href="${escapeAttr(link.href)}" class="${link.className}"${target}>`,
            `            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${link.path}"/></svg>`,
            `            ${link.label}`,
            `        </a>`,
        ];
    });

    const items = NAV_LINKS.map((link) => {
        const current = NAV_CURRENT[file] === link.href ? ' aria-current="page"' : navParent(file) === link.href ? ' aria-current="true"' : "";
        return `            <li><a href="${link.href}"${current}>${link.label}</a></li>`;
    });

    return [
        `<header class="site-header">`,
        name,
        ...(WITH_SOCIALS.has(file) ? [`    <div class="social-links">`, ...socials, `    </div>`] : []),
        `    <nav class="site-nav" aria-label="Site navigation">`,
        `        <ul>`,
        ...items,
        `        </ul>`,
        `    </nav>`,
        `</header>`,
    ];
}

/** Root HTML pages to stamp. Untracked scratch files are skipped with a note;
 *  a tracked page missing from PAGES is an error so no page ships without metadata. */
function listPages() {
    const all = fs.readdirSync(root).filter((name) => name.toLowerCase().endsWith(".html")).sort();
    let tracked = null;
    try {
        tracked = new Set(
            execSync("git ls-files -- '*.html'", { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
                .split("\n")
                .filter(Boolean),
        );
    } catch {
        tracked = null; // not a git checkout: treat every file as tracked
    }

    const pages = [];
    const missing = [];
    for (const file of all) {
        if (PAGES[file]) pages.push(file);
        else if (tracked && !tracked.has(file)) console.log(`Skipping untracked ${file} (no entry in PAGES)`);
        else missing.push(file);
    }
    if (missing.length) {
        console.error(`No metadata for: ${missing.join(", ")} — add them to PAGES in scripts/build.mjs`);
        process.exit(1);
    }
    return pages;
}

function main() {
    const files = listPages();

    let changed = 0;
    const sitemapUrls = [];

    for (const file of files) {
        const filePath = path.join(root, file);
        const html = fs.readFileSync(filePath, "utf8");
        const meta = PAGES[file];

        const headIndent = (html.match(/\n([ \t]+)<meta charset/i) || [, "    "])[1];
        let next = stamp(html, "seo", seoLines(file, html, meta), headIndent, (h) => h.search(/[ \t]*<\/head>/i));

        if (meta.standalone) {
            next = unstamp(next, "header");
        } else {
            const bodyIndent = (next.match(/<body[^>]*>\n([ \t]*)\S/) || [, "    "])[1];
            next = stamp(next, "header", headerLines(file), bodyIndent, (h) => {
                const open = h.match(/<body[^>]*>\n?/i);
                return open ? open.index + open[0].length : -1;
            });
        }

        if (next !== html) {
            changed += 1;
            if (!checkMode) fs.writeFileSync(filePath, next, "utf8");
        }
        if (!meta.noindex) sitemapUrls.push(canonicalFor(file));
    }

    const sitemap = [
        `<?xml version="1.0" encoding="UTF-8"?>`,
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
        ...sitemapUrls.sort().map((url) => `  <url><loc>${url}</loc></url>`),
        `</urlset>`,
        ``,
    ].join("\n");
    const sitemapPath = path.join(root, "sitemap.xml");
    if (!fs.existsSync(sitemapPath) || fs.readFileSync(sitemapPath, "utf8") !== sitemap) {
        changed += 1;
        if (!checkMode) fs.writeFileSync(sitemapPath, sitemap, "utf8");
    }

    console.log(
        checkMode
            ? `Check complete: ${changed} file(s) out of date (${sitemapUrls.length} URLs in sitemap).`
            : `Stamped ${files.length} page(s); ${changed} file(s) updated; sitemap has ${sitemapUrls.length} URLs.`,
    );
    if (checkMode && changed > 0) process.exit(1);
}

main();
