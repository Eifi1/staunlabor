import { exhibitChecks } from "../check-types";
import cases from "./singersformant.json";

const LINE = { tex: "O(f_n)", key: "singersformant_On", unit: "dB" };
const PARTIAL = { tex: "L_n", key: "singersformant_Ln", unit: "dB" };
const VOICE = { tex: "L_V", key: "singersformant_LV", unit: "dB" };
const NEEDED = {
  tex: String.raw`\begin{aligned} L_{\min} &= L_V \\ &\quad - \max_n \left[L_n - O(f_n)\right] \end{aligned}`,
  symbols: [{ tex: String.raw`L_{\min}`, key: "singersformant_Lmin", unit: "dB" }, VOICE, PARTIAL, LINE],
};

export const CHECKS = exhibitChecks(cases, {
  orchestra: {
    tex: String.raw`\begin{aligned} O &= L_O - 9 \log_2 \frac{3000}{450} \\ &= 90 - 24.6 = 65.4\ \text{dB} \end{aligned}`,
    symbols: [
      { tex: "O", key: "singersformant_O", unit: "dB" },
      { tex: "L_O", key: "singersformant_LO", unit: "dB" },
    ],
  },
  speech: {
    tex: String.raw`L_3 - L_1 = L(F_3) - L(F_1)`,
    symbols: [
      { tex: String.raw`L_1,\ L_3`, key: "singersformant_L13", unit: "dB" },
      { tex: String.raw`F_1,\ F_3`, key: "singersformant_F13", unit: "Hz" },
    ],
  },
  nearer: {
    tex: String.raw`\Delta L = 2 \cdot 20 \log_{10} 2`,
    symbols: [{ tex: String.raw`\Delta L`, key: "singersformant_DeltaL", unit: "dB" }],
  },
  spoken: NEEDED,
  sung: NEEDED,
  share: {
    tex: String.raw`p = 100 \sum_{f_n \ge 2\ \text{kHz}} 10^{(L_n - L_V)/10}`,
    symbols: [
      { tex: "p", key: "singersformant_p", unit: "%" },
      { tex: "f_n", key: "singersformant_fn", unit: "Hz" },
      PARTIAL,
      VOICE,
    ],
  },
});
