import { exhibitChecks } from "../check-types";
import cases from "./knucklecrack.json";

const LOAD = { tex: "w", key: "knucklecrack_w", unit: "N" };
const HEAD = { tex: "R_m", key: "knucklecrack_rm", unit: "m" };
const ECC = { tex: String.raw`\varepsilon`, key: "knucklecrack_eps" };
const RADIUS = { tex: "R_0", key: "knucklecrack_r0", unit: "mm" };
const LIFE = { tex: "T", key: "knucklecrack_t", unit: "min" };
const STRENGTH = { tex: String.raw`\Lambda`, key: "knucklecrack_lambda" };
const DIFFUSION = { tex: "D", key: "knucklecrack_d", unit: "mm²/s" };

export const CHECKS = exhibitChecks(cases, {
  centre: {
    tex: String.raw`\begin{gathered} p = p_0 - \frac{w}{2\pi R_m^2 A}\,B \\[4pt] B = \frac{1}{(1-\varepsilon)^2} - \frac{1}{(1-\varepsilon\cos\theta_1)^2} \\[4pt] w = 13\ \text{N}, \quad \varepsilon = \tfrac{3.42}{5.02} \end{gathered}`,
    symbols: [
      { tex: "p", key: "knucklecrack_p", unit: "Pa" },
      { tex: "p_0", key: "knucklecrack_p0", unit: "Pa" },
      LOAD,
      HEAD,
      { tex: "A", key: "knucklecrack_a" },
      { tex: "B", key: "knucklecrack_b" },
      ECC,
      { tex: String.raw`\theta_1`, key: "knucklecrack_theta1", unit: "°" },
    ],
  },
  load: {
    tex: String.raw`\begin{gathered} w = \int_0^{\theta_1}\! \Delta p\, \cos\theta\, dS \\[4pt] dS = 2\pi R_m^2 \sin\theta\, d\theta \\[4pt] w = 0.15 \cdot 80\ \text{N} \end{gathered}`,
    symbols: [
      LOAD,
      { tex: String.raw`\Delta p`, key: "knucklecrack_dp", unit: "Pa" },
      { tex: String.raw`\theta`, key: "knucklecrack_theta", unit: "rad" },
      { tex: String.raw`\theta_1`, key: "knucklecrack_theta1", unit: "°" },
      { tex: "dS", key: "knucklecrack_ds", unit: "m²" },
      HEAD,
    ],
  },
  jump: {
    tex: String.raw`h = 0.93\ \text{mm} \;\to\; 1.89\ \text{mm}`,
    symbols: [{ tex: "h", key: "knucklecrack_h", unit: "mm" }],
  },
  room: {
    tex: String.raw`\begin{gathered} \tfrac{4}{3}\pi R_0^3 = \pi\,(R_m \sin 45^\circ)^2\,\Delta h \\[4pt] \Delta h = 0.96\ \text{mm} \end{gathered}`,
    symbols: [RADIUS, { ...HEAD, unit: "mm" }, { tex: String.raw`\Delta h`, key: "knucklecrack_dh", unit: "mm" }],
  },
  wait: {
    tex: String.raw`\begin{gathered} \frac{dR}{dt} = -\Lambda D \left(\frac{1}{R} + \frac{1}{\sqrt{\pi D t}}\right) \\[4pt] R(0) = R_0 = 2.5\ \text{mm}, \quad R(T) = 0 \end{gathered}`,
    symbols: [
      { tex: "R", key: "knucklecrack_r", unit: "mm" },
      { tex: "t", key: "knucklecrack_time", unit: "s" },
      STRENGTH,
      DIFFUSION,
      RADIUS,
      LIFE,
    ],
  },
  half: {
    tex: String.raw`T\!\left(\tfrac{1}{2}R_0\right) = \tfrac{1}{4}\,T(R_0)`,
    symbols: [LIFE, RADIUS],
  },
});
