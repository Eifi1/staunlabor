import { exhibitChecks } from "../check-types";
import cases from "./upwelling.json";

const TAU = { tex: String.raw`\tau`, key: "upwelling_tau", unit: "N/m²" };
const RHO = { tex: String.raw`\rho`, key: "upwelling_rho", unit: "kg/m³" };
const F = { tex: "f", key: "upwelling_f", unit: "1/s" };
const H = { tex: "H", key: "upwelling_h", unit: "m" };
const G = { tex: "g'", key: "upwelling_g", unit: "m/s²" };
const R = { tex: "R", key: "upwelling_r", unit: "m" };
const Q = { tex: "q", key: "upwelling_q", unit: "m²/s" };

export const CHECKS = exhibitChecks(cases, {
  transport: {
    tex: String.raw`\begin{aligned} q &= \frac{\tau}{\rho\,f} \\ \tau &= 0.0583\ \text{N/m}^2 \\ f &= 3.775\cdot 10^{-5}\ \text{1/s} \end{aligned}`,
    symbols: [Q, TAU, RHO, F],
  },
  radius: {
    tex: String.raw`\begin{aligned} R &= \frac{\sqrt{g'H}}{f} \\ g' &= 0.02\ \text{m/s}^2 \\ H &= 50\ \text{m} \end{aligned}`,
    symbols: [R, G, H, F],
  },
  surfaces: {
    tex: String.raw`\frac{\tau\,t}{\rho\,H} = \sqrt{g'H}`,
    symbols: [{ tex: "t", key: "upwelling_t", unit: "s" }, TAU, RHO, H, G],
  },
  front: {
    tex: String.raw`\begin{gathered} a = \frac{I}{f} - R \\ I = \frac{\tau\,t}{\rho\,H} \end{gathered}`,
    symbols: [
      { tex: "a", key: "upwelling_a", unit: "m" },
      { tex: "I", key: "upwelling_i", unit: "m/s" },
      { tex: "t", key: "upwelling_t30", unit: "s" },
      F,
      R,
      TAU,
      RHO,
      H,
    ],
  },
  rise: {
    tex: String.raw`w = \frac{q}{R}`,
    symbols: [{ tex: "w", key: "upwelling_w", unit: "m/s" }, Q, R],
  },
  spiral: {
    tex: String.raw`\begin{gathered} q = \int_0^\infty v_0\,e^{-az} \\ {}\cdot \cos\!\left(\tfrac{\pi}{4} - az\right)dz \end{gathered}`,
    symbols: [
      Q,
      { tex: "v_0", key: "upwelling_v0", unit: "m/s" },
      { tex: "a", key: "upwelling_decay", unit: "1/m" },
      { tex: "z", key: "upwelling_z", unit: "m" },
    ],
  },
});
