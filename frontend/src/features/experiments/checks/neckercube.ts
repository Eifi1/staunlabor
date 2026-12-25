import { exhibitChecks } from "../check-types";
import cases from "./neckercube.json";

export const CHECKS = exhibitChecks(cases, {
  still: {
    tex: String.raw`\begin{gathered} \sigma = 0 \ \Rightarrow\ N = 0 \\ \beta = 1.75, \quad \varphi = 0.25 \end{gathered}`,
    symbols: [
      { tex: "N", key: "neckercube_N" },
      { tex: String.raw`\sigma`, key: "neckercube_sigma" },
      { tex: String.raw`\beta`, key: "neckercube_beta" },
      { tex: String.raw`\varphi`, key: "neckercube_phi" },
    ],
  },
  shape: {
    tex: String.raw`\alpha = \frac{m^2}{s^2}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "neckercube_alpha" },
      { tex: "m", key: "neckercube_m", unit: "s" },
      { tex: "s", key: "neckercube_s", unit: "s" },
    ],
  },
  mean: {
    tex: String.raw`m = \frac{1}{N}\sum_{i=1}^{N} T_i`,
    symbols: [
      { tex: "m", key: "neckercube_m", unit: "s" },
      { tex: "N", key: "neckercube_waits" },
      { tex: "T_i", key: "neckercube_T", unit: "s" },
    ],
  },
  chance: {
    tex: String.raw`\frac{s}{m} = 1`,
    symbols: [
      { tex: "s", key: "neckercube_s", unit: "s" },
      { tex: "m", key: "neckercube_m", unit: "s" },
    ],
  },
  peak: {
    tex: String.raw`t_{\max} = (\alpha - 1)\,\theta = m - \frac{s^2}{m}`,
    symbols: [
      { tex: String.raw`t_{\max}`, key: "neckercube_tmax", unit: "s" },
      { tex: String.raw`\alpha`, key: "neckercube_alpha" },
      { tex: String.raw`\theta`, key: "neckercube_theta", unit: "s" },
      { tex: "m", key: "neckercube_m", unit: "s" },
      { tex: "s", key: "neckercube_s", unit: "s" },
    ],
  },
  twice: {
    tex: String.raw`\frac{m(\tau_a = 8\ \text{s})}{m(\tau_a = 4\ \text{s})} = 2`,
    symbols: [
      { tex: "m", key: "neckercube_own", unit: "s" },
      { tex: String.raw`\tau_a`, key: "neckercube_ta", unit: "s" },
    ],
  },
});
