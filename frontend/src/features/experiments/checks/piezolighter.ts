import { exhibitChecks } from "../check-types";
import cases from "./piezolighter.json";

const VOLTS = { tex: "U", key: "piezolighter_U", unit: "V" };
const D = { tex: "d", key: "piezolighter_d", unit: "C/N" };
const EPSILON = { tex: String.raw`\varepsilon`, key: "piezolighter_epsilon", unit: "F/m" };
const FORCE = { tex: "F", key: "piezolighter_F", unit: "N" };
const LENGTH = { tex: "h", key: "piezolighter_h", unit: "m" };
const AREA = { tex: "A", key: "piezolighter_A", unit: "m²" };
const CAPACITANCE = { tex: "C", key: "piezolighter_C", unit: "F" };
const COUPLING = { tex: "k", key: "piezolighter_k" };
const COMPLIANCE = { tex: "s", key: "piezolighter_s", unit: "1/Pa" };

export const CHECKS = exhibitChecks(cases, {
  cylinder: {
    tex: String.raw`\begin{gathered} U = \frac{d}{\varepsilon}\,\sigma\,h \\[4pt] \sigma = 50\ \text{MPa}, \quad h = 20\ \text{mm} \end{gathered}`,
    symbols: [VOLTS, D, EPSILON, { tex: String.raw`\sigma`, key: "piezolighter_sigma", unit: "Pa" }, LENGTH],
  },
  coupling: {
    tex: String.raw`k = \frac{d}{\sqrt{s\,\varepsilon}}`,
    symbols: [COUPLING, D, COMPLIANCE, EPSILON],
  },
  leak: {
    tex: String.raw`\tau = \varrho\,\varepsilon`,
    symbols: [
      { tex: String.raw`\tau`, key: "piezolighter_tau", unit: "s" },
      { tex: String.raw`\varrho`, key: "piezolighter_rho", unit: "Ω·m" },
      EPSILON,
    ],
  },
  spring: {
    tex: String.raw`W_f = \tfrac12\,c\,x^2`,
    symbols: [
      { tex: "W_f", key: "piezolighter_Wf", unit: "J" },
      { tex: "c", key: "piezolighter_c", unit: "N/m" },
      { tex: "x", key: "piezolighter_x", unit: "m" },
    ],
  },
  thumb: {
    tex: String.raw`U = \frac{d\,F}{C}, \qquad C = \frac{\varepsilon A}{h}`,
    symbols: [VOLTS, D, FORCE, CAPACITANCE, EPSILON, AREA, LENGTH],
  },
  spark: {
    tex: String.raw`\begin{gathered} W = \tfrac12\,C\,(1 - k^2)\,U^2 \\[4pt] k^2 = \frac{d^2}{s\,\varepsilon} \end{gathered}`,
    symbols: [{ tex: "W", key: "piezolighter_W", unit: "J" }, CAPACITANCE, COUPLING, VOLTS, D, COMPLIANCE, EPSILON],
  },
});
