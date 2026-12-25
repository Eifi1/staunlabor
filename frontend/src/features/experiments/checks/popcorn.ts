import { exhibitChecks } from "../check-types";
import cases from "./popcorn.json";

const T = { tex: "T", key: "popcorn_T", unit: "°C" };
const POP = String.raw`a(m)\,p_\text{s}(T) &= p_0 + \Delta p \\ \Delta p &= 8.8\ \text{bar}`;
const OUTSIDE = { tex: "p_0", key: "popcorn_p0", unit: "Pa" };
const HOLDS = { tex: String.raw`\Delta p`, key: "popcorn_dp", unit: "Pa" };
const ACTIVITY = { tex: "a", key: "popcorn_a" };
const WATER = { tex: "m", key: "popcorn_m", unit: "g" };
const FREE = { tex: String.raw`p_\text{s}`, key: "popcorn_ps", unit: "Pa" };

export const CHECKS = exhibitChecks(cases, {
  free: {
    tex: String.raw`p_\text{s}(180\ °\text{C}) = 1.0021\ \text{MPa}`,
    symbols: [FREE],
  },
  bound: {
    tex: String.raw`\begin{aligned} p &= a(m)\,p_\text{s}(T) \\ a(2.83\ \text{g}) &= 0.36 \end{aligned}`,
    symbols: [{ tex: "p", key: "popcorn_p", unit: "Pa" }, ACTIVITY, WATER, FREE, T],
  },
  middle: {
    tex: String.raw`\begin{aligned} ${POP} \\ m &= 0.812 \cdot 14.8\ \text{g} \end{aligned}`,
    symbols: [ACTIVITY, WATER, FREE, T, OUTSIDE, HOLDS],
  },
  dry: {
    tex: String.raw`\begin{aligned} ${POP} \\ m &= 0.812 \cdot 11.4\ \text{g} \end{aligned}`,
    symbols: [ACTIVITY, WATER, FREE, T, OUTSIDE, HOLDS],
  },
  steam: {
    tex: String.raw`\begin{aligned} \frac{V}{V_0} &= \left(\frac{p_0 + \Delta p}{p_0}\right)^{1/\gamma} \\ \gamma &= 1.3 \end{aligned}`,
    symbols: [
      { tex: "V", key: "popcorn_V", unit: "mL" },
      { tex: "V_0", key: "popcorn_V0", unit: "mL" },
      OUTSIDE,
      HOLDS,
      { tex: String.raw`\gamma`, key: "popcorn_gamma" },
    ],
  },
  water: {
    tex: String.raw`\begin{aligned} \frac{V_\text{W}}{V_0} &= \frac{m}{100\ \text{g}} \cdot \frac{R\,T}{M\,p_0\,v_0} \\ T &= 373.15\ \text{K} \end{aligned}`,
    symbols: [
      { tex: String.raw`V_\text{W}`, key: "popcorn_VW", unit: "mL" },
      { tex: "V_0", key: "popcorn_V0", unit: "mL" },
      WATER,
      { tex: "R", key: "popcorn_R", unit: "J/(mol·K)" },
      { tex: "T", key: "popcorn_T", unit: "K" },
      { tex: "M", key: "popcorn_M", unit: "kg/mol" },
      OUTSIDE,
      { tex: "v_0", key: "popcorn_v0", unit: "m³/kg" },
    ],
  },
});
