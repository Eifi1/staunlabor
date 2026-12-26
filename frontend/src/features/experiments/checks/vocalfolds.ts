import { exhibitChecks } from "../check-types";
import cases from "./vocalfolds.json";

const PRESSURE = { tex: "p", key: "vocalfolds_p", unit: "Pa" };
const LOWER = { tex: "w_1", key: "vocalfolds_w1", unit: "m" };
const NARROWEST = { tex: String.raw`w_\text{min}`, key: "vocalfolds_wmin", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  onset: {
    tex: String.raw`p_\text{min} = c\,Q\,w_0`,
    symbols: [
      { tex: String.raw`p_\text{min}`, key: "vocalfolds_pmin", unit: "cm" },
      { tex: "c", key: "vocalfolds_c", unit: "cm/mm" },
      { tex: "Q", key: "vocalfolds_Q" },
      { tex: "w_0", key: "vocalfolds_w0", unit: "mm" },
    ],
  },
  man: {
    tex: String.raw`f = \frac{1}{T}`,
    symbols: [
      { tex: "f", key: "vocalfolds_f", unit: "Hz" },
      { tex: "T", key: "vocalfolds_T", unit: "s" },
    ],
  },
  push: {
    tex: String.raw`p_1 = p \left( 1 - \frac{w_\text{min}^2}{w_1^2} \right)`,
    symbols: [{ tex: "p_1", key: "vocalfolds_p1", unit: "Pa" }, PRESSURE, NARROWEST, LOWER],
  },
  flow: {
    tex: String.raw`U = w_\text{min} L \sqrt{\frac{2p}{\rho}}`,
    symbols: [
      { tex: "U", key: "vocalfolds_U", unit: "m³/s" },
      NARROWEST,
      { tex: "L", key: "vocalfolds_L", unit: "m" },
      PRESSURE,
      { tex: String.raw`\rho`, key: "vocalfolds_rho", unit: "kg/m³" },
    ],
  },
  fade: {
    tex: String.raw`\begin{aligned} x &= x_0\,e^{-\gamma T} \\ \gamma &= \frac{r}{m_1 + m_2} \\ T &= \frac{2\pi}{\sqrt{\frac{k_1 + k_2}{m_1 + m_2} - \gamma^2}} \end{aligned}`,
    symbols: [
      { tex: "x", key: "vocalfolds_x", unit: "m" },
      { tex: "x_0", key: "vocalfolds_x0", unit: "m" },
      { tex: String.raw`\gamma`, key: "vocalfolds_gamma", unit: "1/s" },
      { tex: "T", key: "vocalfolds_T", unit: "s" },
      { tex: "r", key: "vocalfolds_r", unit: "kg/s" },
      { tex: "m_1, m_2", key: "vocalfolds_m", unit: "kg" },
      { tex: "k_1, k_2", key: "vocalfolds_k", unit: "N/m" },
    ],
  },
  double: {
    tex: String.raw`\frac{f(2p,\,2Q)}{f(p,\,Q)} = 2`,
    symbols: [{ tex: "f", key: "vocalfolds_f", unit: "Hz" }, PRESSURE, { tex: "Q", key: "vocalfolds_Q" }],
  },
});
