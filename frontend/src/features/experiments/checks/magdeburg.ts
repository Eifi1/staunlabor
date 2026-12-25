import { exhibitChecks } from "../check-types";
import cases from "./magdeburg.json";

export const CHECKS = exhibitChecks(cases, {
  full_vacuum: {
    tex: String.raw`F = P_0\,\pi r^2, \qquad P_0 = 101\,325\ \text{Pa}, \quad r = 0.25\ \text{m}`,
    symbols: [
      { tex: "F", key: "magdeburg_F", unit: "N" },
      { tex: "P_0", key: "magdeburg_P0", unit: "Pa" },
      { tex: "r", key: "magdeburg_r", unit: "m" },
    ],
  },
  forty_two: {
    tex: String.raw`F = (p_0 - p)\,\pi r^2, \qquad p_0 = 0.1\ \text{MPa}, \quad p = 0, \quad r = 0.21\ \text{m}`,
    symbols: [
      { tex: "F", key: "magdeburg_F", unit: "N" },
      { tex: "p_0", key: "magdeburg_p0", unit: "Pa" },
      { tex: "p", key: "magdeburg_p", unit: "Pa" },
      { tex: "r", key: "magdeburg_r", unit: "m" },
    ],
  },
  boyle: {
    tex: String.raw`p_1 V_1 = p_2 V_2 \ \Rightarrow\ p_n = p_0\left(\frac{V}{V + v}\right)^{n}, \qquad V = 65.45\ \text{L}, \quad v = 2\ \text{L}, \quad n = 77`,
    symbols: [
      { tex: "p_n", key: "magdeburg_pn", unit: "Pa" },
      { tex: "p_0", key: "magdeburg_p0", unit: "Pa" },
      { tex: "V", key: "magdeburg_V", unit: "L" },
      { tex: "v", key: "magdeburg_v", unit: "L" },
      { tex: "n", key: "magdeburg_n" },
    ],
  },
  end_pressure: {
    tex: String.raw`p^* = p_0\,\frac{d}{d + v}, \qquad p_0 = 101\,325\ \text{Pa}, \quad d = 0.02\ \text{L}, \quad v = 2\ \text{L}`,
    symbols: [
      { tex: "p^*", key: "magdeburg_pstar", unit: "Pa" },
      { tex: "p_0", key: "magdeburg_p0", unit: "Pa" },
      { tex: "d", key: "magdeburg_d", unit: "L" },
      { tex: "v", key: "magdeburg_v", unit: "L" },
    ],
  },
  one_team: {
    tex: String.raw`S = N\,F_H, \qquad N = 8, \quad F_H = 180\ \text{lbf} = 180 \cdot 0.45359237\ \text{kg} \cdot 9.80665\ \text{m/s}^2`,
    symbols: [
      { tex: "S", key: "magdeburg_S", unit: "N" },
      { tex: "N", key: "magdeburg_N" },
      { tex: "F_H", key: "magdeburg_FH", unit: "N" },
    ],
  },
  saentis: {
    tex: String.raw`P = P_b\left(\frac{T_b}{T_b + L\,H}\right)^{g_0 M/(R^* L)}, \qquad H = 2502\ \text{m}`,
    symbols: [
      { tex: "P", key: "magdeburg_P", unit: "Pa" },
      { tex: "P_b", key: "magdeburg_Pb", unit: "Pa" },
      { tex: "T_b", key: "magdeburg_Tb", unit: "K" },
      { tex: "L", key: "magdeburg_L", unit: "K/m" },
      { tex: "H", key: "magdeburg_H", unit: "m" },
      { tex: "g_0", key: "magdeburg_g0", unit: "m/s²" },
      { tex: "M", key: "magdeburg_M", unit: "kg/kmol" },
      { tex: "R^*", key: "magdeburg_Rstar", unit: "J/(kmol·K)" },
    ],
  },
});
