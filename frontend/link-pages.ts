/**
 * The pages as they are sent, before any script has run: the built
 * `index.html` once per address the site has, with that page's title,
 * description, address and picture in its head and, for the pages a search
 * engine should find, its German words in its body. Written by the build
 * (`vite.config.ts`) beside `index.html`, never by hand: `dist/<path>.html`,
 * which Caddy serves for `/<path>` (deploy/Caddyfile), and `404.html`, which it
 * serves with a 404 for every address the site does not have.
 *
 * Files, for three readers that run no script or run it late:
 * - **Link previews.** WhatsApp, Signal, LinkedIn and the rest read the head
 *   as it is sent; a title the app sets once it has loaded is one they never
 *   see. The pictures are `public/previews/<card>.jpg`, photographed by
 *   `scripts/write-previews.mjs`.
 * - **Search engines** (Marcel, 2026-12-15, Google's first milestone mail):
 *   each indexed page names itself as canonical, and its body holds the words
 *   the app will show, an exhibit's sections in the page's order and the list
 *   pages' links to every exhibit. Google renders the script and reads the
 *   page as drawn; Bing, the engines that use it, and the AI search tools read
 *   only what is sent. The app replaces the body as it starts
 *   (`createRoot`), and `index.html` keeps them out of sight until then, so
 *   a reader sees them only without script or when the app does not start.
 * - **The status.** An address that is no page of the site had the shell with
 *   a 200, so a scanner's guesses and mistyped links looked like pages ("soft
 *   404s"). Every page has its file now, so Caddy can answer the rest with 404.
 *
 * German only: a request names no language a page could be chosen by, and
 * de-CH is the site's fallback; the reader's language is the app's to switch.
 *
 * What it deliberately does not do: change anything else in the page. The
 * scripts, the styles and the shell are the overview's to the byte, so the
 * site that loads from `/sky` is the site that loads from `/`.
 */

export const SITE = "https://staunlabor.app";

/** The pictures' size: Open Graph's large card, which WhatsApp shows whole. */
export const PREVIEW_SIZE = { width: 1200, height: 630 } as const;

/** One address's page as it is sent. */
export interface ShellPage {
  /** `/`, `/sky`, `/basics/first-order`. */
  path: string;
  /** The whole `<title>`, "… — Staunlabor". */
  title: string;
  description: string;
  /** The link preview's picture, `public/previews/<card>.jpg`. */
  card: string;
  cardAlt: string;
  /** A page a search engine should list: it names itself as canonical. The
   *  others (the legal pages, the account's, the random button) say
   *  `noindex` instead, as their pages do once the script has run. */
  indexed: boolean;
  /** What the page says before its script has run, as HTML. */
  body?: string;
}

export interface ShellFile {
  file: string;
  html: string;
}

/** Every tag a link preview reads: the overview's are taken out, never left
 *  beside the page's own, since a reader that meets two `og:title`s may take
 *  either. */
