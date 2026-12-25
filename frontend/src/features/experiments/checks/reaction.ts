import { exhibitChecks } from "../check-types";
import cases from "./reaction.json";

export const CHECKS = exhibitChecks(cases, {
  rates: {
    tex: String.raw`\frac{d[X]}{dt} = k_1 A Y - k_2 X Y + k_3 A X - 2 k_4 X^2, \qquad Y = \frac{\tfrac12 f k_c B Z}{k_1 A + k_2 X}`,
    symbols: [
      { tex: "X", key: "reaction_X", unit: "mol/l" },
      { tex: "Y", key: "reaction_Y", unit: "mol/l" },
      { tex: "Z", key: "reaction_Z", unit: "mol/l" },
      { tex: "A, B", key: "reaction_AB", unit: "mol/l" },
      { tex: String.raw`k_1 \ldots k_4,\ k_c`, key: "reaction_k", unit: "l/(mol·s)" },
      { tex: "f", key: "reaction_f" },
      { tex: "t", key: "reaction_t", unit: "s" },
    ],
  },
  resting: {
    tex: String.raw`x^2 + (f + q - 1)\,x - q\,(1 + f) = 0, \qquad z = x`,
    symbols: [
      { tex: "x", key: "reaction_x" },
      { tex: "z", key: "reaction_z" },
      { tex: "f", key: "reaction_f" },
      { tex: "q", key: "reaction_q" },
    ],
  },
  growth: {
    tex: String.raw`\lambda = \frac{T \pm \sqrt{T^2 - 4D}}{2}, \qquad \operatorname{Re}\lambda = \frac{T}{2} \quad (T^2 < 4D)`,
    symbols: [
      { tex: String.raw`\lambda`, key: "reaction_lambda", unit: "1/τ" },
      { tex: "T, D", key: "reaction_TD" },
    ],
  },
  edge: {
    tex: String.raw`2x^3 - (1 - \varepsilon + 2q)\,x^2 + 2q\,(1 - q)\,x + (1 - \varepsilon)\,q^2 = 0, \qquad f = \frac{(1 - x)(x + q)}{x - q}`,
    symbols: [
      { tex: "x", key: "reaction_x" },
      { tex: "f", key: "reaction_f" },
      { tex: String.raw`\varepsilon`, key: "reaction_eps" },
      { tex: "q", key: "reaction_q" },
    ],
  },
  limit: {
    tex: String.raw`0.5 < f < 1 + \sqrt{2} \qquad (k_c \to 0)`,
    symbols: [
      { tex: "f", key: "reaction_f" },
      { tex: "k_c", key: "reaction_kc", unit: "l/(mol·s)" },
    ],
  },
  period: {
    tex: String.raw`T_p \approx 2\,T_p(h/2) - T_p(h), \qquad \tau = k_c B\, t`,
    symbols: [
      { tex: "T_p", key: "reaction_period", unit: "min" },
      { tex: "h", key: "reaction_h", unit: "τ" },
      { tex: String.raw`\tau`, key: "reaction_tau" },
      { tex: "k_c", key: "reaction_kc", unit: "l/(mol·s)" },
      { tex: "B", key: "reaction_AB", unit: "mol/l" },
      { tex: "t", key: "reaction_t", unit: "s" },
    ],
  },
});
