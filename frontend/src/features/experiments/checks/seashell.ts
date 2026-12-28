import { exhibitChecks } from "../check-types";
import cases from "./seashell.json";

const SOUND = { tex: "c", key: "seashell_c", unit: "m/s" };
const LENGTH = { tex: "L", key: "seashell_L", unit: "m" };
const OPENING = { tex: "A", key: "seashell_A", unit: "m²" };

export const CHECKS = exhibitChecks(cases, {
  helmholtz: {
    tex: String.raw`f_1 = \frac{c}{2\pi} \sqrt{\frac{A}{V\,(t + 0.6\,D)}}`,
    symbols: [
      { tex: "f_1", key: "seashell_f1", unit: "Hz" },
      SOUND,
      OPENING,
      { tex: "V", key: "seashell_V", unit: "m³" },
      { tex: "t", key: "seashell_t", unit: "m" },
      { tex: "D", key: "seashell_D", unit: "m" },
    ],
  },
  octave: {
    tex: String.raw`f_2 : f_1 = 2`,
    symbols: [{ tex: "f_1, f_2", key: "seashell_f12", unit: "Hz" }],
  },
  quarter: {
    tex: String.raw`f_1 = \frac{c}{4\,(L + 0.3\,d)}`,
    symbols: [
      { tex: "f_1", key: "seashell_f1", unit: "Hz" },
      SOUND,
      LENGTH,
      { tex: "d", key: "seashell_d", unit: "m" },
    ],
  },
  threshold: {
    tex: String.raw`\begin{aligned} T ={}& 3.64\, f^{-0.8} \\ &- 6.5\, e^{-0.6\,(f - 3.3)^2} \\ &+ 0.001\, f^4 \end{aligned}`,
    symbols: [
      { tex: "T", key: "seashell_T", unit: "dB" },
      { tex: "f", key: "seashell_fk", unit: "kHz" },
    ],
  },
  by_hand: {
    tex: String.raw`\begin{gathered} -20 \lg \left|1 + (Y + Y_H)\, Z\right| \\ Y = \frac{j S}{\varrho c} \tan kL \\ Y_H = \frac{S}{\varrho c} \cdot \frac{a}{4} \end{gathered}`,
    symbols: [
      { tex: "Y", key: "seashell_Y", unit: "m³/(Pa·s)" },
      { tex: "Y_H", key: "seashell_YH", unit: "m³/(Pa·s)" },
      { tex: "Z", key: "seashell_Z", unit: "Pa·s/m³" },
      { tex: "S", key: "seashell_S", unit: "m²" },
      { tex: String.raw`\varrho`, key: "seashell_rho", unit: "kg/m³" },
      SOUND,
      { tex: "k", key: "seashell_k", unit: "1/m" },
      LENGTH,
      { tex: "a", key: "seashell_a" },
      { tex: "j", key: "seashell_j" },
      { tex: String.raw`\lg`, key: "seashell_lg" },
    ],
  },
  silent: {
    tex: String.raw`\begin{gathered} P_O < T \ \Rightarrow\ N = 0 \\ P_O = P_R + 20 \lg \left|\frac{p_O}{p_R}\right| \end{gathered}`,
    symbols: [
      { tex: "N", key: "seashell_N" },
      { tex: "P_O", key: "seashell_PO", unit: "dB" },
      { tex: "T", key: "seashell_T", unit: "dB" },
      { tex: "P_R", key: "seashell_PR", unit: "dB" },
      { tex: "p_O, p_R", key: "seashell_p", unit: "Pa" },
      { tex: String.raw`\lg`, key: "seashell_lg" },
    ],
  },
});
