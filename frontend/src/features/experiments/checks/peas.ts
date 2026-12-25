import { exhibitChecks } from "../check-types";
import cases from "./peas.json";

export const CHECKS = exhibitChecks(cases, {
  children: {
    tex: String.raw`P = 100\,\% \cdot (1 - m\,f) = 100\,\% \cdot (1 - 0 \cdot 1)`,
    symbols: [
      { tex: "P", key: "peas_Pround" },
      { tex: "m", key: "peas_m" },
      { tex: "f", key: "peas_f" },
    ],
  },
  quarter: {
    tex: String.raw`P(rr) = m\,f = \tfrac12 \cdot \tfrac12`,
    symbols: [
      { tex: "P(rr)", key: "peas_Prr" },
      { tex: "m", key: "peas_m" },
      { tex: "f", key: "peas_f" },
    ],
  },
  harvest: {
    tex: String.raw`W = n\,p = 7324 \cdot \tfrac14 = 1831`,
    symbols: [
      { tex: "W", key: "peas_W" },
      { tex: "n", key: "peas_n" },
      { tex: "p", key: "peas_p" },
    ],
  },
  hiding: {
    tex: String.raw`h = \frac{1/2}{1/4 + 1/2} = \frac23`,
    symbols: [{ tex: "h", key: "peas_h" }],
  },
  back: {
    tex: String.raw`W = n\,p = 208 \cdot \tfrac12 = 104`,
    symbols: [
      { tex: "W", key: "peas_W" },
      { tex: "n", key: "peas_n" },
      { tex: "p", key: "peas_p" },
    ],
  },
  ten: {
    tex: String.raw`P_0 = (1 - p)^{10} = 0.75^{10}`,
    symbols: [
      { tex: "P_0", key: "peas_P0" },
      { tex: "p", key: "peas_p" },
    ],
  },
});
