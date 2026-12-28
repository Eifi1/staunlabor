import { exhibitChecks } from "../check-types";
import cases from "./didgeridoo.json";

const FIRST = { tex: "f_1", key: "didgeridoo_f1", unit: "Hz" };
const SOUND = { tex: "c", key: "didgeridoo_c", unit: "m/s" };
const FLOW = { tex: "q", key: "didgeridoo_q", unit: "l/s" };
const SNIFF = { tex: "t", key: "didgeridoo_t", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  cylinder: {
    tex: "f_1 : f_2 : f_3 = 1 : 3 : 5",
    symbols: [{ tex: "f_1, f_2, f_3", key: "didgeridoo_fn", unit: "Hz" }],
  },
  flared: {
    tex: String.raw`\begin{gathered} f = 1.03\, f_1, \quad L' = L + 0.3\, d_2 \\ f_1 \approx \frac{c}{8 L'} \\ {} \cdot \left(1 + \sqrt{1 + \frac{16\,(d_2 - d_1)}{\pi^2 d_1}}\right) \end{gathered}`,
    symbols: [
      { tex: "f", key: "didgeridoo_f", unit: "Hz" },
      FIRST,
      SOUND,
      { tex: "L", key: "didgeridoo_L", unit: "m" },
      { tex: "L'", key: "didgeridoo_Le", unit: "m" },
      { tex: "d_1", key: "didgeridoo_d1", unit: "m" },
      { tex: "d_2", key: "didgeridoo_d2", unit: "m" },
    ],
  },
  formant: {
    tex: String.raw`f_{\mathrm{max}} \approx F_1 = 1500\ \mathrm{Hz}`,
    symbols: [
      { tex: String.raw`f_{\mathrm{max}}`, key: "didgeridoo_fmax", unit: "Hz" },
      { tex: "F_1", key: "didgeridoo_F1", unit: "Hz" },
    ],
  },
  by_hand: {
    tex: String.raw`\begin{gathered} 10 \lg \frac{\Pi_{20}}{\Pi_1}, \quad \Pi_n = R_n\, |H_n U_n|^2 \\ H_n = \frac{Z_{21}}{Z_{22} + Z_R} \\ Z_{22} = -j Z_0 \cot kL \\ Z_{21} = -\frac{j Z_0}{\sin kL} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Pi_n`, key: "didgeridoo_Pi", unit: "W" },
      { tex: "R_n", key: "didgeridoo_R", unit: "Pa·s/m³" },
      { tex: "Z_R", key: "didgeridoo_ZR", unit: "Pa·s/m³" },
      { tex: "U_n", key: "didgeridoo_U", unit: "m³/s" },
      { tex: "H_n", key: "didgeridoo_H" },
      { tex: "Z_{21}, Z_{22}", key: "didgeridoo_Zij", unit: "Pa·s/m³" },
      { tex: "Z_0", key: "didgeridoo_Z0", unit: "Pa·s/m³" },
      { tex: "k", key: "didgeridoo_k", unit: "1/m" },
      { tex: "L", key: "didgeridoo_L", unit: "m" },
      { tex: "j", key: "didgeridoo_j" },
      { tex: String.raw`\lg`, key: "didgeridoo_lg" },
    ],
  },
  cheeks: {
    tex: String.raw`V = q\,t = 0.3 \cdot 0.2`,
    symbols: [{ tex: "V", key: "didgeridoo_V", unit: "l" }, FLOW, SNIFF],
  },
  longest: {
    tex: String.raw`T = \frac{Q\,t}{q} - t`,
    symbols: [
      { tex: "T", key: "didgeridoo_T", unit: "s" },
      { tex: "Q", key: "didgeridoo_Q", unit: "l/s" },
      FLOW,
      SNIFF,
    ],
  },
});
