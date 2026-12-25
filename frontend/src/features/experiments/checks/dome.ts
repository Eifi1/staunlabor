import { exhibitChecks } from "../check-types";
import cases from "./dome.json";

export const CHECKS = exhibitChecks(cases, {
  change: {
    tex: String.raw`\cos^2\varphi + \cos\varphi - 1 = 0`,
    symbols: [{ tex: String.raw`\varphi`, key: "dome_phi", unit: "°" }],
  },
  foot: {
    tex: String.raw`\frac{H}{t} = \varrho\, g\, a, \qquad a = 10\ \text{m}, \quad \varphi = 90^\circ`,
    symbols: [
      { tex: "H", key: "dome_H", unit: "N/m" },
      { tex: "t", key: "dome_t", unit: "m" },
      { tex: String.raw`\varrho`, key: "dome_rho", unit: "kg/m³" },
      { tex: "g", key: "dome_g", unit: "m/s²" },
      { tex: "a", key: "dome_a", unit: "m" },
      { tex: String.raw`\varphi`, key: "dome_phi", unit: "°" },
    ],
  },
  concrete: {
    tex: String.raw`\begin{aligned} H &= \gamma\, t\, a \left(\frac{1}{1 + \cos\varphi} - \cos\varphi\right), \\ \gamma &= 25\ \text{kN/m}^3, \quad t = 0.3\ \text{m}, \\ a &= 10\ \text{m}, \quad \varphi = 60^\circ \end{aligned}`,
    symbols: [
      { tex: "H", key: "dome_H", unit: "kN/m" },
      { tex: String.raw`\gamma`, key: "dome_gamma", unit: "kN/m³" },
      { tex: "t", key: "dome_t", unit: "m" },
      { tex: "a", key: "dome_a", unit: "m" },
      { tex: String.raw`\varphi`, key: "dome_phi", unit: "°" },
    ],
  },
  edge_ring: {
    tex: String.raw`\begin{aligned} R &= N \cos\varphi \; a \sin\varphi, \\ N &= 50\ \text{kN/m}, \quad \varphi = 60^\circ \end{aligned}`,
    symbols: [
      { tex: "R", key: "dome_R", unit: "kN" },
      { tex: "N", key: "dome_N", unit: "kN/m" },
      { tex: "a", key: "dome_a", unit: "m" },
      { tex: String.raw`\varphi`, key: "dome_phi", unit: "°" },
    ],
  },
  hole: {
    tex: String.raw`\frac{\cos\varphi_0 - \cos\varphi}{\sin^2\varphi} = \cos\varphi, \qquad \cos\varphi_0 = \tfrac{7}{8}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "dome_phi", unit: "°" },
      { tex: String.raw`\varphi_0`, key: "dome_phi0", unit: "°" },
    ],
  },
  iron: {
    tex: String.raw`R = \varrho\, g\, t\, a^2 \left(\frac{\sqrt 5 - 1}{2}\right)^{5/2}`,
    symbols: [
      { tex: "R", key: "dome_R", unit: "N" },
      { tex: String.raw`\varrho`, key: "dome_rho", unit: "kg/m³" },
      { tex: "g", key: "dome_g", unit: "m/s²" },
      { tex: "t", key: "dome_t", unit: "m" },
      { tex: "a", key: "dome_a", unit: "m" },
    ],
  },
});
