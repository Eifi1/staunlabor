import { exhibitChecks } from "../check-types";
import cases from "./plasticsort.json";

const PLASTIC = { tex: String.raw`\rho_\mathrm{K}`, key: "plasticsort_rho_K", unit: "g/cm³" };
const BATH = { tex: String.raw`\rho_\mathrm{B}`, key: "plasticsort_rho_B", unit: "g/cm³" };
const TALC = { tex: String.raw`\rho_\mathrm{T}`, key: "plasticsort_rho_T", unit: "g/cm³" };
const PLAIN = { tex: String.raw`\rho_\mathrm{PP}`, key: "plasticsort_rho_PP", unit: "g/cm³" };
const LINE = {
  tex: String.raw`\rho_\mathrm{B} = \rho_0 + (\rho_1 - \rho_0)\,\frac{x - x_0}{x_1 - x_0}`,
  symbols: [
    BATH,
    { tex: "x", key: "plasticsort_x", unit: "%" },
    { tex: String.raw`x_0,\ x_1`, key: "plasticsort_x01", unit: "%" },
    { tex: String.raw`\rho_0,\ \rho_1`, key: "plasticsort_rho01", unit: "g/cm³" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  water: { tex: String.raw`\rho_\mathrm{K} < \rho_\mathrm{B}`, symbols: [PLASTIC, BATH] },
  brine: { tex: String.raw`\rho_\mathrm{K} < \rho_\mathrm{B}`, symbols: [PLASTIC, BATH] },
  alcohol: LINE,
  salt: LINE,
  talc: {
    tex: String.raw`\frac{1}{\rho} = \frac{w}{\rho_\mathrm{T}} + \frac{1 - w}{\rho_\mathrm{PP}}`,
    symbols: [
      { tex: String.raw`\rho`, key: "plasticsort_rho", unit: "g/cm³" },
      { tex: "w", key: "plasticsort_w" },
      TALC,
      PLAIN,
    ],
  },
  limit: {
    tex: String.raw`w = \frac{\rho_\mathrm{T}\,(\rho_\mathrm{B} - \rho_\mathrm{PP})}{\rho_\mathrm{B}\,(\rho_\mathrm{T} - \rho_\mathrm{PP})}`,
    symbols: [{ tex: "w", key: "plasticsort_w" }, TALC, BATH, PLAIN],
  },
});
