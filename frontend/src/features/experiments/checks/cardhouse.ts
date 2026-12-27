import { exhibitChecks } from "../check-types";
import cases from "./cardhouse.json";

const THETA = { tex: String.raw`\theta`, key: "cardhouse_theta", unit: "°" };
const NEED = { tex: String.raw`\mu_{\text{n}}`, key: "cardhouse_need" };
const MU = { tex: String.raw`\mu`, key: "cardhouse_mu" };

export const CHECKS = exhibitChecks(cases, {
  ladder: {
    tex: String.raw`\mu_{\text{n}} = \tfrac12\tan\theta, \qquad \theta = 37^\circ`,
    symbols: [NEED, THETA],
  },
  ceiling: {
    tex: String.raw`\mu_{\text{n}} \to \tan\theta = \frac{1}{\tan(90^\circ - \theta)}`,
    symbols: [NEED, THETA],
  },
  count: {
    tex: String.raw`Z = \frac{n\,(3n + 1)}{2}, \qquad n = 4`,
    symbols: [
      { tex: "Z", key: "cardhouse_count" },
      { tex: "n", key: "cardhouse_storeys" },
    ],
  },
  second: {
    tex: String.raw`\begin{aligned} A &= 1\tfrac12\,G, \\ \mu_{\text{n}} &= \frac{G + A}{2G + A}\,\tan\theta = \tfrac57\tan\theta \end{aligned}`,
    symbols: [
      { tex: "A", key: "cardhouse_load", unit: "N" },
      { tex: "G", key: "cardhouse_weight", unit: "N" },
      NEED,
      THETA,
    ],
  },
  reach: {
    tex: String.raw`\frac{d}{L} = 2\sin\theta, \qquad \theta = 30^\circ`,
    symbols: [{ tex: "d", key: "cardhouse_gap", unit: "cm" }, { tex: "L", key: "cardhouse_long", unit: "cm" }, THETA],
  },
  tilt: {
    tex: String.raw`\tan\theta = \mu, \qquad \mu = 0.35`,
    symbols: [THETA, MU],
  },
});