const PREVIEW_TAG = /\s*<meta\s[^>]*(?:property="og:[^"]*"|name="(?:description|twitter:[^"]*)")[^>]*>/g;
const TITLE = /<title>[^<]*<\/title>/;
const ROOT = '<div id="root"></div>';
/** A route the router knows and a file name Caddy can try: lower-case words
 *  joined by hyphens, in one or more parts, or the front page. */
const PATH = /^\/(?:[a-z]+(?:-[a-z]+)*(?:\/[a-z]+(?:-[a-z]+)*)*)?$/;

export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function previewImage(name: string): string {
  return `${SITE}/previews/${name}.jpg`;
}

function checkedIndex(index: string): void {
  if (!TITLE.test(index) || !index.includes("</head>") || !index.includes(ROOT)) {
    throw new Error("index.html has no <title>, no </head> or no empty root");
  }
}

/** `index` with `page`'s head and body in place of the overview's. */
export function shellPage(index: string, page: ShellPage): ShellFile {
  if (!PATH.test(page.path)) throw new Error(`${page.path}: not a path a page can be written for`);
  checkedIndex(index);
  const tags: [string, string, string][] = [
    ["name", "description", page.description],
    ["property", "og:type", "website"],
    ["property", "og:site_name", "Staunlabor"],
    ["property", "og:locale", "de_CH"],
    ["property", "og:url", `${SITE}${page.path}`],
    ["property", "og:title", page.title],
    ["property", "og:description", page.description],
    ["property", "og:image", previewImage(page.card)],
    ["property", "og:image:type", "image/jpeg"],
    ["property", "og:image:width", String(PREVIEW_SIZE.width)],
    ["property", "og:image:height", String(PREVIEW_SIZE.height)],
    ["property", "og:image:alt", page.cardAlt],
    ["name", "twitter:card", "summary_large_image"],
  ];
  const head = tags.map(([kind, name, value]) => `    <meta ${kind}="${name}" content="${escapeHtml(value)}" />`);
  head.push(
    page.indexed
      ? `    <link rel="canonical" href="${SITE}${page.path}" />`
      : '    <meta name="robots" content="noindex" />',
  );
  let html = index
    .replace(PREVIEW_TAG, "")
    .replace(TITLE, `<title>${escapeHtml(page.title)}</title>`)
    .replace("</head>", `${head.join("\n")}\n  </head>`);
  if (page.body) html = html.replace(ROOT, `<div id="root">${page.body}</div>`);
  return { file: page.path === "/" ? "index.html" : `${page.path.slice(1)}.html`, html };
}

export function shellPages(index: string, pages: readonly ShellPage[]): ShellFile[] {
  const paths = new Set<string>();
  for (const { path } of pages) {
    if (paths.has(path)) throw new Error(`${path}: two pages for one address`);
    paths.add(path);
  }
  return pages.map((page) => shellPage(index, page));
}

/** The answer for an address the site does not have: the shell as it is,
 *  unindexed, which Caddy sends with a 404 and in which the app shows its own
 *  "not found". */
export function notFoundPage(index: string): ShellFile {
  checkedIndex(index);
  return {
    file: "404.html",
    html: index.replace("</head>", '    <meta name="robots" content="noindex" />\n  </head>'),
  };
}

// ── The German words ────────────────────────────────────────────────────

/** A whole catalogue, the exhibits' own words in it (`whole-catalogue.ts`). */
type Catalogue = { readonly [key: string]: unknown };

/** The string at `key` (dots between the parts), or an error naming the key:
 *  a page that would be sent as "undefined" is a build that fails. */
function word(catalogue: Catalogue, key: string): string {
  let at: unknown = catalogue;
  for (const part of key.split(".")) at = (at as Catalogue | undefined)?.[part];
  if (typeof at !== "string" || at === "") throw new Error(`${key}: no text in de-CH`);
  return at;
}

/** Inline markup the catalogue's sentences may carry for the app (`<strong>`,
 *  `<1>`): the words stay, the tags go. */
const MARKUP = /<\/?(?:[a-z]+|\d+)\s*\/?>/g;

/** The sentences of one of an exhibit's sections, as the page has them, in
 *  their order: every string of the section that is a sentence of prose.
 *  Labels and the strings that wait for a number the page computes
 *  (`{{value}}`) are left out; they mean nothing without the page. */
export function prose(section: unknown): string[] {
  if (typeof section === "string") {
    return section.length >= 40 && !section.includes("{{") ? [section.replace(MARKUP, "")] : [];
  }
  if (section && typeof section === "object") return Object.values(section).flatMap(prose);
  return [];
}

const paragraphs = (texts: readonly string[]) => texts.map((text) => `<p>${escapeHtml(text)}</p>`).join("");

/** The body's frame: the site's measure, so the words a reader may glimpse
 *  while the app loads sit where the page will. `data-sent` is what `index.html`
 *  hides them by, for a reader whose browser runs the app. */
const main = (inner: string) => `<main data-sent class="mx-auto max-w-3xl space-y-4 px-4 py-8">${inner}</main>`;

/** An exhibit as the page has it, in its parts' order (`docs/page.md`): at the
 *  exhibit, the trick, the mathematical background, how it is computed. The
 *  play and its examples are drawings and numbers, not words. */
function exhibitBody(catalogue: Catalogue, exhibit: string, listPath: string): string {
  const say = (key: string) => escapeHtml(word(catalogue, key));
  const block = (catalogue.experiments as Catalogue)[exhibit] as Catalogue | undefined;
  // Without this the page went out with its title alone, and nothing failed.
  if (!block) throw new Error(`experiments.${exhibit}: no words in de-CH`);
  const parts: [string, unknown][] = [
    ["at_the_exhibit", block.at],
    ["sweet_spot", block.sweet],
    ["what_happens", block.model],
    ["computed", block.computed],
  ];
  const sections = parts
    .map(([name, section]) => [name, prose(section)] as const)
    .filter(([, texts]) => texts.length > 0)
    .map(([name, texts]) => `<h2>${say(`experiments.frame.${name}`)}</h2>${paragraphs(texts)}`);
  return main(
    `<p>${say("experiments.frame.eyebrow")}</p>` +
      `<h1>${say(`experiments.exhibits.${exhibit}.title`)}</h1>` +
      `<p>${say(`experiments.exhibits.${exhibit}.summary`)}</p>` +
      `<p><strong>${say(`experiments.exhibits.${exhibit}.question`)}</strong></p>` +
      sections.join("") +
      `<p><a href="${listPath}">${say("experiments.overview.all")}</a></p>`,
  );
}

/** Every exhibit by its title, its question and a link to it. */
function exhibitList(catalogue: Catalogue, entries: readonly { exhibit: string; path: string }[]): string {
  const items = entries.map(({ exhibit, path }) => {
    const title = escapeHtml(word(catalogue, `experiments.exhibits.${exhibit}.title`));
    const question = escapeHtml(word(catalogue, `experiments.exhibits.${exhibit}.question`));
    return `<li><a href="${path}">${title}</a>: ${question}</li>`;
  });
  return `<ul>${items.join("")}</ul>`;
}

/** The exhibits' pages, with the German words they are announced and read
 *  by. An exhibit without its title, summary or question is an error, not a
 *  page that previews as "undefined". */
export function exhibitPages(
  entries: readonly { exhibit: string; path: string }[],
  catalogue: Catalogue,
  listPath: string,
): ShellPage[] {
  const name = word(catalogue, "app.name");
  return entries.map(({ exhibit, path }) => {
    const title = word(catalogue, `experiments.exhibits.${exhibit}.title`);
    return {
      path,
      title: `${title} — ${name}`,
      description: word(catalogue, `experiments.exhibits.${exhibit}.summary`),
      card: exhibit,
      cardAlt: title,
      indexed: true,
      body: exhibitBody(catalogue, exhibit, listPath),
    };
  });
}

/** The site's other addresses, as the router has them (`app/routes.tsx`). */
export interface SiteRoutes {
  exhibits: string;
  topics: string;
  questions: string;
  teaching: string;
  about: string;
  /** The course: lesson 0 at the basics' own address, then the lessons. */
  lessons: readonly { lesson: string; path: string }[];
  basics: string;
  /** Pages with nothing for a search engine: the legal pages, the random
   *  button, the account's pages signed in and out. */
  unindexed: readonly string[];
}

/** The pages that are not an exhibit's, each with the title and description
 *  its page declares (`usePageSeo`), the list pages with every exhibit. */
export function sitePages(
  entries: readonly { exhibit: string; path: string }[],
  catalogue: Catalogue,
  routes: SiteRoutes,
): ShellPage[] {
  const name = word(catalogue, "app.name");
  const tagline = word(catalogue, "app.tagline");
  const list = exhibitList(catalogue, entries);
  const page = (path: string, title: string, description: string, body?: string): ShellPage => ({
    path,
    title: `${title} — ${name}`,
    description,
    card: "overview",
    cardAlt: `${name} — ${tagline}`,
    indexed: true,
    body: main(`<h1>${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p>${body ?? ""}`),
  });
  const titled = (path: string, key: string, body?: string) =>
    page(path, word(catalogue, `${key}.title`), word(catalogue, `${key}.lead`), body);
  return [
    { ...page("/", name, word(catalogue, "experiments.overview.lead"), list), title: `${name} — ${tagline}` },
    page(routes.exhibits, word(catalogue, "experiments.overview.all"), word(catalogue, "experiments.list.lead"), list),
    titled(routes.topics, "experiments.topic_page"),
    titled(routes.questions, "experiments.question_page", list),
    titled(routes.teaching, "experiments.teaching_page"),
    titled(routes.about, "site.about"),
    ...routes.lessons.map(({ lesson, path }) =>
      path === routes.basics
        ? page(path, word(catalogue, "course.title"), word(catalogue, "course.tagline"))
        : page(
            path,
            word(catalogue, `course.lessons.${lesson}.title`),
            word(catalogue, `course.lessons.${lesson}.summary`),
          ),
    ),
    ...routes.unindexed.map((path) => ({
      ...page(path, name, tagline),
      title: `${name} — ${tagline}`,
      indexed: false,
      body: undefined,
    })),
  ];
}
