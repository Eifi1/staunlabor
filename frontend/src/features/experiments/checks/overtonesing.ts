import { exhibitChecks } from "../check-types";
import cases from "./overtonesing.json";

const PARTIAL = { tex: "n", key: "overtonesing_n" };
const DRONE = { tex: "f_0", key: "overtonesing_f0", unit: "Hz" };
const LEVEL = { tex: "L_n", key: "overtonesing_Ln", unit: "dB" };
const FILTER = { tex: "|T|", key: "overtonesing_T" };
const HALF_WIDTH = { tex: "b_k", key: "overtonesing_bk", unit: "Hz" };
const RESONANCE = { tex: "F_k", key: "overtonesing_Fk", unit: "Hz" };

export const CHECKS = exhibitChecks(cases, {
  example: {
    tex: String.raw`f_{12} = 12 \cdot 150\ \mathrm{Hz}`,
    symbols: [{ tex: "f_{12}", key: "overtonesing_fn", unit: "Hz" }],
  },
  octaves: {
    tex: String.raw`12 \log_2 8 = 36`,
    symbols: [{ tex: String.raw`\log_2`, key: "overtonesing_log2" }],
  },
  sixth: {
    tex: String.raw`c = 1200 \log_2 \tfrac{13}{8} - 800`,
    symbols: [
      { tex: "c", key: "overtonesing_c", unit: "ct" },
      { tex: String.raw`\log_2`, key: "overtonesing_log2" },
    ],
  },
  singers: {
    tex: String.raw`15\ \mathrm{dB} \le L_{10} - L_9 \le 35\ \mathrm{dB}`,
    symbols: [LEVEL],
  },
  peak: {
    tex: String.raw`20 \lg \frac{|T(1800\ \mathrm{Hz})|}{|T(529\ \mathrm{Hz})|} \ge 15`,
    symbols: [FILTER, { tex: String.raw`\lg`, key: "overtonesing_lg" }],
  },
  hand: {
    tex: String.raw`\begin{gathered} |T(f)| = \\ \prod_{k=1}^{5} \left| \frac{p_k\, \bar p_k}{(jf + p_k)(jf + \bar p_k)} \right| \\ p_k = b_k + j F_k, \quad f = n f_0 \end{gathered}`,
    symbols: [FILTER, HALF_WIDTH, RESONANCE, PARTIAL, DRONE, { tex: "j", key: "overtonesing_j" }],
  },
});
