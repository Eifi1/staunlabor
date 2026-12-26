import { exhibitChecks } from "../check-types";
import cases from "./bicyclepump.json";

const P = { tex: "p", key: "bicyclepump_p", unit: "Pa" };
const P0 = { tex: "p_0", key: "bicyclepump_p0", unit: "Pa" };
const V0 = { tex: "V_0", key: "bicyclepump_V0", unit: "m³" };

export const CHECKS = exhibitChecks(cases, {
  sixth: {
    tex: String.raw`T = T_0 \left(\frac{p}{p_0}\right)^{2/7}`,
    symbols: [{ tex: "T", key: "bicyclepump_T", unit: "K" }, { tex: "T_0", key: "bicyclepump_T0", unit: "K" }, P, P0],
  },
  strokes: {
    tex: String.raw`N = \frac{(p - p_0)\, V}{p_0 V_0}`,
    symbols: [{ tex: "N", key: "bicyclepump_N" }, P, P0, { tex: "V", key: "bicyclepump_V", unit: "m³" }, V0],
  },
  kept: {
    tex: String.raw`p_\text{max} = p_0 \left(\frac{p}{p_0}\right)^{7/5}`,
    symbols: [{ tex: String.raw`p_\text{max}`, key: "bicyclepump_pmax", unit: "Pa" }, P, P0],
  },
  work: {
    tex: String.raw`\begin{aligned} W &= p_0 V_0 \left[\tfrac{7}{2}\left(\tfrac{p}{p_0}\right)^{2/7} - \tfrac{5}{2}\right] \\ &\quad - p_0 V_0 \end{aligned}`,
    symbols: [{ tex: "W", key: "bicyclepump_W", unit: "J" }, P, P0, V0],
  },
  push: {
    tex: String.raw`F = (p - p_0)\,\frac{\pi d^2}{4}`,
    symbols: [{ tex: "F", key: "bicyclepump_F", unit: "N" }, P, P0, { tex: "d", key: "bicyclepump_d", unit: "m" }],
  },
});
