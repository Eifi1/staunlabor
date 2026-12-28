import { exhibitChecks } from "../check-types";
import cases from "./leaningcoin.json";

const G = { tex: "g", key: "leaningcoin_g", unit: "m/s²" };
const RADIUS = { tex: "a", key: "leaningcoin_a", unit: "m" };
const SHAPE = { tex: "k", key: "leaningcoin_k" };
const SPIN = { tex: String.raw`\omega`, key: "leaningcoin_omega", unit: "rad/s" };
const LEAN = { tex: String.raw`\theta`, key: "leaningcoin_theta", unit: "rad" };
const MIDDLE = { tex: "b", key: "leaningcoin_b", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  upright: {
    tex: String.raw`\begin{gathered}v = \sqrt{\frac{g\,a}{2(2k+1)}} \\ = \sqrt{\frac{9.81\cdot 0.015725}{3}}\ \text{m/s}\end{gathered}`,
    symbols: [{ tex: "v", key: "leaningcoin_v0", unit: "m/s" }, G, RADIUS, SHAPE],
  },
  swing: {
    tex: String.raw`T = 2\pi\sqrt{\frac{k+1}{2(2k+1)\,\omega^2 - g/a}}`,
    symbols: [{ tex: "T", key: "leaningcoin_T", unit: "s" }, SHAPE, SPIN, G, RADIUS],
  },
  circle: {
    tex: String.raw`\frac{v^2}{b^2} = \frac{g\,\tan\theta}{k\,a\,\sin\theta + (2k+1)\,b}`,
    symbols: [{ tex: "v", key: "leaningcoin_v", unit: "m/s" }, MIDDLE, G, LEAN, SHAPE, RADIUS],
  },
  limit: {
    tex: String.raw`\begin{gathered}\tan\alpha = \frac{\sqrt{39 + 18\sqrt5}}{3} \\ \alpha = 71.4^\circ\end{gathered}`,
    symbols: [{ tex: String.raw`\alpha`, key: "leaningcoin_alpha", unit: "°" }],
  },
  rail: {
    tex: String.raw`(k+1)\,\ddot\theta = \frac{g}{a}\,\sin\theta`,
    symbols: [SHAPE, LEAN, G, RADIUS],
  },
});
