import { exhibitChecks } from "../check-types";
import cases from "./twist.json";

export const CHECKS = exhibitChecks(cases, {
  quarter: {
    tex: String.raw`\begin{aligned} \cos\theta &= \sqrt{\beta^2 + 1} - \beta \\ \beta &= \frac{|\varrho|}{19} = 0.00717 \end{aligned}`,
    symbols: [
      { tex: String.raw`\theta`, key: "twist_theta", unit: "°" },
      { tex: String.raw`\beta`, key: "twist_beta" },
      { tex: String.raw`|\varrho|`, key: "twist_rho" },
    ],
  },
  turns: {
    tex: String.raw`n = 19\,\sin\theta = 19 \cdot 0.1194`,
    symbols: [
      { tex: "n", key: "twist_n" },
      { tex: String.raw`\theta`, key: "twist_theta", unit: "°" },
    ],
  },
  work: {
    tex: String.raw`\begin{aligned} W &= |\varrho|\,\frac{L^2}{I_1}\,\cos\theta \\ &= 0.1363 \cdot \frac{125.7^2}{20} \cdot 0.993 \end{aligned}`,
    symbols: [
      { tex: "W", key: "twist_W", unit: "J" },
      { tex: String.raw`|\varrho|`, key: "twist_rho" },
      { tex: "L", key: "twist_L", unit: "kg·m²/s" },
      { tex: "I_1", key: "twist_I1", unit: "kg·m²" },
      { tex: String.raw`\theta`, key: "twist_theta", unit: "°" },
    ],
  },
  cost: {
    tex: String.raw`m = 1.5 - 0.1907\,\sin\theta`,
    symbols: [
      { tex: "m", key: "twist_m" },
      { tex: String.raw`\theta`, key: "twist_theta", unit: "°" },
    ],
  },
  double: {
    tex: String.raw`\theta = 2\,\frac{I_\text{A}}{I_1}\,\alpha = 2 \cdot \frac{2}{20} \cdot 90°`,
    symbols: [
      { tex: String.raw`\theta`, key: "twist_theta", unit: "°" },
      { tex: String.raw`I_\text{A}`, key: "twist_IA", unit: "kg·m²" },
      { tex: "I_1", key: "twist_I1", unit: "kg·m²" },
      { tex: String.raw`\alpha`, key: "twist_alpha", unit: "°" },
    ],
  },
  divers: {
    tex: String.raw`\theta = \frac{5° + 10.8°}{2} \pm 2.9°`,
    symbols: [{ tex: String.raw`\theta`, key: "twist_theta", unit: "°" }],
  },
});
