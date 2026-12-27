import { exhibitChecks } from "../check-types";
import cases from "./routefinder.json";

export const CHECKS = exhibitChecks(cases, {
  ink: {
    tex: String.raw`\begin{gathered} N_0 = 1 + 4 + 8 \\ {} + 12 + 16 + 1 \end{gathered}`,
    symbols: [{ tex: "N_0", key: "routefinder_N0" }],
  },
  line: {
    tex: "N_1 = D + 1",
    symbols: [
      { tex: "N_1", key: "routefinder_N1" },
      { tex: "D", key: "routefinder_D" },
    ],
  },
  closed: {
    tex: String.raw`T = \frac{(D + 2)\,\ell}{v_0}`,
    symbols: [
      { tex: "T", key: "routefinder_T" },
      { tex: "D", key: "routefinder_D" },
      { tex: String.raw`\ell`, key: "routefinder_l" },
      { tex: "v_0", key: "routefinder_v0" },
    ],
  },
  rounds: {
    tex: String.raw`t_j = \min_i\left(t_i + \frac{\ell}{v_{ij}}\right)`,
    symbols: [
      { tex: "t_j", key: "routefinder_tj" },
      { tex: "t_i", key: "routefinder_ti" },
      { tex: String.raw`\ell`, key: "routefinder_l" },
      { tex: "v_{ij}", key: "routefinder_vij" },
    ],
  },
  reduced: {
    tex: "d' = d + s_j - s_i",
    symbols: [
      { tex: "d'", key: "routefinder_dr" },
      { tex: "d", key: "routefinder_d" },
      { tex: "s_i, s_j", key: "routefinder_s" },
    ],
  },
  europe: {
    tex: String.raw`p = \frac{N_0}{N}`,
    symbols: [
      { tex: "p", key: "routefinder_p" },
      { tex: "N_0", key: "routefinder_N0" },
      { tex: "N", key: "routefinder_N" },
    ],
  },
});
