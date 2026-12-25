import { exhibitChecks } from "../check-types";
import cases from "./knots.json";

const MU = { tex: String.raw`\mu`, key: "knots_mu" };
const PHI = { tex: String.raw`\Phi`, key: "knots_Phi", unit: "rad" };

export const CHECKS = exhibitChecks(cases, {
  turn: { tex: String.raw`2\mu\,e^{\mu\pi} = 1`, symbols: [MU] },
  granny: { tex: String.raw`2\mu\,e^{\mu\Phi/2} = 1, \qquad \Phi = 1.6\,\pi`, symbols: [MU, PHI] },
  tight: {
    tex: String.raw`\begin{gathered} \frac{F_0}{F_4} = \frac{e^{x} + 2\mu}{e^{-x} - 2\mu}, \quad x = \frac{\mu\Phi}{2} \\ \mu = 0.08, \quad \Phi = 3\,\pi \end{gathered}`,
    symbols: [
      { tex: "F_0", key: "knots_F0", unit: "N" },
      { tex: "F_4", key: "knots_F4", unit: "N" },
      { tex: "x", key: "knots_x", unit: "rad" },
      MU,
      PHI,
    ],
  },
  free_end: {
    tex: String.raw`\begin{aligned} F_0 &= M\,(e^{0.8\pi\mu} + 2\mu) \\ F_4 &= M\,(e^{-0.8\pi\mu} - 2\mu) \end{aligned}`,
    symbols: [
      { tex: "F_0", key: "knots_F0", unit: "N" },
      { tex: "F_4", key: "knots_F4", unit: "N" },
      { tex: "M", key: "knots_M", unit: "N" },
      MU,
    ],
  },
  twists: {
    tex: String.raw`\tau = 1 - \left(\frac{3 - 3}{6}\right)^{2}`,
    symbols: [{ tex: String.raw`\tau`, key: "knots_tau" }],
  },
  nine: {
    tex: String.raw`n = 3 + 3!`,
    symbols: [{ tex: "n", key: "knots_n" }],
  },
});
