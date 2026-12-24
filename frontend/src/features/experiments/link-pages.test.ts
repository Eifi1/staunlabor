/// <reference types="node" />
// The test reads the pictures and the page from the disk, as the build does.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { ReactElement, ReactNode } from "react";
import { createRoutesFromChildren, type RouteObject } from "react-router";
import { describe, expect, it } from "vitest";
import type { Words } from "@/test/catalogue";
import { AppRoutes } from "@/app/routes";
import { BASICS_PATH, LESSONS } from "@/features/course/lessons";
import { PRIVATE_PATHS, SITE_PATHS } from "@/shared/lib/site-paths";
import { EXHIBITS, EXHIBITS_PATH, QUESTIONS_PATH } from "./exhibits";
import { TOPICS_PATH } from "./topics";
import { TEACHING_PATH } from "./teaching";
import { RANDOM_PATH } from "./random-exhibit";
import {
  exhibitPages,
  notFoundPage,
  PREVIEW_SIZE,
  previewImage,
  prose,
  shellPage,
  shellPages,
  SITE,
  sitePages,
  type ShellPage,
} from "../../../link-pages";
import { SITE_ROUTES } from "../../../site-routes";
import { catalogue } from "../../../whole-catalogue";

const de = catalogue("de-CH") as Words;
const at = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));
const INDEX = readFileSync(at("../../../index.html"), "utf8");
const ROUTES = SITE_ROUTES;
const EXHIBIT_PAGES = exhibitPages(EXHIBITS, de, EXHIBITS_PATH);
const PAGES = [...EXHIBIT_PAGES, ...sitePages(EXHIBITS, de, ROUTES)];
const page = (path: string) => PAGES.find((p) => p.path === path)!;

/** A JPEG's size, from its frame header (SOF0–SOF3). */
function jpegSize(bytes: Buffer): { width: number; height: number } {
  let offset = 2;
  while (offset + 9 < bytes.length) {
    const marker = bytes[offset + 1];
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7) };
    }
    offset += 2 + bytes.readUInt16BE(offset + 2);
  }
  throw new Error("no frame header");
}

/** Every address the router draws a page at, "*" (the "not found") aside. */
function routePaths(routes: RouteObject[], base = ""): string[] {
  return routes.flatMap((route) => {
    if (route.path === "*") return [];
    // The kit's signed-out routes have whole paths, the site's a part.
    const here = route.path === undefined ? base : route.path.startsWith("/") ? route.path : `${base}/${route.path}`;
    const own = route.index ? [base || "/"] : route.path === undefined ? [] : [here];
    return [...own, ...routePaths(route.children ?? [], here)];
  });
}

const tagCount = (html: string, attribute: string) => html.split(attribute).length - 1;
const content = (html: string, attribute: string) => new RegExp(`${attribute} content="([^"]*)"`).exec(html)?.[1];
const canonical = (html: string) => /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1];

