import { exhibitChecks } from "../check-types";
import cases from "./eggwhite.json";

const AIR = { tex: String.raw`\varphi`, key: "eggwhite_phi" };
const RADIUS = { tex: "R", key: "eggwhite_R", unit: "µm" };
const DENSITY = { tex: String.raw`\rho`, key: "eggwhite_rho", unit: "kg/m³" };
const STRESS = { tex: String.raw`\tau`, key: "eggwhite_tau", unit: "Pa" };

export const CHECKS = exhibitChecks(cases, {
  density: {
    tex: String.raw`\rho = 1226\,(1 - \varphi)`,
    symbols: [DENSITY, AIR],
  },
  packed: {
    tex: String.raw`\varphi(t) = \frac{0.853\,t}{t + 53.5} = 0.64`,
    symbols: [AIR, { tex: "t", key: "eggwhite_t", unit: "s" }],
  },
  stress: {
    tex: String.raw`\begin{aligned} \tau &= 0.5\,\frac{\gamma}{R}\,(\varphi - 0.64)^2 \\ &= 0.5\,\frac{0.03}{272 \cdot 10^{-6}} \cdot 0.235^2 \end{aligned}`,
    symbols: [STRESS, { tex: String.raw`\gamma`, key: "eggwhite_gamma", unit: "N/m" }, RADIUS, AIR],
  },
  protein: {
    tex: String.raw`m = N \cdot 4\pi R^2 \cdot \Gamma`,
    symbols: [
      { tex: "m", key: "eggwhite_m", unit: "mg" },
      { tex: "N", key: "eggwhite_N" },
      RADIUS,
      { tex: String.raw`\Gamma`, key: "eggwhite_Gamma", unit: "mg/m²" },
    ],
  },
  drop: {
    tex: String.raw`A = \frac{50 \cdot 0.2654}{0.9 \cdot 1.63}`,
    symbols: [{ tex: "A", key: "eggwhite_A", unit: "m²" }],
  },
  lump: {
    tex: String.raw`\rho\,g\,h \cdot \max_{\alpha}(\sin\alpha\,\cos\alpha) = \tau`,
    symbols: [
      DENSITY,
      { tex: "g", key: "eggwhite_g", unit: "m/s²" },
      { tex: "h", key: "eggwhite_h", unit: "m" },
      { tex: String.raw`\alpha`, key: "eggwhite_alpha" },
      STRESS,
    ],
  },
});
