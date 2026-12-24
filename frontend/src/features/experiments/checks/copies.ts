import { exhibitChecks } from "../check-types";
import cases from "./copies.json";

export const CHECKS = exhibitChecks(cases, {
  billion: {
    tex: String.raw`N = 2^{30} = 1\,073\,741\,824`,
    symbols: [{ tex: "N", key: "copies_N" }],
  },
  wanted: {
    tex: String.raw`K = 2^5 - 2 \cdot 5 = 22`,
    symbols: [{ tex: "K", key: "copies_K" }],
  },
  eighty: {
    tex: String.raw`N_1 = N_0\,(1 + e) = 100 \cdot 1.8`,
    symbols: [
      { tex: "N_1", key: "copies_N1" },
      { tex: "N_0", key: "copies_N0" },
      { tex: "e", key: "copies_e" },
    ],
  },
  tenfold: {
    tex: String.raw`\Delta n = \frac{\ln 10}{\ln(1 + e)} \approx 3.33`,
    symbols: [
      { tex: String.raw`\Delta n`, key: "copies_dn" },
      { tex: "e", key: "copies_e" },
    ],
  },
  diluted: {
    tex: String.raw`\Delta n = \bar n_1 - \bar n_2 = 25.55 - 8.35`,
    symbols: [
      { tex: String.raw`\Delta n`, key: "copies_dn" },
      { tex: String.raw`\bar n_1`, key: "copies_thin" },
      { tex: String.raw`\bar n_2`, key: "copies_strong" },
    ],
  },
  spent: {
    tex: String.raw`N = \frac{m}{M} = \frac{2.99 \cdot 10^{-7}}{9.0345 \cdot 10^{-20}}`,
    symbols: [
      { tex: "N", key: "copies_Ne" },
      { tex: "m", key: "copies_m", unit: "g" },
      { tex: "M", key: "copies_M", unit: "g" },
    ],
  },
});
