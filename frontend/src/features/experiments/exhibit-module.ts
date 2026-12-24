/**
 * The shape of one row of the exhibits' modules (`exhibit-modules.ts`,
 * `exhibit-modules-latest.ts`) and what builds it: a file of its own, so that
 * the two lists do not import each other.
 */

import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { LucideIcon } from "lucide-react";
import { withWords } from "@/shared/i18n/index";
import type { Exhibit } from "./exhibits";
import type { PreviewProps } from "./preview-mode";

export interface ExhibitModule {
  Page: LazyExoticComponent<ComponentType>;
  Preview: LazyExoticComponent<ComponentType<PreviewProps>>;
  icon: LucideIcon;
}

/** A row of the list: its exhibit is the key it stands under. */
export interface ExhibitRow {
  page: () => Promise<ComponentType>;
  preview: () => Promise<ComponentType<PreviewProps>>;
  icon: LucideIcon;
}

/** A page module's `<Name>Page` and `<Name>Preview`, each loaded as it is
 *  needed, and the icon. The names are checked against the module's exports. */
export function exhibitModule<Name extends string>(
  load: () => Promise<Record<`${Name}Page`, ComponentType> & Record<`${Name}Preview`, ComponentType<PreviewProps>>>,
  name: Name,
  icon: LucideIcon,
): ExhibitRow {
  const page = `${name}Page` as const;
  const preview = `${name}Preview` as const;
  return {
    page: () => load().then((m: Record<`${Name}Page`, ComponentType>) => m[page]),
    preview: () => load().then((m: Record<`${Name}Preview`, ComponentType<PreviewProps>>) => m[preview]),
    icon,
  };
}

/** The exhibits that show another's words too: the bottles play the pipes'
 *  notes, the fovea's screen is measured with the blind spot's card.
 *  `exhibit-module.test.ts` finds one that is not named here. */
export const BORROWED: Partial<Record<Exhibit, Exhibit>> = { bottles: "pipes", fovea: "blindspot" };

/** `part` of a page's module with the words it shows, fetched in one wave. */
async function worded<T>(exhibit: Exhibit, part: Promise<T>): Promise<{ default: T }> {
  const lender = BORROWED[exhibit];
  const shown = withWords(exhibit, part);
  return { default: await (lender ? withWords(lender, shown) : shown) };
}

/** The list's rows as components, neither ever drawn without its words. */
export function exhibitModules(rows: Record<Exhibit, ExhibitRow>): Record<Exhibit, ExhibitModule> {
  const built = (Object.entries(rows) as [Exhibit, ExhibitRow][]).map(([exhibit, row]) => [
    exhibit,
    {
      Page: lazy(() => worded(exhibit, row.page())),
      Preview: lazy(() => worded(exhibit, row.preview())),
      icon: row.icon,
    },
  ]);
  return Object.fromEntries(built) as Record<Exhibit, ExhibitModule>;
}
