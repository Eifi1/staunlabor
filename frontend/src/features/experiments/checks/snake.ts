import { exhibitChecks } from "../check-types";
import cases from "./snake.json";

export const CHECKS = exhibitChecks(cases, {
  landing: {
    tex: String.raw`\mu = \operatorname{E}[a] = \frac{1 + 2 + \dots + 6}{6} = 3.5, \qquad m(t+1) - m(t) \to \frac{1}{\mu} = \frac{2}{7}`,
    symbols: [
      { tex: String.raw`\mu`, key: "snake_mu" },
      { tex: "a", key: "snake_eyes" },
      { tex: "m(t)", key: "snake_renewal" },
      { tex: "t", key: "snake_die" },
    ],
  },
  cards: {
    tex: String.raw`P_{\text{miss}} = \frac{1}{10} \sum_{j=1}^{10} q_{52}(1, j) = 0.150944`,
    symbols: [
      { tex: String.raw`P_{\text{miss}}`, key: "snake_miss" },
      { tex: String.raw`q_{52}(1, j)`, key: "snake_q" },
      { tex: "j", key: "snake_start" },
    ],
  },
  rows: {
    tex: String.raw`\hat p = \frac{w}{R}, \quad \sigma_{\hat p} = \sqrt{\frac{p\,(1-p)}{R}}, \quad \lvert \hat p - p \rvert \le 3\,\sigma_{\hat p}`,
    symbols: [
      { tex: String.raw`\hat p`, key: "snake_share" },
      { tex: "w", key: "snake_together" },
      { tex: "R", key: "snake_rows" },
      { tex: "p", key: "snake_p" },
      { tex: String.raw`\sigma_{\hat p}`, key: "snake_error" },
    ],
  },
  rate: {
    tex: String.raw`\sum_{i=1}^{5} e^{i\,\alpha^-/2} = 6, \quad \sum_{i=1}^{5} e^{(i+1)\,\alpha^+/2} = 6, \quad \alpha^+ \le \alpha \le \alpha^-`,
    symbols: [
      { tex: String.raw`\alpha`, key: "snake_alpha" },
      { tex: String.raw`\alpha^\pm`, key: "snake_bounds" },
    ],
  },
});
