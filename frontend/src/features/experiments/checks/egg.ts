import { exhibitChecks } from "../check-types";
import cases from "./egg.json";

export const CHECKS = exhibitChecks(cases, {
  formula: {
    tex: String.raw`\begin{gathered} t = \beta\,M^{2/3} \ln\!\left(0.76\,\frac{T_\text{egg} - T_\text{water}}{T_\text{yolk} - T_\text{water}}\right) \\ \beta = \frac{c\,\rho^{1/3}}{\kappa\,\pi^2\,(4\pi/3)^{2/3}} \end{gathered}`,
    symbols: [
      { tex: "t", key: "egg_t", unit: "s" },
      { tex: String.raw`\beta`, key: "egg_beta", unit: "s/g^(2/3)" },
      { tex: "M", key: "egg_M", unit: "g" },
      { tex: String.raw`T_\text{egg}`, key: "egg_Tegg", unit: "°C" },
      { tex: String.raw`T_\text{water}`, key: "egg_Twater", unit: "°C" },
      { tex: String.raw`T_\text{yolk}`, key: "egg_Tyolk", unit: "°C" },
      { tex: "c", key: "egg_c", unit: "J/(g·K)" },
      { tex: String.raw`\rho`, key: "egg_rho", unit: "g/cm³" },
      { tex: String.raw`\kappa`, key: "egg_kappa", unit: "W/(cm·K)" },
    ],
  },
  centre: {
    tex: String.raw`\begin{gathered} T(r,t) = T_\text{water} + (T_\text{egg} - T_\text{water})\,\frac{2a}{\pi r} \sum_{N=1}^{\infty} \frac{(-1)^{N-1}}{N} \sin\frac{N\pi r}{a}\,e^{-N^2\pi^2 t/\tau_0} \\ \tau_0 = \frac{c\,\rho\,a^2}{\kappa} \end{gathered}`,
    symbols: [
      { tex: "T(r,t)", key: "egg_T", unit: "°C" },
      { tex: String.raw`T_\text{egg}`, key: "egg_Tegg", unit: "°C" },
      { tex: String.raw`T_\text{water}`, key: "egg_Twater", unit: "°C" },
      { tex: "r", key: "egg_r", unit: "cm" },
      { tex: "a", key: "egg_a", unit: "cm" },
      { tex: "N", key: "egg_N" },
      { tex: "t", key: "egg_t", unit: "s" },
      { tex: String.raw`\tau_0`, key: "egg_tau0", unit: "s" },
      { tex: String.raw`c, \rho, \kappa`, key: "egg_props", unit: "J/(g·K), g/cm³, W/(cm·K)" },
    ],
  },
  scale: {
    tex: String.raw`\beta = \frac{c\,\rho^{1/3}}{\kappa\,\pi^2\,(4\pi/3)^{2/3}} = \frac{a^2}{\pi^2\,\alpha\,M^{2/3}}, \qquad \alpha = \frac{\kappa}{\rho\,c}`,
    symbols: [
      { tex: String.raw`\beta`, key: "egg_beta", unit: "s/g^(2/3)" },
      { tex: String.raw`c, \rho, \kappa`, key: "egg_props", unit: "J/(g·K), g/cm³, W/(cm·K)" },
      { tex: "a", key: "egg_a", unit: "cm" },
      { tex: String.raw`\alpha`, key: "egg_alpha", unit: "cm²/s" },
      { tex: "M", key: "egg_M", unit: "g" },
    ],
  },
  jungfraujoch: {
    tex: String.raw`\begin{gathered} P = P_b \left(\frac{T_b}{T_b + L_b\,(H - H_b)}\right)^{g_0' M_0/(R^* L_b)} \\ T = \frac{B}{A - \log_{10} p} - C \end{gathered}`,
    symbols: [
      { tex: "P", key: "egg_P", unit: "Pa" },
      { tex: "P_b", key: "egg_Pb", unit: "Pa" },
      { tex: "T_b", key: "egg_Tb", unit: "K" },
      { tex: "L_b", key: "egg_Lb", unit: "K/m" },
      { tex: "H, H_b", key: "egg_H", unit: "m" },
      { tex: String.raw`g_0', M_0, R^*`, key: "egg_g0M0R", unit: "m/s², kg/kmol, J/(kmol·K)" },
      { tex: "T", key: "egg_Tboil", unit: "°C" },
      { tex: "p", key: "egg_p", unit: "mmHg" },
      { tex: "A, B, C", key: "egg_ABC", unit: "–, °C, °C" },
    ],
  },
  noaa: {
    tex: String.raw`T(H) = \frac{B}{A - \log_{10} p(H)} - C, \qquad H = 10\,000\ \text{ft} = 3048\ \text{m}`,
    symbols: [
      { tex: "T", key: "egg_Tboil", unit: "°C" },
      { tex: "H", key: "egg_H", unit: "m" },
      { tex: "p", key: "egg_p", unit: "mmHg" },
      { tex: "A, B, C", key: "egg_ABC", unit: "–, °C, °C" },
    ],
  },
  hard: {
    tex: String.raw`t = \frac{\tau_0}{\pi^2} \ln\!\left(2\,\frac{T_\text{egg} - T_\text{water}}{T_\text{set} - T_\text{water}}\right), \qquad \tau_0 = \frac{c\,\rho\,a^2}{\kappa}`,
    symbols: [
      { tex: "t", key: "egg_t", unit: "s" },
      { tex: String.raw`\tau_0`, key: "egg_tau0", unit: "s" },
      { tex: String.raw`T_\text{egg}`, key: "egg_Tegg", unit: "°C" },
      { tex: String.raw`T_\text{water}`, key: "egg_Twater", unit: "°C" },
      { tex: String.raw`T_\text{set}`, key: "egg_Tset", unit: "°C" },
      { tex: "a", key: "egg_a", unit: "cm" },
      { tex: String.raw`c, \rho, \kappa`, key: "egg_props", unit: "J/(g·K), g/cm³, W/(cm·K)" },
    ],
  },
});
