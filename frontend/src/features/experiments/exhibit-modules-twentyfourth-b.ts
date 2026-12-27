/**
 * The twenty-fourth series' second hundred: its modules, merged into `EXHIBIT_MODULES`
 * (`exhibit-modules.ts`); that file and `exhibit-modules-latest.ts` are at the
 * size limit: a new exhibit adds its icon and its row here, not there.
 */

import {
  // The icons, in the alphabet's order.
} from "lucide-react";
import { exhibitModule, type ExhibitRow } from "./exhibit-module";

const TWENTYFOURTH_B_MODULES = {
  // One line per exhibit, the last one last.
} satisfies Record<string, ExhibitRow>;
// Exported apart: ts-prune reads `export const … satisfies` as exports of its words.
export { TWENTYFOURTH_B_MODULES };
