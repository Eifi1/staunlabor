import { exhibitChecks } from "../check-types";
import cases from "./basaltcolumns.json";

const s = (tex: string, key: string, unit?: string) => ({ tex, key: `basaltcolumns_${key}`, unit });
const pe = s(String.raw`\mathrm{Pe}`, "Pe");
const v = s("v", "v", "cm/d");
const b = s("b", "b", "m");

export const CHECKS = exhibitChecks(cases, {
  tees: {
    tex: String.raw`\bar e = 2\cdot 2 = 4`,
    symbols: [s(String.raw`\bar e`, "e")],
  },
  neighbours: {
    tex: String.raw`\bar n = \frac{2E}{F} = 6`,
    symbols: [s(String.raw`\bar n`, "n"), s("E", "E"), s("F", "F")],
  },
  causeway: {
    tex: String.raw`y = \frac{N_{105\ldots135}}{N}`,
    symbols: [s("y", "y", "%"), s(String.raw`N_{105\ldots135}`, "Ny"), s("N", "N")],
  },
  speed: {
    tex: String.raw`v = \frac{\mathrm{Pe}\,\kappa}{b/2}`,
    symbols: [v, pe, s(String.raw`\kappa`, "kappa", "m²/s"), b],
  },
  height: {
    tex: String.raw`\begin{gathered} h = 130\cdot 0.14\,w \\ \tfrac{3\sqrt3}{2}\,w^2 = \tfrac{\pi}{4}\,b^2 \end{gathered}`,
    symbols: [s("h", "h", "m"), s("w", "w", "m"), b],
  },
  starch: {
    tex: String.raw`\begin{gathered} v = \frac{\mathrm{Pe}\,D}{b/2} \\ b = 2\sqrt{A/\pi} \end{gathered}`,
    symbols: [v, pe, s("D", "D", "m²/s"), b, s("A", "A", "m²")],
  },
});
