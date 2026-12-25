import { exhibitChecks } from "../check-types";
import cases from "./antibody.json";

export const CHECKS = exhibitChecks(cases, {
  pieces: {
    tex: String.raw`\begin{aligned} K &= 51 \cdot 25 \cdot 6\,(40 \cdot 5 + 31 \cdot 4)\\ &= 7650 \cdot 324 \end{aligned}`,
    symbols: [{ tex: "K", key: "antibody_K" }],
  },
  none: {
    tex: String.raw`P_0 = (1 - p)^{n} \approx e^{-p\,n}`,
    symbols: [
      { tex: "P_0", key: "antibody_P0" },
      { tex: "p", key: "antibody_p" },
      { tex: "n", key: "antibody_n" },
    ],
  },
  enough: {
    tex: String.raw`R = -\frac{\ln p_e}{p}, \quad p_e^{\,10} = 10^{-2}`,
    symbols: [
      { tex: "R", key: "antibody_R" },
      { tex: "p_e", key: "antibody_pe" },
      { tex: "p", key: "antibody_p" },
    ],
  },
  draws: {
    tex: String.raw`\bar{F} = p\,n`,
    symbols: [
      { tex: String.raw`\bar{F}`, key: "antibody_F" },
      { tex: "p", key: "antibody_p" },
      { tex: "n", key: "antibody_n" },
    ],
  },
  doubling: {
    tex: String.raw`N = 2^{\,t/T}`,
    symbols: [
      { tex: "N", key: "antibody_N" },
      { tex: "t", key: "antibody_t", unit: "h" },
      { tex: "T", key: "antibody_T", unit: "h" },
    ],
  },
  saved: {
    tex: String.raw`\Delta t = T \log_2 k`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "antibody_dt", unit: "h" },
      { tex: "T", key: "antibody_T", unit: "h" },
      { tex: "k", key: "antibody_k" },
    ],
  },
});
