/**
 * The seven catalogues against each other: every language has every key the
 * Swiss German one has and no other, no string is empty, and each keeps the
 * placeholders of the German one — a translation that dropped `{{version}}`
 * would print the braces. The credit to the museum says "inspired by" and
 * never "from": the exhibits are this site's own. It says "most": the slow LC
 * circuit is a classroom classic, not one of the museum's.
 */
import { describe, expect, it } from "vitest";
import { EXHIBITS } from "@/features/experiments/exhibits";
import { catalogue, exhibitFile } from "../../../whole-catalogue";
import { LANGUAGE_CODES } from "./languages";

const CHECKS = import.meta.glob<{ key: string; derived: boolean }[]>("../../features/experiments/checks/*.json", {
  eager: true,
  import: "default",
});

type Tree = { [key: string]: string | Tree };

const FILES = Object.keys(import.meta.glob("./locales/*.json"));
const EXHIBIT_FILES = Object.keys(import.meta.glob("./locales/exhibits/*/*.json"));

const read = (code: string) => catalogue(code);

function flatten(tree: Tree, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out.set(path, value);
    else for (const [k, v] of flatten(value, path)) out.set(k, v);
  }
  return out;
}

const placeholders = (text: string) => [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort();

const german = flatten(read("de-CH"));

describe("the catalogues", () => {
  it("are one per language the site offers", () => {
    const files = FILES.map((path) => path.replace(/^.*\/(.+)\.json$/, "$1")).sort();
    expect(files).toEqual([...LANGUAGE_CODES].sort());
  });

  // An exhibit's words come with its page (`index.ts`): a language's file that is
  // missing would leave the page in German, one in the wrong nesting unread.
  it("have each exhibit's words in a file per language, and only its own", () => {
    const expected = EXHIBITS.flatMap(({ exhibit }) =>
      LANGUAGE_CODES.map((code) => `./locales/exhibits/${exhibit}/${code}.json`),
    );
    expect([...EXHIBIT_FILES].sort()).toEqual(expected.sort());
    for (const { exhibit } of EXHIBITS) {
      const { experiments, ...others } = exhibitFile(exhibit, "de-CH") as Record<string, Tree>;
      const { checks, ...own } = experiments as Record<string, Tree>;
      expect(others).toEqual({});
      expect(Object.keys(own)).toEqual([exhibit]);
      expect(Object.keys((checks.cases ?? {}) as Tree)).toEqual([exhibit]);
    }
  });

  for (const code of LANGUAGE_CODES) {
    const words = flatten(read(code));

    it(`${code} has exactly the Swiss German keys, none of them empty`, () => {
      expect([...words.keys()].filter((key) => !german.has(key))).toEqual([]);
      expect([...german.keys()].filter((key) => !words.has(key))).toEqual([]);
      expect([...words].filter(([, text]) => !text.trim()).map(([key]) => key)).toEqual([]);
    });

    it(`${code} keeps every placeholder`, () => {
      const lost = [...german]
        .filter(([key, text]) => words.has(key) && placeholders(text).join() !== placeholders(words.get(key)!).join())
        .map(([key]) => key);
      expect(lost).toEqual([]);
    });
  }

  // A derived case shows the step from its sources (`check-section.tsx`); a
  // missing one printed its key on the hot-air organ's page (2026-12-03).
  it("give every derived check case the step it was derived by", () => {
    const missing = Object.entries(CHECKS).flatMap(([file, cases]) =>
      cases
        .filter((item) => item.derived)
        .map((item) => `experiments.checks.cases.${file.replace(/^.*\/(.+)\.json$/, "$1")}.${item.key}.step`)
        .filter((key) => !german.get(key)),
    );
    expect(missing).toEqual([]);
  });

  it("credit the museum as the model, never as the source", () => {
    expect(german.get("experiments.overview.credit")).toMatch(/^Viele Exponate sind inspiriert von/);
    expect(german.get("site.about.model")).toMatch(/^Viele Exponate sind inspiriert von/);
    for (const text of german.values()) expect(text).not.toMatch(/aus dem (Swiss Science Center )?Technorama/);
  });
});
