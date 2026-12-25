/**
 * A language's whole catalogue from the disk: the site's words with every
 * exhibit's own (`locales/exhibits/<exhibit>/<code>.json`) laid in. For the
 * build, which writes each exhibit's words into its page as sent
 * (`link-pages.ts`), and for the tests. The app never reads it: it fetches an
 * exhibit's words with its page (`src/shared/i18n/index.ts`).
 */

import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

export type Tree = { [key: string]: string | Tree };

const LOCALES = path.resolve(__dirname, "src/shared/i18n/locales");

const read = (file: string) => JSON.parse(readFileSync(file, "utf8")) as Tree;

function lay(into: Tree, from: Tree): Tree {
  for (const [key, value] of Object.entries(from)) {
    if (typeof value === "string") into[key] = value;
    else into[key] = lay((into[key] as Tree | undefined) ?? {}, value);
  }
  return into;
}

/** One exhibit's own file in `code`, as it stands. */
export const exhibitFile = (exhibit: string, code: string): Tree =>
  read(path.join(LOCALES, "exhibits", exhibit, `${code}.json`));

/** `code`'s words, the exhibits' included. */
export function catalogue(code: string): Tree {
  const words = read(path.join(LOCALES, `${code}.json`));
  for (const exhibit of readdirSync(path.join(LOCALES, "exhibits"))) lay(words, exhibitFile(exhibit, code));
  return words;
}
