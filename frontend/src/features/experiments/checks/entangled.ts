import { exhibitChecks } from "../check-types";
import cases from "./entangled.json";

export const CHECKS = exhibitChecks(cases, {
  plan: {
    tex: String.raw`w = \frac{3}{4}`,
    symbols: [{ tex: "w", key: "entangled_w" }],
  },
  pair: {
    tex: String.raw`w = \cos^2\frac{\pi}{8}`,
    symbols: [{ tex: "w", key: "entangled_w" }],
  },
  sum: {
    tex: String.raw`S = 8\left(w - \frac{1}{2}\right) = 2\sqrt{2}`,
    symbols: [
      { tex: "S", key: "entangled_S" },
      { tex: "w", key: "entangled_w" },
    ],
  },
  delft: {
    tex: String.raw`p = \sum_{j=196}^{245} \binom{245}{j} \left(\frac{3}{4}\right)^{j} \left(\frac{1}{4}\right)^{245-j}`,
    symbols: [
      { tex: "p", key: "entangled_p" },
      { tex: "j", key: "entangled_j" },
    ],
  },
  noise: {
    tex: String.raw`w = \frac{1}{2} + \frac{V}{2\sqrt{2}}, \qquad V = \frac{1}{\sqrt{2}}`,
    symbols: [
      { tex: "w", key: "entangled_w" },
      { tex: "V", key: "entangled_V" },
    ],
  },
  silent: {
    tex: String.raw`P = \frac{\cos^2(\alpha - \beta)}{2} + \frac{\sin^2(\alpha - \beta)}{2}`,
    symbols: [
      { tex: "P", key: "entangled_P" },
      { tex: String.raw`\alpha`, key: "entangled_a", unit: "rad" },
      { tex: String.raw`\beta`, key: "entangled_b", unit: "rad" },
    ],
  },
});
