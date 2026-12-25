import { exhibitChecks } from "../check-types";
import cases from "./hammerthrow.json";

const F = { tex: "F", key: "hammerthrow_F", unit: "N" };
const M_BALL = { tex: "m", key: "hammerthrow_m", unit: "kg" };
const M_THROWER = { tex: "M", key: "hammerthrow_M", unit: "kg" };
const V = { tex: "v", key: "hammerthrow_v", unit: "m/s" };
const R = { tex: "r", key: "hammerthrow_r", unit: "m" };
const G = { tex: "g", key: "hammerthrow_g", unit: "m/s²" };

export const CHECKS = exhibitChecks(cases, {
  flight: {
    tex: String.raw`\begin{gathered} L = \frac{v^2\cos\varphi}{g}\,(\sin\varphi + q) \\ q = \sqrt{\sin^2\varphi + \frac{2 g h}{v^2}} \\ v = 28\ \text{m/s}, \quad \varphi = 42^\circ \\ h = 1.7\ \text{m} \end{gathered}`,
    symbols: [
      { tex: "L", key: "hammerthrow_L", unit: "m" },
      V,
      { tex: String.raw`\varphi`, key: "hammerthrow_phi", unit: "°" },
      { tex: "h", key: "hammerthrow_h", unit: "m" },
      { tex: "q", key: "hammerthrow_q" },
      G,
    ],
  },
  men: {
    tex: String.raw`\begin{gathered} F = \frac{m\,v^2}{r} \\ m = 7.26\ \text{kg}, \quad v = 23.7\ \text{m/s} \\ r = 1.7\ \text{m} \end{gathered}`,
    symbols: [F, M_BALL, V, R],
  },
  women: {
    tex: String.raw`\begin{gathered} F = \frac{m\,v^2}{r} \\ m = 4\ \text{kg}, \quad v = 24.1\ \text{m/s} \\ r = 1.7\ \text{m} \end{gathered}`,
    symbols: [F, M_BALL, V, R],
  },
  time: {
    tex: String.raw`\begin{gathered} T = \frac{2 \cdot 4 \cdot 2\pi r}{v_0 + v} \\ r = 1.7\ \text{m}, \quad v_0 = 14\ \text{m/s} \\ v = 24.4\ \text{m/s} \end{gathered}`,
    symbols: [{ tex: "T", key: "hammerthrow_T", unit: "s" }, R, { tex: "v_0", key: "hammerthrow_v0", unit: "m/s" }, V],
  },
  centre: {
    tex: String.raw`\begin{gathered} b = \frac{F}{M\,\omega^2} \\ F = \frac{m\,v^2}{r}, \quad \omega = \frac{v}{r} \\ m = 7.26\ \text{kg}, \quad M = 110\ \text{kg} \\ v = 28\ \text{m/s}, \quad r = 1.7\ \text{m} \end{gathered}`,
    symbols: [
      { tex: "b", key: "hammerthrow_b", unit: "m" },
      F,
      M_THROWER,
      { tex: String.raw`\omega`, key: "hammerthrow_omega", unit: "rad/s" },
      M_BALL,
      V,
      R,
    ],
  },
  standing: {
    tex: String.raw`\begin{gathered} \tan\alpha = \frac{F}{M\,g} \\ F = \frac{m\,v^2}{r} = 3348\ \text{N} \\ M = 110\ \text{kg} \end{gathered}`,
    symbols: [{ tex: String.raw`\alpha`, key: "hammerthrow_alpha", unit: "°" }, F, M_THROWER, G, M_BALL, V, R],
  },
});
