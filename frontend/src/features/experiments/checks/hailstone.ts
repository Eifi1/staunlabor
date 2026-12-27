import { exhibitChecks } from "../check-types";
import cases from "./hailstone.json";

const V = { tex: "v", key: "hailstone_v", unit: "m/s" };
const D = { tex: "d", key: "hailstone_d", unit: "m" };
const G = { tex: "g", key: "hailstone_g", unit: "m/s²" };
const M = { tex: "m", key: "hailstone_m", unit: "kg" };
const E = { tex: "E", key: "hailstone_E", unit: "J" };
const ICE = { tex: String.raw`\rho_i`, key: "hailstone_rho_i", unit: "kg/m³" };
const AIR = { tex: String.raw`\rho_a`, key: "hailstone_rho_a", unit: "kg/m³" };
const DRAG = { tex: "c_w", key: "hailstone_cw" };

const SPEED = {
  tex: String.raw`v = \sqrt{\frac{4\,\rho_i\,d\,g}{3\,\rho_a\,c_w}}`,
  symbols: [V, D, ICE, AIR, G, DRAG],
};

export const CHECKS = exhibitChecks(cases, {
  speed: SPEED,
  energy: {
    tex: String.raw`E = \frac{m\,v^2}{2}, \quad m = \frac{\pi}{6}\,\rho_i\,d^3`,
    symbols: [E, M, V, D, ICE],
  },
  federal: SPEED,
  dent: {
    tex: String.raw`\begin{gathered} \pi\,\sigma\,t\,(a\,w^2 + b\,t\,w) \\ {}= 0.0655\,\frac{m\,v^2}{2} \end{gathered}`,
    symbols: [
      { tex: "w", key: "hailstone_w", unit: "m" },
      { tex: "t", key: "hailstone_t", unit: "m" },
      { tex: String.raw`\sigma`, key: "hailstone_sigma", unit: "Pa" },
      { tex: "a", key: "hailstone_A" },
      { tex: "b", key: "hailstone_B" },
      M,
      V,
    ],
  },
  sixteen: {
    tex: String.raw`\frac{E(2d)}{E(d)} = 2^3 \cdot 2 = 16`,
    symbols: [E, D],
  },
  fall: {
    tex: String.raw`\begin{gathered} h = \frac{v^2}{g}\,\ln\cosh\frac{g\,t}{v} \\ \tanh\frac{g\,t}{v} = 0.99 \end{gathered}`,
    symbols: [{ tex: "h", key: "hailstone_h", unit: "m" }, V, G, { tex: "t", key: "hailstone_time", unit: "s" }],
  },
});
