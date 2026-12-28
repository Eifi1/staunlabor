import { exhibitChecks } from "../check-types";
import cases from "./camouflage.json";

export const CHECKS = exhibitChecks(cases, {
  small: {
    tex: String.raw`d_0 = \frac{d_1}{\sqrt{6}}, \qquad d_1 = 300\ \text{µm}`,
    symbols: [
      { tex: "d_0", key: "camouflage_d0", unit: "µm" },
      { tex: "d_1", key: "camouflage_d1", unit: "µm" },
    ],
  },
  crowded: {
    tex: String.raw`\begin{gathered} c = 1 - e^{-n\,\pi d_1^2/4} \\ n = 42\ \text{mm}^{-2}, \quad d_1 = 0.3\ \text{mm} \end{gathered}`,
    symbols: [
      { tex: "c", key: "camouflage_c" },
      { tex: "n", key: "camouflage_n", unit: "1/mm²" },
      { tex: "d_1", key: "camouflage_d1", unit: "mm" },
    ],
  },
  eight: {
    tex: String.raw`\begin{gathered} R = R_0 \sum_{j=1}^{8} w_1\,w_2\,w_3 \\ w_i = \begin{cases} c_i\,T_i \\ 1 - c_i \end{cases} \end{gathered}`,
    symbols: [
      { tex: "R", key: "camouflage_R" },
      { tex: "R_0", key: "camouflage_R0" },
      { tex: "j", key: "camouflage_j" },
      { tex: "w_i", key: "camouflage_w" },
      { tex: "c_i", key: "camouflage_ci" },
      { tex: "T_i", key: "camouflage_T" },
    ],
  },
  opening: {
    tex: String.raw`\tau = 4.41 \cdot 0.050\ \text{s}`,
    symbols: [{ tex: String.raw`\tau`, key: "camouflage_tau", unit: "s" }],
  },
  grey: {
    tex: String.raw`\begin{gathered} L^* = 116\,\sqrt[3]{Y} - 16 \\ Y = 0.184 \end{gathered}`,
    symbols: [
      { tex: "L^*", key: "camouflage_L" },
      { tex: "Y", key: "camouflage_Y" },
    ],
  },
  black_white: {
    tex: String.raw`\begin{aligned} \Delta E = \bigl(&\Delta L^{*2} + \Delta a^{*2} \\ &+ \Delta b^{*2}\bigr)^{1/2} \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta E`, key: "camouflage_dE" },
      { tex: String.raw`\Delta L^*`, key: "camouflage_dL" },
      { tex: String.raw`\Delta a^*,\,\Delta b^*`, key: "camouflage_dab" },
    ],
  },
});