describe("the pages as they are sent", () => {
  it("spells every address as the app does", () => {
    expect(SITE_ROUTES).toMatchObject({
      exhibits: EXHIBITS_PATH,
      topics: TOPICS_PATH,
      questions: QUESTIONS_PATH,
      teaching: TEACHING_PATH,
      about: SITE_PATHS.about,
      basics: BASICS_PATH,
    });
    expect(SITE_ROUTES.lessons).toEqual(LESSONS.map(({ lesson, path }) => ({ lesson, path })));
    for (const path of [RANDOM_PATH, SITE_PATHS.imprint, SITE_PATHS.privacy, SITE_PATHS.login, ...PRIVATE_PATHS]) {
      expect(SITE_ROUTES.unindexed).toContain(path);
    }
  });

  it("writes a page for every address the router has, and for no other", () => {
    const element = AppRoutes() as ReactElement<{ children: ReactNode }>;
    const routed = routePaths(createRoutesFromChildren(element.props.children));
    expect([...PAGES.map((p) => p.path)].sort()).toEqual([...routed].sort());
  });

  it("names each file for its route, the overview's being index.html", () => {
    const files = shellPages(INDEX, PAGES).map((file) => file.file);
    expect(files).toContain("index.html");
    expect(files).toContain("sky.html");
    expect(files).toContain("basics/first-order.html");
    expect(files).toContain("basics.html");
    expect(files.filter((file) => file === "index.html")).toHaveLength(1);
  });

  it("puts the exhibit's own title, summary, address and picture where a link preview reads them, once each", () => {
    const { html } = shellPage(INDEX, page("/sky"));
    const { title, summary } = de.experiments.exhibits.sky;
    expect(content(html, 'property="og:title"')).toBe(`${title} — Staunlabor`);
    expect(content(html, 'property="og:url"')).toBe(`${SITE}/sky`);
    expect(content(html, 'property="og:image"')).toBe(previewImage("sky"));
    expect(content(html, 'property="og:image:width"')).toBe(String(PREVIEW_SIZE.width));
    expect(content(html, 'property="og:image:height"')).toBe(String(PREVIEW_SIZE.height));
    expect(content(html, 'name="twitter:card"')).toBe("summary_large_image");
    expect(html).toContain(`<title>${title} — Staunlabor</title>`);
    for (const attribute of ['property="og:title"', 'property="og:image"', 'name="description"', 'rel="canonical"']) {
      expect(tagCount(html, attribute)).toBe(1);
    }
    expect(content(html, 'name="description"')).toBe(summary);
    expect(html).not.toContain(previewImage("overview"));
  });

  it("names an indexed page's own address as canonical, and keeps the others out of the index", () => {
    expect(canonical(shellPage(INDEX, page("/sky")).html)).toBe(`${SITE}/sky`);
    expect(canonical(shellPage(INDEX, page("/")).html)).toBe(`${SITE}/`);
    expect(canonical(shellPage(INDEX, page("/basics/numerics")).html)).toBe(`${SITE}/basics/numerics`);
    for (const path of ROUTES.unindexed) {
      const { html } = shellPage(INDEX, page(path));
      expect(canonical(html), path).toBeUndefined();
      expect(html, path).toContain('<meta name="robots" content="noindex" />');
    }
    const missing = notFoundPage(INDEX);
    expect(missing.file).toBe("404.html");
    expect(missing.html).toContain('<meta name="robots" content="noindex" />');
    expect(canonical(missing.html)).toBeUndefined();
  });

  it("gives every page but the exhibits' the title and description its page declares", () => {
    expect(shellPage(INDEX, page("/")).html).toContain(
      "<title>Staunlabor — Exponate zum Anfassen, nachgerechnet</title>",
    );
    expect(shellPage(INDEX, page(EXHIBITS_PATH)).html).toContain("<title>Alle Exponate — Staunlabor</title>");
    expect(content(shellPage(INDEX, page(TOPICS_PATH)).html, 'name="description"')).toBe(
      de.experiments.topic_page.lead,
    );
    expect(shellPage(INDEX, page("/basics/two-mass")).html).toContain(
      `<title>${de.course.lessons.two_mass.title} — Staunlabor</title>`,
    );
  });

  it("sends an exhibit's words in its parts' order, without the labels and the computed numbers", () => {
    const { html } = shellPage(INDEX, page("/coriolis"));
    const body = /<div id="root">([\s\S]*)<\/div>\s*<script/.exec(html)![1];
    const order = ["Am Exponat", "Der Trick", "Mathematischer Hintergrund", "Wie es gerechnet wird"];
    const where = order.map((heading) => body.indexOf(`<h2>${heading}</h2>`));
    expect(where.every((index) => index > 0)).toBe(true);
    expect([...where].sort((a, b) => a - b)).toEqual(where);
    expect(body).toContain(`<h1>${de.experiments.exhibits.coriolis.title}</h1>`);
    expect(body).toContain("Niemand stösst den Ball zur Seite.");
    expect(body).toContain('<a href="/exhibits">Alle Exponate</a>');
    expect(body).not.toMatch(/\{\{|undefined/);
  });

  it("lists every exhibit with a link on the overview, the list and the questions", () => {
    for (const path of ["/", EXHIBITS_PATH, QUESTIONS_PATH]) {
      const { html } = shellPage(INDEX, page(path));
      for (const { path: exhibit } of EXHIBITS) expect(html, `${path} → ${exhibit}`).toContain(`<a href="${exhibit}">`);
    }
  });

  it("takes the sentences of a section, not its labels, its placeholders or its markup", () => {
    const section = {
      label: "Drehzahl",
      sentence: "Der Ball biegt ab und verfehlt den anderen, obwohl ihn niemand anstösst.",
      computed: "Bei {{rpm}} Umdrehungen pro Minute verfehlt er den Sitz um {{angle}}.",
      nested: { marked: "Er fliegt <strong>geradeaus</strong>, nur nicht dorthin, wohin man zielt." },
    };
    expect(prose(section)).toEqual([
      "Der Ball biegt ab und verfehlt den anderen, obwohl ihn niemand anstösst.",
      "Er fliegt geradeaus, nur nicht dorthin, wohin man zielt.",
    ]);
  });

  it("leaves everything else in the page as the overview's", () => {
    const strip = (html: string) =>
      html
        .replace(/\s*<meta\s[^>]*(?:property="og:[^"]*"|name="(?:description|twitter:[^"]*|robots)")[^>]*>/g, "")
        .replace(/\s*<link rel="canonical"[^>]*>/, "")
        .replace(/<title>[^<]*<\/title>/, "")
        .replace(/<div id="root">[\s\S]*<\/div>(\s*<script)/, '<div id="root"></div>$1');
    for (const { html } of shellPages(INDEX, PAGES)) expect(strip(html)).toBe(strip(INDEX));
    expect(strip(notFoundPage(INDEX).html)).toBe(strip(INDEX));
  });

  it("escapes what it writes into the page", () => {
    const odd: ShellPage = {
      path: "/x",
      title: 'A "B" <C> & D',
      description: "1 < 2",
      card: "x",
      cardAlt: "x",
      indexed: true,
    };
    const { html } = shellPage(INDEX, odd);
    expect(html).toContain("A &quot;B&quot; &lt;C&gt; &amp; D");
    expect(html).toContain('content="1 &lt; 2"');
    expect(html).not.toContain("<C>");
  });

  it("refuses a route it could not name a file for, an index without its head, two pages for one address and an exhibit without its texts", () => {
    const odd: ShellPage = { path: "/../x", title: "X", description: "Y", card: "x", cardAlt: "x", indexed: true };
    expect(() => shellPage(INDEX, odd)).toThrow(/not a path/);
    expect(() => shellPage("<html></html>", { ...odd, path: "/x" })).toThrow(/no <title>/);
    expect(() => shellPages(INDEX, [page("/sky"), page("/sky")])).toThrow(/two pages/);
    expect(() => exhibitPages([{ exhibit: "nothing", path: "/nothing" }], de, EXHIBITS_PATH)).toThrow(/nothing/);
  });

  it("announces the overview with its own picture", () => {
    expect(content(INDEX, 'property="og:image"')).toBe(previewImage("overview"));
    expect(content(INDEX, 'name="twitter:card"')).toBe("summary_large_image");
  });

  it("has a picture for every card, of the size it says and small enough for WhatsApp to show it large", () => {
    for (const card of ["overview", ...EXHIBITS.map((entry) => entry.exhibit)]) {
      const file = at(`../../../public/previews/${card}.jpg`);
      // Missing: `node scripts/write-previews.mjs ${card}`, and commit it.
      expect(existsSync(file), card).toBe(true);
      const bytes = readFileSync(file);
      expect(jpegSize(bytes), card).toEqual(PREVIEW_SIZE);
      expect(bytes.length, card).toBeLessThan(300_000);
    }
  });
});
