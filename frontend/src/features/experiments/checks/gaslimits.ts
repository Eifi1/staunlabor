import { exhibitChecks } from "../check-types";
import cases from "./gaslimits.json";

const EXACT = { tex: "C", key: "gaslimits_C", unit: "%" };
const LOWER = { tex: "L", key: "gaslimits_L", unit: "%" };
const UPPER = { tex: "U", key: "gaslimits_U", unit: "%" };

export const CHECKS = exhibitChecks(cases, {
  exact: {
    tex: String.raw`C = \frac{100\,\%}{1 + 4.773\,\nu}`,
    symbols: [EXACT, { tex: String.raw`\nu`, key: "gaslimits_nu" }],
  },
  hydrogen: {
    tex: String.raw`C = \frac{100\,\%}{1 + 2.39}`,
    symbols: [EXACT],
  },
  lower: {
    tex: String.raw`L \approx 0.55\,C`,
    symbols: [LOWER, EXACT],
  },
  upper: {
    tex: String.raw`U \approx 4.8\,\sqrt{C}`,
    symbols: [UPPER, EXACT],
  },
  smell: {
    tex: String.raw`G = \frac{1}{5}\cdot\frac{L}{100\,\%}\,V`,
    symbols: [{ tex: "G", key: "gaslimits_G", unit: "L" }, LOWER, { tex: "V", key: "gaslimits_V", unit: "L" }],
  },
  crossing: {
    tex: String.raw`n = \ln\frac{U}{L}`,
    symbols: [{ tex: "n", key: "gaslimits_n" }, UPPER, LOWER],
  },
});
