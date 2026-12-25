import { exhibitChecks } from "../check-types";
import cases from "./climbingrope.json";

const F = { tex: "F", key: "climbingrope_F", unit: "N" };
const m = { tex: "m", key: "climbingrope_m", unit: "kg" };
const g = { tex: "g", key: "climbingrope_g", unit: "m/s²" };
const M = { tex: "M", key: "climbingrope_M", unit: "N" };
const L = { tex: "L", key: "climbingrope_L", unit: "m" };
const h = { tex: "h", key: "climbingrope_h", unit: "m" };
const x = { tex: "x", key: "climbingrope_x", unit: "m" };

const pull = String.raw`\begin{aligned} F &= mg \\ &\quad + \sqrt{(mg)^2 + 2\,mg\,M\,\tfrac{h}{L}} \end{aligned}`;

export const CHECKS = exhibitChecks(cases, {
  generic: {
    tex: String.raw`mg\,(h + x) = \frac{1}{2}\,\frac{M}{L}\,x^2`,
    symbols: [m, g, h, x, M, L],
  },
  same: { tex: pull, symbols: [F, m, g, M, h, L] },
  zero: {
    tex: String.raw`\begin{aligned} h &= 0 \\ F &= mg + \sqrt{(mg)^2} = 2\,mg \end{aligned}`,
    symbols: [h, F, m, g],
  },
  quarter: {
    tex: String.raw`F \approx \sqrt{2\,mg\,M\,\frac{h}{L}}`,
    symbols: [F, m, g, M, h, L],
  },
  static: {
    tex: String.raw`\begin{aligned} M &= \frac{100\,\text{kg} \cdot g}{0.025} \\ F &= mg \\ &\quad + \sqrt{(mg)^2 + 2\,mg\,M\,\tfrac{h}{L}} \end{aligned}`,
    symbols: [M, g, F, m, h, L],
  },
  braking: {
    tex: String.raw`m\,\ddot{x} = mg - \frac{M}{L}\,x`,
    symbols: [m, x, g, M, L],
  },
});
