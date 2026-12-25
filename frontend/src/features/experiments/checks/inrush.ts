import { exhibitChecks } from "../check-types";
import cases from "./inrush.json";

export const CHECKS = exhibitChecks(cases, {
  cold: {
    tex: String.raw`\frac{R}{R_0} = \left(\frac{T}{T_0}\right)^{1.214} = \frac{144\ \Omega}{9.5\ \Omega}`,
    symbols: [
      { tex: "R", key: "inrush_R", unit: "Ω" },
      { tex: "R_0", key: "inrush_R0", unit: "Ω" },
      { tex: "T", key: "inrush_T", unit: "K" },
      { tex: "T_0", key: "inrush_T0", unit: "K" },
    ],
  },
  burns: {
    tex: String.raw`\frac{V^2}{R} = \sigma\,\varepsilon\,\delta A\,T^4`,
    symbols: [
      { tex: "V", key: "inrush_V", unit: "V" },
      { tex: "R", key: "inrush_R", unit: "Ω" },
      { tex: String.raw`\sigma`, key: "inrush_sigma", unit: "W/(m²·K⁴)" },
      { tex: String.raw`\varepsilon`, key: "inrush_epsilon" },
      { tex: String.raw`\delta`, key: "inrush_delta" },
      { tex: "A", key: "inrush_A", unit: "m²" },
      { tex: "T", key: "inrush_T", unit: "K" },
    ],
  },
  lit: {
    tex: String.raw`t_{90} = 0.13\ \mathrm{s}`,
    symbols: [{ tex: "t_{90}", key: "inrush_t90", unit: "s" }],
  },
  lit_large: {
    tex: String.raw`t_{90} = 0.67\ \mathrm{s}`,
    symbols: [{ tex: "t_{90}", key: "inrush_t90", unit: "s" }],
  },
  service: {
    tex: String.raw`1 - \frac{d}{w} = 0.25, \qquad d = 0.99`,
    symbols: [
      { tex: "d", key: "inrush_d" },
      { tex: "w", key: "inrush_w" },
    ],
  },
  spot: {
    tex: String.raw`\frac{r^{1.214}}{d^2} = d\,r^{4 + 1.0748}, \qquad d = 0.9`,
    symbols: [
      { tex: "r", key: "inrush_r" },
      { tex: "d", key: "inrush_d" },
    ],
  },
});
