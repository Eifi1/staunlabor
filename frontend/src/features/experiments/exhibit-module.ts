/**
 * The shape of one row of the exhibits' modules (`exhibit-modules.ts`,
 * `exhibit-modules-latest.ts`) and what builds it: a file of its own, so that
 * the two lists do not import each other.
 */

import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { LucideIcon } from "lucide-react";
import type { PreviewProps } from "./preview-mode";

export interface ExhibitModule {
  Page: LazyExoticComponent<ComponentType>;
  Preview: LazyExoticComponent<ComponentType<PreviewProps>>;
  icon: LucideIcon;
}

/** A page module's `<Name>Page` and `<Name>Preview`, each loaded as it is
 *  needed, and the icon. The names are checked against the module's exports. */
export function exhibitModule<Name extends string>(
  load: () => Promise<Record<`${Name}Page`, ComponentType> & Record<`${Name}Preview`, ComponentType<PreviewProps>>>,
  name: Name,
  icon: LucideIcon,
): ExhibitModule {
  const page = `${name}Page` as const;
  const preview = `${name}Preview` as const;
  return {
    Page: lazy(() => load().then((m: Record<`${Name}Page`, ComponentType>) => ({ default: m[page] }))),
    Preview: lazy(() =>
      load().then((m: Record<`${Name}Preview`, ComponentType<PreviewProps>>) => ({ default: m[preview] })),
    ),
    icon,
  };
}
