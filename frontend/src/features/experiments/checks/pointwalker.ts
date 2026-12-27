import { exhibitChecks } from "../check-types";
import cases from "./pointwalker.json";

const P = { tex: "p", key: "pointwalker_p" };

export const CHECKS = exhibitChecks(cases, {
  hip: {
    tex: String.raw`\begin{gathered} \theta = 10^\circ + 20^\circ \cos(2\pi p) \\ \theta(0) = 30^\circ \end{gathered}`,
    symbols: [{ tex: String.raw`\theta`, key: "pointwalker_theta", unit: "°" }, P],
  },
  knee: {
    tex: String.raw`\begin{aligned} \kappa ={} & 21^\circ + 25^\circ \cos\varphi \\ & {} + 14^\circ \cos 2\varphi \\ \varphi ={} & 2\pi\,(p - 0.72) \end{aligned}`,
    symbols: [
      { tex: String.raw`\kappa`, key: "pointwalker_kappa", unit: "°" },
      { tex: String.raw`\varphi`, key: "pointwalker_phi" },
      P,
    ],
  },
  arm: {
    tex: String.raw`\begin{gathered} \sigma = 4.5^\circ + 12.2^\circ \cos(2\pi p) \\ \sigma_\mathrm{max} = 16.7^\circ \end{gathered}`,
    symbols: [
      { tex: String.raw`\sigma, \sigma_\mathrm{max}`, key: "pointwalker_sigma", unit: "°" },
      { tex: "p", key: "pointwalker_p_opposite" },
    ],
  },
  turn: {
    tex: String.raw`\begin{gathered} A = \tfrac12 \oint (x\,\mathrm{d}y - y\,\mathrm{d}x) \\ u = -\frac{A}{|A|} \end{gathered}`,
    symbols: [
      { tex: "A", key: "pointwalker_A" },
      { tex: "x, y", key: "pointwalker_xy" },
      { tex: "u", key: "pointwalker_u" },
    ],
  },
  bones: {
    tex: String.raw`n = 4 \cdot 2 + \binom{3}{2} = 11`,
    symbols: [{ tex: "n", key: "pointwalker_n" }],
  },
  mirror: {
    tex: String.raw`\begin{gathered} y' = 1 - y \\ A' = -A, \quad u' = -u \end{gathered}`,
    symbols: [
      { tex: "y, y'", key: "pointwalker_y" },
      { tex: "A, A'", key: "pointwalker_A" },
      { tex: "u, u'", key: "pointwalker_u" },
    ],
  },
});
