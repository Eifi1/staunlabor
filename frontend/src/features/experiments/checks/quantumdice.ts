import { exhibitChecks } from "../check-types";
import cases from "./quantumdice.json";

const ONES_LESS_ZEROS = { tex: "S", key: "quantumdice_S" };
const LET_THROUGH = { tex: "p", key: "quantumdice_p" };

export const CHECKS = exhibitChecks(cases, {
  minstd: {
    tex: String.raw`\begin{aligned} X_{i+1} &= 16807 \cdot X_i \\ &\quad \bmod (2^{31} - 1) \\ X_0 &= 1 \\ X_{10000} &= 1043618065 \end{aligned}`,
    symbols: [{ tex: "X_i", key: "quantumdice_X" }],
  },
  frequency: {
    tex: String.raw`\begin{gathered} P_1 = \operatorname{erfc}\frac{|S|}{\sqrt{2n}} \\ = \operatorname{erfc}\frac{16}{\sqrt{200}} = 0.109599 \end{gathered}`,
    symbols: [
      { tex: "P_1", key: "quantumdice_P1" },
      ONES_LESS_ZEROS,
      { tex: "n", key: "quantumdice_n" },
      { tex: String.raw`\operatorname{erfc}`, key: "quantumdice_erfc" },
    ],
  },
  runs: {
    tex: String.raw`\begin{gathered} P_2 = \operatorname{erfc}\frac{|V - 2nh(1-h)|}{2\sqrt{2n}\,h(1-h)} \\ V = 52, \quad h = 0.42 \\ P_2 = 0.500798 \end{gathered}`,
    symbols: [
      { tex: "P_2", key: "quantumdice_P2" },
      { tex: "V", key: "quantumdice_V" },
      { tex: "h", key: "quantumdice_h" },
      { tex: "n", key: "quantumdice_n" },
      { tex: String.raw`\operatorname{erfc}`, key: "quantumdice_erfc" },
    ],
  },
  alone: {
    tex: String.raw`\begin{gathered} \bar n = \sum_{n=0}^{\infty} \left[1 - (1 - 2^{-n})^{4095}\right] \\ = 13.33 \end{gathered}`,
    symbols: [{ tex: String.raw`\bar n`, key: "quantumdice_N" }],
  },
  kept: {
    tex: String.raw`\begin{gathered} q = 1 - p^2 - (1-p)^2 \\ = 1 - 0.7^2 - 0.3^2 = 0.42 \end{gathered}`,
    symbols: [{ tex: "q", key: "quantumdice_q" }, LET_THROUGH],
  },
  half: {
    tex: String.raw`w = \tfrac{1}{2} \cdot g + \tfrac{1}{2} \cdot (1 - g) = \tfrac{1}{2}`,
    symbols: [
      { tex: "w", key: "quantumdice_w" },
      { tex: "g", key: "quantumdice_g" },
    ],
  },
});
