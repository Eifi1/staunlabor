import { exhibitChecks } from "../check-types";
import cases from "./lagrange.json";

export const CHECKS = exhibitChecks(cases, {
  webb: {
    tex: String.raw`\begin{aligned} &x^5 + (3 - \mu)\,x^4 + (3 - 2\mu)\,x^3 \\ &\quad - \mu x^2 - 2\mu x - \mu = 0 \\ &r = x R \end{aligned}`,
    symbols: [
      { tex: "x", key: "lagrange_x" },
      { tex: String.raw`\mu`, key: "lagrange_mu" },
      { tex: "r", key: "lagrange_r", unit: "km" },
      { tex: "R", key: "lagrange_R", unit: "km" },
    ],
  },
  moon: {
    tex: String.raw`\begin{aligned} &x^5 + (\mu - 3)\,x^4 + (3 - 2\mu)\,x^3 \\ &\quad - \mu x^2 + 2\mu x - \mu = 0 \\ &r = x R \end{aligned}`,
    symbols: [
      { tex: "x", key: "lagrange_x" },
      { tex: String.raw`\mu`, key: "lagrange_mu" },
      { tex: "r", key: "lagrange_r", unit: "km" },
      { tex: "R", key: "lagrange_R", unit: "km" },
    ],
  },
  growth: {
    tex: String.raw`\tau = \frac{T}{2\pi\sqrt{1 + 2\sqrt7}}`,
    symbols: [
      { tex: String.raw`\tau`, key: "lagrange_tau", unit: "d" },
      { tex: "T", key: "lagrange_T", unit: "d" },
    ],
  },
  far_side: {
    tex: String.raw`\tau = \frac{T}{2\pi\sqrt{\frac{21}{8}\,\mu}}`,
    symbols: [
      { tex: String.raw`\tau`, key: "lagrange_tau", unit: "d" },
      { tex: "T", key: "lagrange_T", unit: "d" },
      { tex: String.raw`\mu`, key: "lagrange_mu" },
    ],
  },
  trojans: {
    tex: String.raw`T_S = \frac{2\,T}{\sqrt{2 - \sqrt{27\kappa^2 - 23}}}`,
    symbols: [
      { tex: "T_S", key: "lagrange_TS", unit: "d" },
      { tex: "T", key: "lagrange_T", unit: "d" },
      { tex: String.raw`\kappa`, key: "lagrange_kappa" },
    ],
  },
  limit: {
    tex: String.raw`q = \frac{25 + 3\sqrt{69}}{2}`,
    symbols: [{ tex: "q", key: "lagrange_q" }],
  },
});
