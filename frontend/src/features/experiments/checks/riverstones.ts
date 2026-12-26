import { exhibitChecks } from "../check-types";
import cases from "./riverstones.json";

const WIDTH = { tex: "D", key: "riverstones_D" };
const FALL = { tex: "w", key: "riverstones_w" };
const LEFT = { tex: "V / V_0", key: "riverstones_left" };
const PLACE = { tex: "x", key: "riverstones_x" };

export const CHECKS = exhibitChecks(cases, {
  largest: {
    tex: String.raw`D_\text{max} = \frac{2 \cdot 0.03}{1.65 \cdot 0.047}`,
    symbols: [{ tex: String.raw`D_\text{max}`, key: "riverstones_Dmax" }],
  },
  fall: {
    tex: String.raw`w = \frac{16.17\, D^2}{1.8 \cdot 10^{-5} + \sqrt{12.1275\, D^3}}`,
    symbols: [FALL, WIDTH],
  },
  first_km: {
    tex: String.raw`1 - \frac{V}{V_0} \approx 0.1`,
    symbols: [LEFT],
  },
  ball: { tex: String.raw`\frac{V}{V_0} = \frac{\pi}{6}`, symbols: [LEFT] },
  end: {
    tex: String.raw`\begin{aligned} x_1 &= \frac{\ln (6 / \pi)}{3 \cdot 0.01} \\ x &= \frac{\ln \tfrac{773.7}{200} - 0.01\, x_1}{\tfrac{1}{35} - 0.01} \end{aligned}`,
    symbols: [PLACE, { tex: "x_1", key: "riverstones_x1" }],
  },
  sand: {
    tex: String.raw`x = 35 \ln \frac{9.81 \cdot 2 \cdot 0.03}{w^2}`,
    symbols: [PLACE, FALL],
  },
});
