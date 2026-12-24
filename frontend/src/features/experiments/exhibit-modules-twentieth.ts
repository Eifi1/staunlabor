/**
 * The twentieth series' modules, merged into `EXHIBIT_MODULES`
 * (`exhibit-modules.ts`); that file and `exhibit-modules-latest.ts` are at the
 * size limit: a new exhibit adds its icon and its row here, not there.
 */

import {
  // The icons, in the alphabet's order.
} from "lucide-react";
import { exhibitModule, type ExhibitRow } from "./exhibit-module";

const TWENTIETH_MODULES = {
  // The twentieth series.
} satisfies Record<string, ExhibitRow>;
// Exported apart: ts-prune reads `export const … satisfies` as exports of its words.
export { TWENTIETH_MODULES };
