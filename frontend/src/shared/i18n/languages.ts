import { createAppLanguages, type KitLanguageCode } from "@eifi1/ui-kit";
import { STORAGE } from "@/shared/lib/storage-keys";

/**
 * The languages the site ships, and what follows from them: the kit's
 * `createAppLanguages` (ui-kit 0.68, which took this module's helpers): the
 * menu's rows, the code a tag means, the tag a code formats in (`en` →
 * `en-GB`), and this device's own pick, kept under `STORAGE.language`.
 *
 * Kept apart from `./index.ts`, which initialises i18next with the catalogue
 * compiled in: what only needs to know which languages exist does not pull
 * that in.
 */

/** The seven, in the menu's order. */
const OFFERED = ["de-CH", "en", "es", "fr", "it", "hu", "zh"] as const satisfies readonly KitLanguageCode[];

export type LanguageCode = (typeof OFFERED)[number];

export const languages = createAppLanguages({ offered: OFFERED, storageKey: STORAGE.language, fallback: "de-CH" });

/** The language everything else falls back to, and the only one that is
 *  compiled in: i18next's `fallbackLng`, the catalogue in the entry chunk, and
 *  what `useLocale()` formats for before a language has resolved. */
export const FALLBACK_LOCALE: LanguageCode = languages.fallback;

export const LANGUAGE_CODES: LanguageCode[] = [...OFFERED];

/** The rows the language menu shows. */
export const LANGUAGES = languages.options;

/** The offered code the first candidate that matches one means; else the fallback. */
export function offered(...candidates: (string | null | undefined)[]): LanguageCode {
  return languages.resolve(...candidates);
}

/** The BCP 47 tag a code formats and declares itself in. */
export function tagOf(code: string | null | undefined): string {
  return languages.tagOf(code);
}
