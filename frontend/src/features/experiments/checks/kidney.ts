import { exhibitChecks } from "../check-types";
import cases from "./kidney.json";

const LEVEL = { tex: "c", key: "kidney_c", unit: "mmol/L" };
const MOLAR = { tex: "M", key: "kidney_M", unit: "g/mol" };
const CLEARANCE = { tex: "K_D", key: "kidney_KD", unit: "L/min" };
const DURATION = { tex: "T", key: "kidney_T", unit: "min" };
const WATER = { tex: "V", key: "kidney_V", unit: "L" };
const MADE = { tex: "G", key: "kidney_G", unit: "g" };

export const CHECKS = exhibitChecks(cases, {
  filtrate: {
    tex: String.raw`F = 125\ \tfrac{\text{mL}}{\text{min}} \cdot 1440\ \text{min}`,
    symbols: [{ tex: "F", key: "kidney_F", unit: "L" }],
  },
  level: {
    tex: String.raw`c = \frac{53\ \text{g}}{180\ \text{L} \cdot M}`,
    symbols: [LEVEL, MOLAR],
  },
  one_kidney: {
    tex: String.raw`c_1 = \frac{c_2}{0.5 \cdot 1.4}`,
    symbols: [
      { tex: "c_1", key: "kidney_c1", unit: "mmol/L" },
      { tex: "c_2", key: "kidney_c2", unit: "mmol/L" },
    ],
  },
  session: {
    tex: String.raw`\begin{gathered} R = 1 - e^{-K_D T/V} - 0.008\,t \\[4pt] \frac{K_D T}{V} = 1.23, \quad t = 4 \end{gathered}`,
    symbols: [{ tex: "R", key: "kidney_R" }, CLEARANCE, DURATION, WATER, { tex: "t", key: "kidney_t", unit: "h" }],
  },
  climb: {
    tex: String.raw`c = c_2 + \frac{3\,G}{V\,M}`,
    symbols: [LEVEL, { tex: "c_2", key: "kidney_c2", unit: "mmol/L" }, MADE, WATER, MOLAR],
  },
  week: {
    tex: String.raw`\begin{gathered} c = c_D + g\,\frac{44 q^2 + 44 q + 68}{1 - q^3} \\[6pt] q = e^{-K_D T/V} \end{gathered}`,
    symbols: [
      LEVEL,
      { tex: "c_D", key: "kidney_cD", unit: "mmol/L" },
      { tex: "g", key: "kidney_g", unit: "mmol/(L·h)" },
      { tex: "q", key: "kidney_q" },
      CLEARANCE,
      DURATION,
      WATER,
    ],
  },
});
