import { exhibitChecks } from "../check-types";
import cases from "./hearingage.json";

const NEEDED = { tex: String.raw`L_{\min}`, key: "hearingage_Lmin", unit: "dB" };
const QUIET = { tex: "T", key: "hearingage_T", unit: "dB" };
const LAST = { tex: "Y^*", key: "hearingage_Ystar", unit: "a" };

export const CHECKS = exhibitChecks(cases, {
  fourteen: {
    tex: String.raw`\begin{aligned} L_{\min} &= T + 0.32\,(40 - 18)^{1.5} \\ T &= 18.4\ \text{dB} \end{aligned}`,
    symbols: [NEEDED, QUIET],
  },
  eight: {
    tex: String.raw`\begin{aligned} L_{\min} &= T + 0.00506 \\ &\quad \cdot (40 - 18)^{2.328} \\ T &= 12.6\ \text{dB} \end{aligned}`,
    symbols: [NEEDED, QUIET],
  },
  sixteen: {
    tex: String.raw`Y^* = 18 + \left(\frac{60 - 40.2}{0.36}\right)^{2/3}`,
    symbols: [LAST],
  },
  women: {
    tex: String.raw`Y^* = 18 + \left(\frac{40 - 12.6}{0.00253}\right)^{1/2.439}`,
    symbols: [LAST],
  },
  edge: {
    tex: String.raw`\begin{gathered} f^* = 14\,000 \left(\frac{16}{14}\right)^{u} \\[4pt] u = \frac{60 - L_{14}}{L_{16} - L_{14}} \end{gathered}`,
    symbols: [
      { tex: "f^*", key: "hearingage_fstar", unit: "Hz" },
      { tex: "u", key: "hearingage_u" },
      { tex: "L_{14},\\ L_{16}", key: "hearingage_L1416", unit: "dB" },
    ],
  },
  japan: {
    tex: String.raw`\begin{gathered} H = 41.9 - (-1.4) = 43.3\ \text{dB} \\ L = T + H = 61.7\ \text{dB} \end{gathered}`,
    symbols: [{ tex: "H", key: "hearingage_H", unit: "dB" }, { tex: "L", key: "hearingage_L", unit: "dB" }, QUIET],
  },
});
