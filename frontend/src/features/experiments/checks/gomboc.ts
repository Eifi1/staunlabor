import { exhibitChecks } from "../check-types";
import cases from "./gomboc.json";

export const CHECKS = exhibitChecks(cases, {
  plane: {
    tex: String.raw`S + U = 2 + 2 = 4, \qquad R^3 = 1 + 3 \cdot 0.1\cos 2\varphi`,
    symbols: [
      { tex: "S", key: "gomboc_S" },
      { tex: "U", key: "gomboc_U" },
      { tex: "R", key: "gomboc_R" },
      { tex: String.raw`\varphi`, key: "gomboc_phi", unit: "rad" },
    ],
  },
  toy: {
    tex: String.raw`h = r_0\,(1 - w) = 50\ \text{mm} \cdot (1 - 0.3)`,
    symbols: [
      { tex: "h", key: "gomboc_h", unit: "mm" },
      { tex: "r_0", key: "gomboc_r0", unit: "mm" },
      { tex: "w", key: "gomboc_w" },
    ],
  },
  two: {
    tex: String.raw`S + U + D = 1 + 1 + 0 = 2`,
    symbols: [
      { tex: "S", key: "gomboc_S" },
      { tex: "U", key: "gomboc_U" },
      { tex: "D", key: "gomboc_D" },
    ],
  },
  low: {
    tex: String.raw`\begin{gathered} h = r_0\,(1 - 4\varepsilon)^{1/4} \\ \varepsilon = \frac{0.9}{5 + (3\pi/2)^2} \end{gathered}`,
    symbols: [
      { tex: "h", key: "gomboc_h", unit: "mm" },
      { tex: "r_0", key: "gomboc_r0", unit: "mm" },
      { tex: String.raw`\varepsilon`, key: "gomboc_eps" },
    ],
  },
  half_turn: {
    tex: String.raw`c = r_0\,\frac{\int \tfrac14 r^4 \sin^2\theta\cos\varphi\,\mathrm{d}\theta\,\mathrm{d}\varphi}{\int \tfrac13 r^3 \sin\theta\,\mathrm{d}\theta\,\mathrm{d}\varphi}`,
    symbols: [
      { tex: "c", key: "gomboc_c", unit: "mm" },
      { tex: "r_0", key: "gomboc_r0", unit: "mm" },
      { tex: "r", key: "gomboc_r" },
      { tex: String.raw`\theta, \varphi`, key: "gomboc_angles", unit: "rad" },
    ],
  },
  hollow: {
    tex: String.raw`r^2 + 2r'^2 - r\,r'' = 0 \ \Rightarrow\ \varepsilon = \varepsilon_{\max}`,
    symbols: [
      { tex: "r", key: "gomboc_r" },
      { tex: String.raw`r', r''`, key: "gomboc_slopes" },
      { tex: String.raw`\varepsilon_{\max}`, key: "gomboc_epsmax" },
    ],
  },
});
