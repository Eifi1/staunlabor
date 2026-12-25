import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./phi.json";

const PHI_LIMIT: CheckSymbol[] = [
  { tex: "S", key: "phi_S", unit: "ms" },
  { tex: "s", key: "phi_s", unit: "ms" },
  { tex: "s^*", key: "phi_best", unit: "ms" },
];
const PHI_STEPS: CheckSymbol[] = [
  { tex: "y_1,\\ y_2", key: "phi_y" },
  { tex: "z_1,\\ z_2", key: "phi_z" },
  { tex: "t", key: "phi_t", unit: "ms" },
];

export const CHECKS = exhibitChecks(cases, {
  together: {
    tex: String.raw`S(s) = \tfrac{2}{3}\,S(s^*), \qquad s < s^*`,
    symbols: PHI_LIMIT,
  },
  after: {
    tex: String.raw`S(s) = \tfrac{2}{3}\,S(s^*), \qquad s > s^*`,
    symbols: PHI_LIMIT,
  },
  movement: {
    tex: String.raw`S'(s^*) = 0`,
    symbols: PHI_LIMIT,
  },
  nothing: {
    tex: String.raw`\begin{gathered} \int \left(z_1 y_2 - z_2 y_1\right) \mathrm{d}t = 0, \\[0.4em] y_1 = y_2 \end{gathered}`,
    symbols: PHI_STEPS,
  },
  stepped: {
    tex: String.raw`\begin{gathered} \frac{S(180\ \mathrm{ms})}{S(s^*)}, \\[0.4em] S = \int \left(z_1 y_2 - z_2 y_1\right) \mathrm{d}t \end{gathered}`,
    symbols: [...PHI_LIMIT, ...PHI_STEPS],
  },
  long_flash: {
    tex: String.raw`\begin{gathered} s^* - d = -28\ \mathrm{ms}, \\[0.4em] d = 150\ \mathrm{ms} \end{gathered}`,
    symbols: [
      { tex: "s^*", key: "phi_best", unit: "ms" },
      { tex: "d", key: "phi_d", unit: "ms" },
    ],
  },
});
