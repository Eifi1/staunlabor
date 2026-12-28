import { exhibitChecks } from "../check-types";
import cases from "./magnitude.json";

const M1 = { tex: "M_1", key: "magnitude_M1" };
const M2 = { tex: "M_2", key: "magnitude_M2" };
const M = { tex: "M", key: "magnitude_M" };

export const CHECKS = exhibitChecks(cases, {
  seismogram: {
    tex: String.raw`\frac{a_1}{a_2} = 10^{\,M_1 - M_2}`,
    symbols: [{ tex: "a_1", key: "magnitude_a1", unit: "m" }, { tex: "a_2", key: "magnitude_a2", unit: "m" }, M1, M2],
  },
  stronger: {
    tex: String.raw`\frac{E_1}{E_2} = 10^{\,1.5\,(M_1 - M_2)}`,
    symbols: [{ tex: "E_1", key: "magnitude_E1", unit: "J" }, { tex: "E_2", key: "magnitude_E2", unit: "J" }, M1, M2],
  },
  energy: {
    tex: String.raw`\log_{10} E = 4.8 + 1.5\,M`,
    symbols: [{ tex: "E", key: "magnitude_E", unit: "J" }, M],
  },
  area: {
    tex: String.raw`\log_{10} S = 1.02\,M - 4.01`,
    symbols: [{ tex: "S", key: "magnitude_S", unit: "km²" }, M],
  },
  tohoku: {
    tex: String.raw`D = \frac{M_0}{\mu A}`,
    symbols: [
      { tex: "D", key: "magnitude_D", unit: "m" },
      { tex: "M_0", key: "magnitude_M0", unit: "N·m" },
      { tex: String.raw`\mu`, key: "magnitude_mu", unit: "Pa" },
      { tex: "A", key: "magnitude_A", unit: "m²" },
    ],
  },
  often: {
    tex: String.raw`N = \frac{n_6 + n_7 + n_8}{T}`,
    symbols: [
      { tex: "N", key: "magnitude_N", unit: "1/a" },
      { tex: "n_6", key: "magnitude_n6" },
      { tex: "n_7", key: "magnitude_n7" },
      { tex: "n_8", key: "magnitude_n8" },
      { tex: "T", key: "magnitude_T", unit: "a" },
    ],
  },
});
