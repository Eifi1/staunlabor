import { exhibitChecks } from "../check-types";
import cases from "./towershape.json";

export const CHECKS = exhibitChecks(cases, {
  scale: {
    tex: String.raw`M = \frac{2\,p}{\gamma^2}\,f`,
    symbols: [
      { tex: "M", key: "towershape_M", unit: "N·m" },
      { tex: "p", key: "towershape_p", unit: "Pa" },
      { tex: String.raw`\gamma`, key: "towershape_gamma", unit: "1/m" },
      { tex: "f", key: "towershape_f", unit: "m" },
    ],
  },
  meeting: {
    tex: String.raw`\bar{h} = \frac{M}{F} = \frac{1}{\gamma}`,
    symbols: [
      { tex: String.raw`\bar{h}`, key: "towershape_centre", unit: "m" },
      { tex: "M", key: "towershape_M", unit: "N·m" },
      { tex: "F", key: "towershape_F", unit: "N" },
      { tex: String.raw`\gamma`, key: "towershape_gamma", unit: "1/m" },
    ],
  },
  fit: {
    tex: String.raw`\gamma = \frac{\ln(f_1/f_0)}{H}`,
    symbols: [
      { tex: String.raw`\gamma`, key: "towershape_gamma", unit: "1/m" },
      { tex: "f_1", key: "towershape_f1", unit: "m" },
      { tex: "f_0", key: "towershape_f0", unit: "m" },
      { tex: "H", key: "towershape_H", unit: "m" },
    ],
  },
  panels: {
    tex: String.raw`2\,f_1 = 2\,f_0 + 2\sum_{i=1}^{29} \frac{h_i}{\tan\alpha_i}`,
    symbols: [
      { tex: "f_1", key: "towershape_f1", unit: "m" },
      { tex: "f_0", key: "towershape_f0", unit: "m" },
      { tex: "h_i", key: "towershape_hi", unit: "m" },
      { tex: String.raw`\alpha_i`, key: "towershape_alphai", unit: "°" },
    ],
  },
  straight: {
    tex: String.raw`\begin{aligned} \frac{M}{F} &= \frac{H}{3}\cdot\frac{2 f_0 + f_1}{f_0 + f_1} \\ \frac{M}{F}\cdot\frac{f^{\prime}}{f_1} &= \frac{M}{F}\cdot\frac{f_1 - f_0}{H\,f_1} \end{aligned}`,
    symbols: [
      { tex: "M", key: "towershape_M", unit: "N·m" },
      { tex: "F", key: "towershape_F", unit: "N" },
      { tex: "H", key: "towershape_H", unit: "m" },
      { tex: "f_0", key: "towershape_f0", unit: "m" },
      { tex: "f_1", key: "towershape_f1", unit: "m" },
      { tex: String.raw`f^{\prime}`, key: "towershape_slope" },
    ],
  },
  growing: {
    tex: String.raw`\begin{aligned} F &= \int_0^H 2\,f\,p\,\mathrm{d}x \\ p &= \Bigl(400 - 200\,\frac{x}{H}\Bigr)\,g \end{aligned}`,
    symbols: [
      { tex: "F", key: "towershape_F", unit: "N" },
      { tex: "f", key: "towershape_f", unit: "m" },
      { tex: "p", key: "towershape_p", unit: "Pa" },
      { tex: "x", key: "towershape_x", unit: "m" },
      { tex: "H", key: "towershape_H", unit: "m" },
      { tex: "g", key: "towershape_g", unit: "m/s²" },
    ],
  },
});
