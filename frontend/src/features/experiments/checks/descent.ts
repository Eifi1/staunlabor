import { exhibitChecks } from "../check-types";
import cases from "./descent.json";

export const CHECKS = exhibitChecks(cases, {
  limit: {
    tex: String.raw`\eta_{\max} = \frac{2}{\lambda} = \frac{2}{10}`,
    symbols: [
      { tex: String.raw`\eta_{\max}`, key: "descent_etamax" },
      { tex: String.raw`\lambda`, key: "descent_lambda" },
    ],
  },
  heavy: {
    tex: String.raw`\eta_{\max} = \frac{2 + 2\beta}{\lambda} = \frac{2 + 1.8}{10}`,
    symbols: [
      { tex: String.raw`\eta_{\max}`, key: "descent_etamax" },
      { tex: String.raw`\beta`, key: "descent_beta" },
      { tex: String.raw`\lambda`, key: "descent_lambda" },
    ],
  },
  best: {
    tex: String.raw`q = \frac{\kappa - 1}{\kappa + 1} = \frac{9}{11}, \qquad \kappa = \frac{\lambda_{\max}}{\lambda_{\min}}`,
    symbols: [
      { tex: "q", key: "descent_q" },
      { tex: String.raw`\kappa`, key: "descent_kappa" },
      { tex: String.raw`\lambda_{\max}, \lambda_{\min}`, key: "descent_lambdas" },
    ],
  },
  line: {
    tex: String.raw`b = \frac{N\sum h_i m_i - \sum h_i \sum m_i}{N\sum h_i^2 - \left(\sum h_i\right)^2} = 61.272\ \tfrac{\text{kg}}{\text{m}}`,
    symbols: [
      { tex: "b", key: "descent_b", unit: "kg/m" },
      { tex: "h_i", key: "descent_h", unit: "m" },
      { tex: "m_i", key: "descent_m", unit: "kg" },
      { tex: "N", key: "descent_N" },
    ],
  },
  left: {
    tex: String.raw`E = \frac{N - 2}{2N}\,s^2 = \frac{13}{30} \cdot 0.5762\ \text{kg}^2`,
    symbols: [
      { tex: "E", key: "descent_E", unit: "kg²" },
      { tex: "s^2", key: "descent_s", unit: "kg²" },
      { tex: "N", key: "descent_N" },
    ],
  },
  ten: {
    tex: String.raw`|x_{10}| = |x_0|\,(1 - \eta\lambda)^{10} = 3.5 \cdot 0.95^{10}`,
    symbols: [
      { tex: "x_{10}, x_0", key: "descent_x" },
      { tex: String.raw`\eta`, key: "descent_eta" },
      { tex: String.raw`\lambda`, key: "descent_lambda" },
    ],
  },
});
