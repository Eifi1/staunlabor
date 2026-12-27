import { exhibitChecks } from "../check-types";
import cases from "./origami.json";

const XI = { tex: String.raw`\xi`, key: "origami_xi" };
const ALPHA = { tex: String.raw`\alpha`, key: "origami_alpha", unit: "°" };
const THETA = { tex: String.raw`\theta`, key: "origami_theta", unit: "°" };
const A = { tex: "a", key: "origami_a", unit: "mm" };
const ZETA = { tex: String.raw`\zeta`, key: "origami_zeta" };

export const CHECKS = exhibitChecks(cases, {
  angle: {
    tex: String.raw`\begin{gathered} \tan\tfrac{\beta}{2} = \cos\alpha\,\tan\tfrac{\theta}{2} \\ \tfrac{\theta}{2} + \tfrac{\beta}{2} = 90^\circ \end{gathered}`,
    symbols: [THETA, { tex: String.raw`\beta`, key: "origami_beta", unit: "°" }, ALPHA],
  },
  length: {
    tex: String.raw`\begin{gathered} \zeta = \frac{\cos\alpha}{\sqrt{1 - \xi^2}} \\ \xi = \sin\alpha\,\sin\tfrac{\theta}{2} \end{gathered}`,
    symbols: [ZETA, XI, ALPHA, THETA],
  },
  height: {
    tex: String.raw`h = a\,\zeta\,\tan\alpha\,\cos\tfrac{\theta}{2}`,
    symbols: [{ tex: "h", key: "origami_h", unit: "mm" }, A, ZETA, ALPHA, THETA],
  },
  widening: {
    tex: String.raw`q = \frac{1}{\xi^2} - 1`,
    symbols: [{ tex: "q", key: "origami_q" }, XI],
  },
  closed: {
    tex: String.raw`\zeta = \cos\alpha`,
    symbols: [ZETA, ALPHA],
  },
  smaller: {
    tex: String.raw`n = \frac{L\,W}{(L\cos\alpha + b)\,a\sin\alpha}`,
    symbols: [
      { tex: "n", key: "origami_n" },
      { tex: "L", key: "origami_L", unit: "mm" },
      { tex: "W", key: "origami_W", unit: "mm" },
      ALPHA,
      { tex: "b", key: "origami_b", unit: "mm" },
      A,
    ],
  },
});
