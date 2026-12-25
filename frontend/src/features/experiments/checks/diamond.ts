import { exhibitChecks } from "../check-types";
import cases from "./diamond.json";

const BOND = { tex: "b", key: "diamond_b", unit: "pm" };
const SHEETS = { tex: "h", key: "diamond_h", unit: "pm" };
const CUBE = { tex: "a", key: "diamond_a", unit: "pm" };
const ATOM = { tex: "m", key: "diamond_m", unit: "g" };
const DENSITY = { tex: String.raw`\rho`, key: "diamond_rho", unit: "g/cm³" };
const CROSSING = { tex: "n", key: "diamond_n", unit: "1/nm²" };

export const CHECKS = exhibitChecks(cases, {
  dense: { tex: String.raw`\rho = \frac{8\,m}{a^3}`, symbols: [DENSITY, ATOM, CUBE] },
  light: {
    tex: String.raw`\rho = \frac{m}{\tfrac{3\sqrt 3}{4}\,b^2\,h}`,
    symbols: [DENSITY, ATOM, BOND, SHEETS],
  },
  sheet: {
    tex: String.raw`\rho\,h = \frac{m}{\tfrac{3\sqrt 3}{4}\,b^2}`,
    symbols: [DENSITY, SHEETS, ATOM, BOND],
  },
  bond: { tex: String.raw`b = \tfrac{\sqrt 3}{4}\,a`, symbols: [BOND, CUBE] },
  split: {
    tex: String.raw`w = \frac{4}{\sqrt 3\,a^2}\cdot\frac{E}{N_\mathrm{A}}`,
    symbols: [
      { tex: "w", key: "diamond_w", unit: "J/m²" },
      CUBE,
      { tex: "E", key: "diamond_E", unit: "J/mol" },
      { tex: String.raw`N_\mathrm{A}`, key: "diamond_NA", unit: "1/mol" },
    ],
  },
  cube: { tex: String.raw`n = \frac{2 \cdot 2}{a^2}`, symbols: [CROSSING, CUBE] },
});
