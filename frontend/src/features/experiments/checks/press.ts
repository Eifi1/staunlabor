import { exhibitChecks } from "../check-types";
import cases from "./press.json";

export const CHECKS = exhibitChecks(cases, {
  car: {
    tex: String.raw`\begin{gathered} F_1 = m\,g\,\left(\frac{d_1}{d_2}\right)^2, \\[0.4em] m = 2000\ \text{kg}, \quad \frac{d_1}{d_2} = \frac{2}{24} \end{gathered}`,
    symbols: [
      { tex: "F_1", key: "press_F1", unit: "N" },
      { tex: "m", key: "press_m", unit: "kg" },
      { tex: "g", key: "press_g", unit: "m/s²" },
      { tex: "d_1", key: "press_d1", unit: "m" },
      { tex: "d_2", key: "press_d2", unit: "m" },
    ],
  },
  hundred: {
    tex: String.raw`\frac{F_2}{F_1} = \frac{A_2}{A_1} = 100`,
    symbols: [
      { tex: "F_1", key: "press_F1", unit: "N" },
      { tex: "F_2", key: "press_F2", unit: "N" },
      { tex: "A_1", key: "press_A1", unit: "m²" },
      { tex: "A_2", key: "press_A2", unit: "m²" },
    ],
  },
  path: {
    tex: String.raw`h = \frac{s}{100} = \frac{100\ \text{mm}}{100} = 1\ \text{mm}`,
    symbols: [
      { tex: "h", key: "press_h", unit: "mm" },
      { tex: "s", key: "press_s", unit: "mm" },
    ],
  },
  oil: {
    tex: String.raw`\begin{gathered} \frac{\Delta V}{V} = \frac{p}{K} = 0.45\,\%, \\[0.4em] p = 1000\ \text{psi} = 6.895\ \text{MPa} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta V`, key: "press_dV", unit: "mL" },
      { tex: "V", key: "press_V", unit: "mL" },
      { tex: "p", key: "press_p", unit: "Pa" },
      { tex: "K", key: "press_K", unit: "Pa" },
    ],
  },
  air: {
    tex: String.raw`\begin{gathered} v = V_a - V_a\,\frac{p_0}{p_0 + p}, \\[0.4em] V_a = 3\ \text{mL} \end{gathered}`,
    symbols: [
      { tex: "v", key: "press_v", unit: "mL" },
      { tex: "V_a", key: "press_Va", unit: "mL" },
      { tex: "p_0", key: "press_p0", unit: "Pa" },
      { tex: "p", key: "press_p", unit: "Pa" },
    ],
  },
  work: {
    tex: String.raw`\begin{gathered} m\,g\,H = F_1\,n\,s \\[0.4em] = 34.05\ \text{N} \cdot 1000 \cdot 0.1\ \text{m} \end{gathered}`,
    symbols: [
      { tex: "m", key: "press_m", unit: "kg" },
      { tex: "g", key: "press_g", unit: "m/s²" },
      { tex: "H", key: "press_H", unit: "m" },
      { tex: "F_1", key: "press_F1", unit: "N" },
      { tex: "n", key: "press_n" },
      { tex: "s", key: "press_s", unit: "m" },
    ],
  },
});
