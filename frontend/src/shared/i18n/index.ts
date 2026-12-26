import i18n from "i18next";
import { createI18nextBootstrap, type I18nextStartOptions } from "@eifi1/ui-kit/i18next";
import { uiKitLabelsDeCh } from "@eifi1/ui-kit/i18n/de-CH";
import deCH from "./catalogues/de-CH";
import { LANGUAGE_CODES, languages, type LanguageCode } from "./languages";

/**
 * The site's words: one catalogue per language, Swiss German compiled in (the
 * fallback every key falls back to), every other language fetched when it is
 * first shown, with the kit's catalogue for it, so a reader of one language
 * never downloads the six others and a screen never mixes the kit's words in
 * one language with the site's in another. An exhibit's own words stand in a file
 * of their own per language (`locales/exhibits/<exhibit>/<code>.json`, nested as
 * the catalogue is) and come with its page; the catalogue keeps what the
 * overview and the lists show of every exhibit (`experiments.exhibits`).
 *
 * The kit's `createI18nextBootstrap` (ui-kit 0.68, which took this module's
 * loader and `kit-labels.ts`): the switch fetches both halves before it
 * switches, `<html lang>` follows, every catalogue gets the plural forms its
 * language needs, and the reader's own pick is kept on this device.
 *
 * Which language: the one picked on this device, else the browser's first one
 * the site offers, else Swiss German. An account's language is deliberately
 * not consulted (no `account` is passed), though the site has accounts.
 */

type Words = Record<string, unknown>;

/** A language's words: the site's own, and each exhibit's, fetched as asked. */
interface Catalogue {
  words: Words;
  exhibits: Record<string, () => Promise<Words>>;
}

/** Every other language, its words and the list of its exhibits' chunks. */
const FETCHED: Record<Exclude<LanguageCode, "de-CH">, () => Promise<{ default: Catalogue }>> = {
  en: () => import("./catalogues/en"),
  es: () => import("./catalogues/es"),
  fr: () => import("./catalogues/fr"),
  it: () => import("./catalogues/it"),
  hu: () => import("./catalogues/hu"),
  zh: () => import("./catalogues/zh"),
};

const catalogue = async (code: LanguageCode): Promise<Catalogue> =>
  code === "de-CH" ? deCH : (await FETCHED[code]()).default;

/** `../locales/exhibits/sky/de-CH.json` → `sky`. */
const exhibitOf = (path: string) => path.split("/").at(-2)!;

const EXHIBITS = Object.keys(deCH.exhibits).map(exhibitOf);

const exhibitWords = async (exhibit: string, code: LanguageCode): Promise<Words> => {
  const words = (await catalogue(code)).exhibits[`../locales/exhibits/${exhibit}/${code}.json`];
  if (!words) throw new Error(`no words for the exhibit "${exhibit}" in ${code}`);
  return words();
};

const bootstrap = createI18nextBootstrap({
  i18n,
  languages,
  bundled: deCH.words,
  load: (code) => (code === "de-CH" ? undefined : catalogue(code).then(({ words }) => words)),
  // An exhibit's words are a part, fetched with its page: all of them in one
  // catalogue were 7 MB of every reader's first load (2026-12-24).
  parts: Object.fromEntries(EXHIBITS.map((exhibit) => [exhibit, (code) => exhibitWords(exhibit, code)])) as Record<
    string,
    (code: LanguageCode) => Promise<Words>
  >,
  kitLabels: uiKitLabelsDeCh(),
  init: { interpolation: { escapeValue: false } },
});

/** Start in the reader's language, or in `language` whatever the order says
 *  (a link preview's card): the page waits for its words. */
export function initI18n(options?: I18nextStartOptions): Promise<string> {
  return bootstrap.init(options);
}

/** Switch to a language, its words fetched first; `remember` only for the
 *  reader's own pick. */
export const changeLanguage = bootstrap.changeLanguage;

/** An exhibit's page or preview with its words, in the language on screen and
 *  the fallback, fetched in one wave. */
export const withWords = bootstrap.withWords;

/** `from` laid into `into`, a nested object into the one already there. Every object
 *  in `into` was made here, so it is written to and not copied: a copy for each of
 *  1045 parts took the review's catalogue half a minute. */
function mergeWords(into: Words, from: Words): Words {
  for (const [key, value] of Object.entries(from)) {
    const held = into[key];
    into[key] =
      typeof value === "object" && value !== null
        ? mergeWords((typeof held === "object" && held !== null ? held : {}) as Words, value as Words)
        : value;
  }
  return into;
}

/** A language's whole catalogue as shipped, for the translation review: the
 *  site's words and every exhibit's. Not the kit's `loadBundle`, which lays the
 *  parts over each other by their first key, `experiments` in every one. */
export async function loadBundle(code: string): Promise<Words> {
  const offered = LANGUAGE_CODES.find((known) => known === code);
  if (!offered) throw new Error(`loadBundle has no catalogue for "${code}"`);
  const { words } = await catalogue(offered);
  const parts = await Promise.all(EXHIBITS.map((exhibit) => exhibitWords(exhibit, offered)));
  return parts.reduce(mergeWords, mergeWords({}, words));
}

/** The offered code on screen, under whichever i18next instance renders. */
export const useLanguage = bootstrap.useLanguage;

/** The tag the page formats numbers and dates in (`en-GB`, `de-CH`). */
export const useLocale = bootstrap.useLocale;

/** The kit's catalogue for the language on screen, for `UiKitProvider`. */
export const useKitLabels = bootstrap.useKitLabels;
