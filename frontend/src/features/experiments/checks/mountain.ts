import { exhibitChecks } from "../check-types";
import cases from "./mountain.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  dry: {
    tex: String.raw`\Gamma_d = -\frac{\mathrm{d}T}{\mathrm{d}z} = \frac{g}{c_{pd}}, \qquad g = 9.8067\ \mathrm{m/s^2}, \quad c_{pd} = 1003.5\ \mathrm{J/(kg\,K)}`,
    symbols: [
      { tex: String.raw`\Gamma_d`, key: "mountain_Gd", unit: "K/m" },
      { tex: "T", key: "mountain_T", unit: "K" },
      { tex: "z", key: "mountain_z", unit: "m" },
      G,
      { tex: String.raw`c_{pd}`, key: "mountain_cpd", unit: "J/(kg·K)" },
    ],
  },
  moist: {
    tex: String.raw`\Gamma_w = g\,\frac{1 + \dfrac{H_v\,r}{R_{sd}\,T}}{c_{pd} + \dfrac{H_v^2\,r}{R_{sw}\,T^2}}, \quad r = \frac{\varepsilon\,e_s}{p - e_s}, \quad e_s = 6.1094\ \mathrm{hPa}\cdot\exp\frac{17.625\,\vartheta}{\vartheta + 243.04}`,
    symbols: [
      { tex: String.raw`\Gamma_w`, key: "mountain_Gw", unit: "K/m" },
      G,
      { tex: "H_v", key: "mountain_Hv", unit: "J/kg" },
      { tex: "r", key: "mountain_r", unit: "kg/kg" },
      { tex: String.raw`R_{sd}`, key: "mountain_Rsd", unit: "J/(kg·K)" },
      { tex: String.raw`R_{sw}`, key: "mountain_Rsw", unit: "J/(kg·K)" },
      { tex: "T", key: "mountain_T", unit: "K" },
      { tex: String.raw`c_{pd}`, key: "mountain_cpd", unit: "J/(kg·K)" },
      { tex: String.raw`\varepsilon`, key: "mountain_eps" },
      { tex: "e_s", key: "mountain_es", unit: "hPa" },
      { tex: "p", key: "mountain_p", unit: "hPa" },
      { tex: String.raw`\vartheta`, key: "mountain_theta", unit: "°C" },
    ],
  },
  cloud_base: {
    tex: String.raw`h = 125\ \tfrac{\mathrm{m}}{\mathrm{K}}\cdot(T - T_d), \qquad \gamma = \ln\frac{RH}{100} + \frac{b\,T}{c + T}, \quad T_d = \frac{c\,\gamma}{b - \gamma}`,
    symbols: [
      { tex: "h", key: "mountain_h", unit: "m" },
      { tex: "T", key: "mountain_Tg", unit: "°C" },
      { tex: "T_d", key: "mountain_Td", unit: "°C" },
      { tex: "RH", key: "mountain_RH", unit: "%" },
      { tex: String.raw`\gamma`, key: "mountain_gamma" },
      { tex: "b, c", key: "mountain_bc" },
    ],
  },
  foehn: {
    tex: String.raw`c_{pd}\,T_0 + g\,z_0 + H_v\,r_0 = c_{pd}\,T_K + g\,z_K + H_v\,r_s(T_K, p_K), \qquad \Delta T = \frac{H_v\,(r_0 - r_s)}{c_{pd}}`,
    symbols: [
      { tex: "T_0", key: "mountain_T0", unit: "°C" },
      { tex: "z_0", key: "mountain_z0", unit: "m" },
      { tex: "r_0", key: "mountain_r0", unit: "kg/kg" },
      { tex: "T_K", key: "mountain_TK", unit: "°C" },
      { tex: "z_K", key: "mountain_zK", unit: "m" },
      { tex: "p_K", key: "mountain_pK", unit: "Pa" },
      { tex: "r_s", key: "mountain_rs", unit: "kg/kg" },
      { tex: String.raw`\Delta T`, key: "mountain_dT", unit: "K" },
      { tex: "H_v", key: "mountain_Hv", unit: "J/kg" },
      { tex: String.raw`c_{pd}`, key: "mountain_cpd", unit: "J/(kg·K)" },
      G,
    ],
  },
  pressure: {
    tex: String.raw`P = P_b\,\Bigl(\frac{T_b}{T_b + L_b\,H}\Bigr)^{g_0' M_0/(R^* L_b)}`,
    symbols: [
      { tex: "P", key: "mountain_P", unit: "Pa" },
      { tex: "P_b", key: "mountain_Pb", unit: "Pa" },
      { tex: "T_b", key: "mountain_Tb", unit: "K" },
      { tex: "L_b", key: "mountain_Lb", unit: "K/m" },
      { tex: "H", key: "mountain_H", unit: "m" },
      { tex: "g_0'", key: "mountain_g0", unit: "m/s²" },
      { tex: "M_0", key: "mountain_M0", unit: "kg/kmol" },
      { tex: "R^*", key: "mountain_Rstar", unit: "J/(kmol·K)" },
    ],
  },
  alps: {
    tex: String.raw`\Delta T = T_Z - T_S = 9.8 - (-0.7) = 10.5\ \mathrm{K}, \qquad \Delta T_{\mathrm{ISA}} = 6.5\ \tfrac{\mathrm{K}}{\mathrm{km}}\cdot\Delta h`,
    symbols: [
      { tex: String.raw`\Delta T`, key: "mountain_dTm", unit: "K" },
      { tex: "T_Z", key: "mountain_Tz", unit: "°C" },
      { tex: "T_S", key: "mountain_Ts", unit: "°C" },
      { tex: String.raw`\Delta T_{\mathrm{ISA}}`, key: "mountain_dTisa", unit: "K" },
      { tex: String.raw`\Delta h`, key: "mountain_dh", unit: "km" },
    ],
  },
});
