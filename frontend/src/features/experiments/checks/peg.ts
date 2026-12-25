import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./peg.json";
import { G, H_START, K_INTEGRAL, LENGTH, MASS, THETA, THETA0, T_PERIOD, V } from "./symbols";

const R_SMALL: CheckSymbol = { tex: "r", key: "r_small", unit: "m" };
const Z_BOB: CheckSymbol = { tex: "z", key: "h", unit: "m" };
const PHI_PEG: CheckSymbol = { tex: String.raw`\varphi`, key: "phi_peg", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  same_height: {
    tex: String.raw`\tfrac12 v^2 = g\,L\,(\cos\theta - \cos\theta_0) \;\Rightarrow\; h = L\,(1 - \cos\theta_0)`,
    symbols: [V, G, LENGTH, THETA, THETA0, H_START],
  },
  period: {
    tex: String.raw`T = 2\sqrt{\frac{L}{g}}\,K\!\left(\sin\frac{\theta_0}{2}\right) + 2\sqrt{\frac{r}{g}}\,K\!\left(\sin\frac{\varphi_0}{2}\right), \qquad r\,(1 - \cos\varphi_0) = L\,(1 - \cos\theta_0)`,
    symbols: [
      T_PERIOD,
      LENGTH,
      G,
      K_INTEGRAL,
      THETA0,
      R_SMALL,
      { tex: String.raw`\varphi_0`, key: "phi0_peg", unit: "°" },
    ],
  },
  loop: {
    tex: String.raw`\frac{F}{m} = \frac{v^2}{r} + g\cos\varphi, \quad v^2 = 2g\,(h - z) \;\xrightarrow{\ \varphi = \pi,\ z = 2r\ }\; \frac{F}{m} = g\left(\frac{2h}{r} - 5\right) \ge 0, \qquad d = L - \tfrac25\,h`,
    symbols: [
      { tex: "F", key: "pull", unit: "N" },
      MASS,
      V,
      R_SMALL,
      G,
      PHI_PEG,
      H_START,
      Z_BOB,
      { tex: "d", key: "depth", unit: "m" },
      LENGTH,
    ],
  },
  slack: {
    tex: String.raw`\frac{v^2}{r} + g\cos\varphi = 0, \quad v^2 = 2g\,(h - z), \quad z = r\,(1 - \cos\varphi) \;\Rightarrow\; z = \frac{r + 2h}{3}`,
    symbols: [V, R_SMALL, G, PHI_PEG, H_START, Z_BOB],
  },
});
