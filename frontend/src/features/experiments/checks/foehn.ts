import { exhibitChecks } from "../check-types";
import cases from "./foehn.json";

const T0 = { tex: "T_0", key: "foehn_T0", unit: "°C" };
const TL = { tex: "T_L", key: "foehn_TL", unit: "°C" };
const TK = { tex: "T_K", key: "foehn_TK", unit: "°C" };
const DT = { tex: String.raw`\Delta T`, key: "foehn_dT", unit: "K" };

export const CHECKS = exhibitChecks(cases, {
  aloft: {
    tex: String.raw`\begin{aligned} \Delta T &= T_L - T_0 \\ T_0 &= 15\ {}^\circ\text{C} \\ T_L &= 27\ {}^\circ\text{C} \end{aligned}`,
    symbols: [DT, T0, TL],
  },
  poisson: {
    tex: String.raw`\begin{aligned} T_L &= T_K\left(\frac{p_0}{p_K}\right)^{0.286} \\ \Delta T &= T_L - T_0 \end{aligned}`,
    symbols: [
      { ...TL, unit: "K" },
      { ...TK, unit: "K" },
      { tex: "p_0", key: "foehn_p0", unit: "Pa" },
      { tex: "p_K", key: "foehn_pK", unit: "Pa" },
      DT,
      { ...T0, unit: "K" },
    ],
  },
  kilometre: {
    tex: String.raw`\begin{aligned} \Delta T &= (\Gamma_d - \gamma)\,z_B \\ \Gamma_d &= 9.8\ \tfrac{\text{K}}{\text{km}} \\ z_B &= 1\ \text{km} \end{aligned}`,
    symbols: [
      DT,
      { tex: String.raw`\Gamma_d`, key: "foehn_Gd", unit: "K/km" },
      { tex: String.raw`\gamma`, key: "foehn_gamma", unit: "K/km" },
      { tex: "z_B", key: "foehn_zB", unit: "km" },
    ],
  },
  cloud: {
    tex: String.raw`\overline{\Gamma_w} = \frac{T_W - T_K}{z_K - z_W}`,
    symbols: [
      { tex: String.raw`\overline{\Gamma_w}`, key: "foehn_Gw", unit: "K/km" },
      { tex: "T_W", key: "foehn_TW", unit: "°C" },
      TK,
      { tex: "z_K", key: "foehn_zK", unit: "km" },
      { tex: "z_W", key: "foehn_zW", unit: "km" },
    ],
  },
  rain: {
    tex: String.raw`\begin{aligned} c_{pd}T_0 + L_v r_0 &= c_{pd}T_K + g z_K \\ &\quad + L_v r_K \\ \Delta T &= \frac{L_v\,(r_0 - r_K)}{c_{pd}} \end{aligned}`,
    symbols: [
      { tex: String.raw`c_{pd}`, key: "foehn_cpd", unit: "J/(kg·K)" },
      T0,
      TK,
      { tex: "L_v", key: "foehn_Lv", unit: "J/kg" },
      { tex: "r_0", key: "foehn_r0", unit: "kg/kg" },
      { tex: "r_K", key: "foehn_rK", unit: "kg/kg" },
      { tex: "g", key: "foehn_g", unit: "m/s²" },
      { tex: "z_K", key: "foehn_zK", unit: "m" },
      DT,
    ],
  },
  humidity: {
    tex: String.raw`\varphi_L = \frac{e_L}{e_s(T_L)}`,
    symbols: [
      { tex: String.raw`\varphi_L`, key: "foehn_phiL", unit: "%" },
      { tex: "e_L", key: "foehn_eL", unit: "Pa" },
      { tex: "e_s", key: "foehn_es", unit: "Pa" },
      TL,
    ],
  },
});
