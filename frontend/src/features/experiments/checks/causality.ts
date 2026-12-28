import { exhibitChecks } from "../check-types";
import cases from "./causality.json";

const P = { tex: "P", key: "causality_P" };
const g = { tex: "g", key: "causality_g" };
const a = { tex: "a", key: "causality_a" };
const t = { tex: "t", key: "causality_t", unit: "ms" };
const tau = { tex: String.raw`\tau`, key: "causality_tau", unit: "ms" };
/** A film straight on: the angle's part is naught. */
const STRAIGHT = {
  tex: String.raw`P = g + \frac{1-g}{1+e^{-(a-t/\tau)}}`,
  symbols: [P, g, a, t, tau],
};

export const CHECKS = exhibitChecks(cases, {
  direct: STRAIGHT,
  tenth: STRAIGHT,
  used: STRAIGHT,
  others: {
    tex: String.raw`\bar P = \frac{1}{49} \sum_{t,\,\theta} P(t, \theta)`,
    symbols: [
      { tex: String.raw`\bar P`, key: "causality_mean" },
      { tex: String.raw`P(t, \theta)`, key: "causality_film" },
    ],
  },
  limit: {
    tex: String.raw`\tfrac{1}{2} = g + \frac{1-g}{1+e^{-(a-t^*/\tau)}}`,
    symbols: [{ tex: "t^*", key: "causality_limit", unit: "ms" }, g, a, tau],
  },
  bend: {
    tex: String.raw`\begin{gathered} \frac{\Delta p}{p} = \sqrt{x^2 + y^2} \\ x = \cos\theta - 1 \\ y = \sin\theta \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta p`, key: "causality_dp" },
      { tex: "p", key: "causality_p" },
      { tex: "x,\\ y", key: "causality_xy" },
      { tex: String.raw`\theta`, key: "causality_theta", unit: "°" },
    ],
  },
  coin: {
    tex: String.raw`\begin{gathered} G = \frac{n + 1}{2^n} \\ n = 7 \end{gathered}`,
    symbols: [
      { tex: "G", key: "causality_coin" },
      { tex: "n", key: "causality_tosses" },
    ],
  },
});
