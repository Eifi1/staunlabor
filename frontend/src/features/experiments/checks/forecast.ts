import { exhibitChecks } from "../check-types";
import cases from "./forecast.json";

const TAU = { tex: String.raw`\tau`, key: "forecast_tau", unit: "d" };
const LAMBDA = { tex: String.raw`\lambda`, key: "forecast_lambda", unit: "1/(5 d)" };
const SIGMA = { tex: String.raw`\sigma`, key: "forecast_sigma" };
const F = { tex: "F", key: "forecast_f" };

export const CHECKS = exhibitChecks(cases, {
  doubling: {
    tex: String.raw`\begin{aligned} \tau &= \frac{\ln 2}{\lambda} \\ &= 0.42 \cdot 5\ \text{d} \end{aligned}`,
    symbols: [TAU, LAMBDA],
  },
  harder: {
    tex: String.raw`\tau = 1.5\ \text{d}, \quad F = 10`,
    symbols: [TAU, F],
  },
  usual: {
    tex: String.raw`\sigma = 3.6, \quad F = 8`,
    symbols: [SIGMA, F],
  },
  balance: {
    tex: String.raw`\sigma = \sqrt{\bar X\,(F - \bar X)}, \quad F = 10`,
    symbols: [SIGMA, { tex: String.raw`\bar X`, key: "forecast_mean" }, F],
  },
  share: {
    tex: String.raw`p = \frac{n}{50} = \frac{30}{50}`,
    symbols: [
      { tex: "p", key: "forecast_p" },
      { tex: "n", key: "forecast_n" },
    ],
  },
  seventy: {
    tex: String.raw`p_{\text{came}} = p_{\text{said}}`,
    symbols: [
      { tex: String.raw`p_{\text{came}}`, key: "forecast_came" },
      { tex: String.raw`p_{\text{said}}`, key: "forecast_said" },
    ],
  },
});
