import { exhibitChecks } from "../check-types";
import cases from "./greenleaf.json";

/** What stays of a colour: all its photons less those thrown back and let through. */
const KEPT = {
  tex: String.raw`A = 1 - R - T`,
  symbols: [
    { tex: "A", key: "greenleaf_A" },
    { tex: "R", key: "greenleaf_R" },
    { tex: "T", key: "greenleaf_T" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  green: KEPT,
  red: KEPT,
  thick: KEPT,
  autumn: KEPT,
  photons: {
    tex: String.raw`n = \frac{\bar{\lambda}}{h\,c\,N_\text{A}}`,
    symbols: [
      { tex: "n", key: "greenleaf_n", unit: "mol/J" },
      { tex: String.raw`\bar{\lambda}`, key: "greenleaf_lambda", unit: "m" },
      { tex: "h", key: "greenleaf_h", unit: "J·s" },
      { tex: "c", key: "greenleaf_c", unit: "m/s" },
      { tex: String.raw`N_\text{A}`, key: "greenleaf_NA", unit: "1/mol" },
    ],
  },
  once: {
    tex: String.raw`\begin{aligned} A_1 &= 1 - e^{-S} \\ S &= k_\text{g}\,C_\text{g} + k_\text{y}\,C_\text{y} + k_\text{d}\,C_\text{d} \end{aligned}`,
    symbols: [
      { tex: "A_1", key: "greenleaf_A1" },
      { tex: "S", key: "greenleaf_S" },
      { tex: String.raw`k_\text{g},\,k_\text{y}`, key: "greenleaf_k", unit: "cm²/µg" },
      { tex: String.raw`C_\text{g},\,C_\text{y}`, key: "greenleaf_C", unit: "µg/cm²" },
      { tex: String.raw`k_\text{d}`, key: "greenleaf_kd", unit: "cm²/g" },
      { tex: String.raw`C_\text{d}`, key: "greenleaf_Cd", unit: "g/cm²" },
    ],
  },
});
