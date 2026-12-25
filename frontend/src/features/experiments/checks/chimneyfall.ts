import { exhibitChecks } from "../check-types";
import cases from "./chimneyfall.json";

export const CHECKS = exhibitChecks(cases, {
  third: {
    tex: String.raw`\begin{gathered} \frac{M}{mgH} = \tfrac{1}{4}\sin\theta\;x\,(1 - x)^2 \\[4pt] x = \tfrac{1}{3}, \quad \theta = 90^\circ \end{gathered}`,
    symbols: [
      { tex: "M", key: "chimneyfall_M", unit: "N·m" },
      { tex: "mgH", key: "chimneyfall_mgH", unit: "N·m" },
      { tex: "x", key: "chimneyfall_x" },
      { tex: String.raw`\theta`, key: "chimneyfall_theta", unit: "°" },
    ],
  },
  stick: {
    tex: String.raw`\frac{a_{\downarrow}}{g} = \tfrac{3}{2}\cos^2\varphi, \qquad \cos^2\varphi = \tfrac{2}{3}`,
    symbols: [
      { tex: String.raw`a_{\downarrow}`, key: "chimneyfall_a", unit: "m/s²" },
      { tex: "g", key: "chimneyfall_g", unit: "m/s²" },
      { tex: String.raw`\varphi`, key: "chimneyfall_phi", unit: "°" },
    ],
  },
  speed: {
    tex: String.raw`\begin{gathered} v = \sqrt{3\,g H \cos\theta_0} \\[4pt] H = 50\ \text{m}, \quad \theta_0 = 5^\circ \end{gathered}`,
    symbols: [
      { tex: "v", key: "chimneyfall_v", unit: "m/s" },
      { tex: "g", key: "chimneyfall_g", unit: "m/s²" },
      { tex: "H", key: "chimneyfall_H", unit: "m" },
      { tex: String.raw`\theta_0`, key: "chimneyfall_theta0", unit: "°" },
    ],
  },
  blocks: {
    tex: String.raw`\frac{r}{H} = 0.50, \qquad \frac{H}{a} = 24`,
    symbols: [
      { tex: "r", key: "chimneyfall_r", unit: "m" },
      { tex: "H", key: "chimneyfall_H", unit: "m" },
      { tex: "a", key: "chimneyfall_width", unit: "m" },
    ],
  },
  blocks_lean: {
    tex: String.raw`\tan\theta = \frac{8}{3\,n}, \qquad n = 24`,
    symbols: [
      { tex: String.raw`\theta`, key: "chimneyfall_theta", unit: "°" },
      { tex: "n", key: "chimneyfall_n" },
    ],
  },
  photo: {
    tex: String.raw`\begin{gathered} \frac{r}{H} \simeq 0.47, \qquad \frac{H}{a} \simeq 10 \\[4pt] \theta \simeq 20^\circ \text{–} 25^\circ \end{gathered}`,
    symbols: [
      { tex: "r", key: "chimneyfall_r", unit: "m" },
      { tex: "H", key: "chimneyfall_H", unit: "m" },
      { tex: "a", key: "chimneyfall_width", unit: "m" },
      { tex: String.raw`\theta`, key: "chimneyfall_theta", unit: "°" },
    ],
  },
});
