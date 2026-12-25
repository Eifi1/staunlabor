import { exhibitChecks } from "../check-types";
import cases from "./carballoon.json";

const A = { tex: "a", key: "carballoon_a", unit: "m/s²" };
const G = { tex: "g", key: "carballoon_g", unit: "m/s²" };
const RHO = { tex: String.raw`\rho`, key: "carballoon_rho", unit: "kg/m³" };
const MASS = { tex: "m", key: "carballoon_m", unit: "kg" };
const VOLUME = { tex: "V", key: "carballoon_v_volume", unit: "m³" };

export const CHECKS = exhibitChecks(cases, {
  slant: {
    tex: String.raw`\varphi = \arctan\frac{a}{g}, \quad a = 3\ \text{m/s}^2`,
    symbols: [{ tex: String.raw`\varphi`, key: "carballoon_phi", unit: "°" }, A, G],
  },
  pressure: {
    tex: String.raw`\begin{gathered} \Delta p = \rho\,a\,L \\ a = -6\ \text{m/s}^2, \quad L = 2.5\ \text{m} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta p`, key: "carballoon_dp", unit: "Pa" },
      RHO,
      A,
      { tex: "L", key: "carballoon_l_cabin", unit: "m" },
    ],
  },
  lift: {
    tex: String.raw`\rho V - m, \quad V = \frac{\pi d^3}{6}`,
    symbols: [RHO, VOLUME, MASS, { tex: "d", key: "carballoon_d", unit: "m" }],
  },
  bend: {
    tex: String.raw`\begin{gathered} r = \frac{v^2}{a} \\ v = 50\ \text{km/h}, \quad a = 1.2\ \text{m/s}^2 \end{gathered}`,
    symbols: [
      { tex: "r", key: "carballoon_r", unit: "m" },
      { tex: "v", key: "carballoon_v", unit: "m/s" },
      { tex: "a", key: "carballoon_a_side", unit: "m/s²" },
    ],
  },
  period: {
    tex: String.raw`\begin{gathered} T = 2\pi\sqrt{\frac{l}{k\sqrt{g^2 + a^2}}} \\ k = \frac{\rho V - m}{m + \tfrac12\rho V} \end{gathered}`,
    symbols: [
      { tex: "T", key: "carballoon_t", unit: "s" },
      { tex: "l", key: "carballoon_l", unit: "m" },
      { tex: "k", key: "carballoon_k" },
      G,
      A,
      RHO,
      VOLUME,
      MASS,
    ],
  },
});
