import { exhibitChecks } from "../check-types";
import cases from "./faintsmell.json";

const LEAST = { tex: "m^*", key: "faintsmell_mleast", unit: "g" };
const PART = { tex: "x^*", key: "faintsmell_xleast" };
const MOLECULES = { tex: "N", key: "faintsmell_N" };

export const CHECKS = exhibitChecks(cases, {
  bottle: {
    tex: String.raw`m^* = 2.1\ \tfrac{\text{ng}}{\text{L}} \cdot 0.75\ \text{L}`,
    symbols: [LEAST],
  },
  one_in: {
    tex: String.raw`\frac{1}{x^*} = \frac{10^6}{0.0000087}`,
    symbols: [PART],
  },
  warning: {
    tex: String.raw`\begin{aligned} m^* &= 0.0000087 \\ &\quad \cdot 2.54\ \tfrac{\text{mg}}{\text{m}^3} \cdot 50\ \text{m}^3 \end{aligned}`,
    symbols: [LEAST],
  },
  propane: {
    tex: String.raw`\begin{aligned} m^* &= 1500 \\ &\quad \cdot 1.80\ \tfrac{\text{mg}}{\text{m}^3} \cdot 50\ \text{m}^3 \end{aligned}`,
    symbols: [LEAST],
  },
  sniff: {
    tex: String.raw`N = x^*\,\frac{p\,V_s}{k\,T}`,
    symbols: [
      MOLECULES,
      PART,
      { tex: "p", key: "faintsmell_p", unit: "Pa" },
      { tex: "V_s", key: "faintsmell_Vs", unit: "m³" },
      { tex: "k", key: "faintsmell_k", unit: "J/K" },
      { tex: "T", key: "faintsmell_T", unit: "K" },
    ],
  },
  cube: {
    tex: String.raw`N = \frac{m}{M}\,N_A\,\frac{a^3}{V}`,
    symbols: [
      MOLECULES,
      { tex: "m", key: "faintsmell_m", unit: "g" },
      { tex: "M", key: "faintsmell_M", unit: "g/mol" },
      { tex: "N_A", key: "faintsmell_NA", unit: "1/mol" },
      { tex: "a", key: "faintsmell_a", unit: "m" },
      { tex: "V", key: "faintsmell_V", unit: "m³" },
    ],
  },
});
