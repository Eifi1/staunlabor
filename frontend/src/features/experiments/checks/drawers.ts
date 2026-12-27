import { exhibitChecks } from "../check-types";
import cases from "./drawers.json";

const GRAVITY = { tex: "g", key: "drawers_g", unit: "m/s²" };
const CHILD = { tex: "c", key: "drawers_c", unit: "kg" };
const REACH = { tex: "x", key: "drawers_x", unit: "m" };
const MORE = { tex: "a", key: "drawers_a", unit: "m" };
const DEPTH = { tex: "D", key: "drawers_D", unit: "m" };
const COUNT = { tex: "n", key: "drawers_n" };
const OPEN = { tex: "k", key: "drawers_k" };
const LEFT = { tex: "M", key: "drawers_M", unit: "N·m" };

export const CHECKS = exhibitChecks(cases, {
  climbs: {
    tex: String.raw`M_K = g\,c\,(1.08\,x + a)`,
    symbols: [{ tex: "M_K", key: "drawers_MK", unit: "N·m" }, GRAVITY, CHILD, REACH, MORE],
  },
  fills: {
    tex: String.raw`V = \frac{w}{\varrho}`,
    symbols: [
      { tex: "V", key: "drawers_V", unit: "L" },
      { tex: "w", key: "drawers_w", unit: "kg" },
      { tex: String.raw`\varrho`, key: "drawers_rho", unit: "kg/L" },
    ],
  },
  centre: {
    tex: String.raw`s = \frac{\sum_i m_i\,s_i}{\sum_i m_i}`,
    symbols: [
      { tex: "s", key: "drawers_s", unit: "m" },
      { tex: "m_i", key: "drawers_mi", unit: "kg" },
      { tex: "s_i", key: "drawers_si", unit: "m" },
    ],
  },
  half: {
    tex: String.raw`k^* = \frac{n\,D}{2\,x}`,
    symbols: [{ tex: "k^*", key: "drawers_kstar" }, COUNT, DEPTH, REACH],
  },
  child: {
    tex: String.raw`c = \frac{M}{g\,(1.08\,x + a)}`,
    symbols: [CHILD, LEFT, GRAVITY, REACH, MORE],
  },
  strap: {
    tex: String.raw`\begin{aligned} F\,h = g\,\bigl(&k\,m\,(x - \tfrac12 D) \\ &+ c\,(1.08\,x + a) \\ &- \tfrac12\,B\,D\bigr) \end{aligned}`,
    symbols: [
      { tex: "F", key: "drawers_F", unit: "N" },
      { tex: "h", key: "drawers_h", unit: "m" },
      GRAVITY,
      OPEN,
      { tex: "m", key: "drawers_m", unit: "kg" },
      REACH,
      DEPTH,
      CHILD,
      MORE,
      { tex: "B", key: "drawers_B", unit: "kg" },
    ],
  },
});
