import { exhibitChecks } from "../check-types";
import cases from "./kochisland.json";

const EDGE = { tex: "U_n", key: "kochisland_U", unit: "mm" };
const SIDE = { tex: "s", key: "kochisland_s", unit: "mm" };
const STEPS = { tex: "n", key: "kochisland_n" };
const AREA = { tex: "A_n", key: "kochisland_A", unit: "mm²" };
const END = { tex: String.raw`A_\infty`, key: "kochisland_Ainf", unit: "mm²" };
const D = { tex: "D", key: "kochisland_D" };
const TOP = { tex: "a", key: "kochisland_a", unit: "°" };
const ATOM = { tex: "d", key: "kochisland_d", unit: "mm" };

export const CHECKS = exhibitChecks(cases, {
  edge: { tex: String.raw`U_n = 3\,s\left(\tfrac43\right)^n`, symbols: [EDGE, SIDE, STEPS] },
  area: {
    tex: String.raw`A_n = \frac{\sqrt3}{4}\,s^2\cdot\frac{8 - 3\left(\frac49\right)^n}{5}`,
    symbols: [AREA, SIDE, STEPS],
  },
  limit: { tex: String.raw`A_\infty = \frac{2\sqrt3}{5}\,s^2`, symbols: [END, SIDE] },
  dimension: { tex: String.raw`D = \frac{\ln 4}{\ln 3}`, symbols: [D] },
  bend: { tex: String.raw`D = \frac{\ln 4}{\ln\left(2 + 2\sin\frac a2\right)}`, symbols: [D, TOP] },
  atom: {
    tex: String.raw`\begin{aligned}n &= \left\lceil\frac{\ln(s/d)}{\ln 3}\right\rceil\\ U_n &= 3\,s\left(\tfrac43\right)^n\end{aligned}`,
    symbols: [STEPS, SIDE, ATOM, EDGE],
  },
});
