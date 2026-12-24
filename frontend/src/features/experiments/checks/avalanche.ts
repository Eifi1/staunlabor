import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./avalanche.json";

/** When a slope lets go: the slope, the cracked layer's friction, the slab, and what Voellmy's end speed is made of. */
const AVALANCHE_PSI: CheckSymbol = { tex: String.raw`\psi`, key: "avalanche_psi", unit: "°" };
const AVALANCHE_MU: CheckSymbol = { tex: String.raw`\mu`, key: "avalanche_mu" };
const AVALANCHE_G: CheckSymbol = { tex: "g", key: "avalanche_g", unit: "m/s²" };
const AVALANCHE_H: CheckSymbol = { tex: "h", key: "avalanche_h", unit: "m" };
const AVALANCHE_FLOW: CheckSymbol[] = [
  { tex: String.raw`v_{\text{end}}`, key: "avalanche_vend", unit: "m/s" },
  { tex: String.raw`\xi`, key: "avalanche_xi", unit: "m/s²" },
  AVALANCHE_H,
  AVALANCHE_PSI,
  { tex: String.raw`\mu_f`, key: "avalanche_muf" },
];

export const CHECKS = exhibitChecks(cases, {
  rest: {
    tex: String.raw`\tan\psi^* = \mu, \qquad \mu = 0.57`,
    symbols: [{ tex: String.raw`\psi^*`, key: "avalanche_rest", unit: "°" }, AVALANCHE_MU],
  },
  roughest: {
    tex: String.raw`\tan\psi^* = \mu, \qquad \mu = 0.68`,
    symbols: [{ tex: String.raw`\psi^*`, key: "avalanche_rest", unit: "°" }, AVALANCHE_MU],
  },
  start: {
    tex: String.raw`\begin{gathered} a = g\,(\sin\psi - \mu\cos\psi) \\[4pt] \psi = 38^\circ, \quad \mu = 0.57 \end{gathered}`,
    symbols: [{ tex: "a", key: "avalanche_a", unit: "m/s²" }, AVALANCHE_G, AVALANCHE_PSI, AVALANCHE_MU],
  },
  intact: {
    tex: String.raw`\begin{gathered} n = \frac{c + \mu\,\rho\,g\,h\cos\psi}{\rho\,g\,h\sin\psi} \\[4pt] c = 1000\ \text{Pa}, \quad h = 0.5\ \text{m} \\[4pt] \rho = 200\ \text{kg/m}^3 \end{gathered}`,
    symbols: [
      { tex: "n", key: "avalanche_n" },
      { tex: "c", key: "avalanche_c", unit: "Pa" },
      AVALANCHE_MU,
      { tex: String.raw`\rho`, key: "avalanche_rho", unit: "kg/m³" },
      AVALANCHE_G,
      AVALANCHE_H,
      AVALANCHE_PSI,
    ],
  },
  foot: {
    tex: String.raw`\begin{gathered} v^2 = v_{\text{end}}^2 + (v_1^2 - v_{\text{end}}^2)\,e^{-2 g s/(\xi h)} \\[4pt] v_{\text{end}}^2 = \xi\,h\,(\sin\psi - \mu_f\cos\psi) \\[4pt] s = 180\ \text{m} \end{gathered}`,
    symbols: [
      { tex: "v", key: "avalanche_v", unit: "m/s" },
      ...AVALANCHE_FLOW,
      { tex: "v_1", key: "avalanche_v1", unit: "m/s" },
      { tex: "s", key: "avalanche_s", unit: "m" },
      AVALANCHE_G,
    ],
  },
  thicker: {
    tex: String.raw`\begin{gathered} q = \frac{v_{\text{end}}(2\ \text{m})}{v_{\text{end}}(0.5\ \text{m})} \\[4pt] v_{\text{end}} = \sqrt{\xi\,h\,(\sin\psi - \mu_f\cos\psi)} \end{gathered}`,
    symbols: [{ tex: "q", key: "avalanche_ratio" }, ...AVALANCHE_FLOW],
  },
});
