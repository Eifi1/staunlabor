import { exhibitChecks } from "../check-types";
import cases from "./ropewave.json";

const SHARE = { tex: "r", key: "ropewave_r" };
const HEIGHT = { tex: "y", key: "ropewave_y", unit: "m" };
const FLICK = { tex: "A", key: "ropewave_A", unit: "m" };
const PULL = { tex: "T", key: "ropewave_T", unit: "N" };
const MASS = { tex: String.raw`\mu`, key: "ropewave_mu", unit: "kg/m" };

export const CHECKS = exhibitChecks(cases, {
  speed: {
    tex: String.raw`\begin{gathered} v = \sqrt{\frac{T}{\mu}} \\[4pt] T = 20\ \text{N}, \quad \mu = 0.1\ \text{kg/m} \end{gathered}`,
    symbols: [{ tex: "v", key: "ropewave_v", unit: "m/s" }, PULL, MASS],
  },
  heavier: {
    tex: String.raw`\begin{gathered} r = \frac{Z_1 - Z_2}{Z_1 + Z_2}, \quad Z = \mu\,v \\[4pt] Z_1 = 1\ \text{kg/s}, \quad Z_2 = 2\ \text{kg/s} \end{gathered}`,
    symbols: [SHARE, { tex: "Z", key: "ropewave_Z", unit: "kg/s" }, MASS, { tex: "v", key: "ropewave_v", unit: "m/s" }],
  },
  energy: {
    tex: String.raw`\begin{gathered} e = \left(\frac{2 v_2}{v_2 + v_1}\right)^{\!2} \frac{v_1}{v_2} \\[4pt] v_1 = 10\ \text{m/s}, \quad v_2 = 5\ \text{m/s} \end{gathered}`,
    symbols: [
      { tex: "e", key: "ropewave_e" },
      { tex: "v_1", key: "ropewave_v1", unit: "m/s" },
      { tex: "v_2", key: "ropewave_v2", unit: "m/s" },
    ],
  },
  wall: {
    tex: String.raw`y = -A = -0.1\ \text{m}`,
    symbols: [HEIGHT, FLICK],
  },
  ring: {
    tex: String.raw`y = A + A = 0.2\ \text{m}`,
    symbols: [HEIGHT, FLICK],
  },
  straight: {
    tex: String.raw`\begin{aligned} y(x) &= f\!\left(\tfrac{\tau}{2} + s\right) - f\!\left(\tfrac{\tau}{2} - s\right) \\ &= 0, \quad s = \tfrac{L - x}{v} \end{aligned}`,
    symbols: [
      HEIGHT,
      { tex: "f", key: "ropewave_f", unit: "m" },
      { tex: String.raw`\tau`, key: "ropewave_tau", unit: "s" },
      { tex: "s", key: "ropewave_s", unit: "s" },
      { tex: "L", key: "ropewave_L", unit: "m" },
      { tex: "x", key: "ropewave_x", unit: "m" },
      { tex: "v", key: "ropewave_v", unit: "m/s" },
    ],
  },
});
