import i18n from "i18next";
import { createI18nextBootstrap, type I18nextStartOptions } from "@eifi1/ui-kit/i18next";
import { uiKitLabelsDeCh } from "@eifi1/ui-kit/i18n/de-CH";
import deCH from "./locales/de-CH.json";
import { FALLBACK_LOCALE, languages, tagOf } from "./languages";

/**
 * The site's words: one catalogue per language, Swiss German compiled in (the
 * fallback every key falls back to), every other language fetched when it is
 * first shown, with the kit's catalogue for it, so a reader of one language
 * never downloads the six others and a screen never mixes the kit's words in
 * one language with the site's in another.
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

/** Every other catalogue, as its own chunk. */
const FETCHED = import.meta.glob<{ default: Record<string, unknown> }>(["./locales/*.json", "!./locales/de-CH.json"]);

const bootstrap = createI18nextBootstrap({
  i18n,
  languages,
  bundled: deCH,
  load: (code) => FETCHED[`./locales/${code}.json`]?.().then((module) => module.default),
  kitLabels: uiKitLabelsDeCh(tagOf(FALLBACK_LOCALE)),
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

/** A language's whole catalogue as shipped, for the translation review. */
export const loadBundle = bootstrap.loadBundle;

/** The offered code on screen, under whichever i18next instance renders. */
export const useLanguage = bootstrap.useLanguage;

/** The tag the page formats numbers and dates in (`en-GB`, `de-CH`). */
export const useLocale = bootstrap.useLocale;

/** The kit's catalogue for the language on screen, for `UiKitProvider`. */
export const useKitLabels = bootstrap.useKitLabels;
