import { exhibitChecks } from "../check-types";
import cases from "./ice.json";

export const CHECKS = exhibitChecks(cases, {
  stefan: {
    tex: String.raw`H_I = \sqrt{\frac{2k_i\,\theta}{\rho_i L_i}}, \qquad a = \sqrt{\frac{2k_i}{\rho_i L_i}}, \qquad k_{pi} = 9.828\,e^{-0.0057\,T}`,
    symbols: [
      { tex: "H_I", key: "ice_H", unit: "mm" },
      { tex: "k_i, k_{pi}", key: "ice_k", unit: "W/(m·K)" },
      { tex: String.raw`\theta`, key: "ice_theta_d", unit: "°C·d" },
      { tex: String.raw`\rho_i`, key: "ice_rho", unit: "kg/m³" },
      { tex: "L_i", key: "ice_L_wd", unit: "W·d/kg" },
      { tex: "a", key: "ice_a", unit: "mm/√(°C·d)" },
      { tex: "T", key: "ice_TA", unit: "K" },
    ],
  },
  neumann: {
    tex: String.raw`s(t) = 2\lambda\sqrt{\alpha t}, \qquad \beta\lambda = \frac{e^{-\lambda^2}}{\sqrt{\pi}\,\operatorname{erf}\lambda}, \qquad \beta = \frac{L}{c\,(0\,^\circ\mathrm{C} - T_A)}, \qquad \alpha = \frac{k}{\rho\,c}`,
    symbols: [
      { tex: "s", key: "ice_s", unit: "m" },
      { tex: String.raw`\lambda`, key: "ice_lambda" },
      { tex: String.raw`\alpha`, key: "ice_alpha", unit: "m²/s" },
      { tex: "t", key: "ice_t", unit: "s" },
      { tex: String.raw`\beta`, key: "ice_beta" },
      { tex: "L", key: "ice_L", unit: "J/kg" },
      { tex: "c", key: "ice_c", unit: "J/(kg·K)" },
      { tex: "T_A", key: "ice_TA", unit: "°C" },
      { tex: "k", key: "ice_k", unit: "W/(m·K)" },
      { tex: String.raw`\rho`, key: "ice_rho", unit: "kg/m³" },
    ],
  },
  windy: {
    tex: String.raw`t_i = C\,\sqrt{\mathrm{AFDD}}, \qquad \mathrm{AFDD} = \sum (32 - T_a)`,
    symbols: [
      { tex: "t_i", key: "ice_ti", unit: "in" },
      { tex: "C", key: "ice_C", unit: "in/√(°F·d)" },
      { tex: String.raw`\mathrm{AFDD}`, key: "ice_afdd", unit: "°F·d" },
      { tex: "T_a", key: "ice_Ta", unit: "°F" },
    ],
  },
  air: {
    tex: String.raw`H_I = \sqrt{\left(\frac{k_i}{h_{ia}}\right)^2 + \frac{2k_i}{\rho_i L_i}\,\theta} - \frac{k_i}{h_{ia}}`,
    symbols: [
      { tex: "H_I", key: "ice_H", unit: "m" },
      { tex: "k_i", key: "ice_k", unit: "W/(m·K)" },
      { tex: "h_{ia}", key: "ice_hia", unit: "W/(m²·K)" },
      { tex: String.raw`\rho_i`, key: "ice_rho", unit: "kg/m³" },
      { tex: "L_i", key: "ice_L", unit: "J/kg" },
      { tex: String.raw`\theta`, key: "ice_theta_s", unit: "K·s" },
    ],
  },
  snow: {
    tex: String.raw`H_I = \sqrt{k_i^2 h_e^2 + \frac{2k_i}{\rho_i L_i}\,\theta} - k_i h_e, \qquad h_e = \frac{H_S}{k_s} + \frac{1}{h_{sa}}, \qquad k_s = 2.22362\,\rho_s^{1.885}`,
    symbols: [
      { tex: "H_I", key: "ice_H", unit: "m" },
      { tex: "k_i", key: "ice_k", unit: "W/(m·K)" },
      { tex: "h_e", key: "ice_he", unit: "m²·K/W" },
      { tex: "H_S", key: "ice_HS", unit: "m" },
      { tex: "k_s", key: "ice_ks", unit: "W/(m·K)" },
      { tex: "h_{sa}", key: "ice_hsa", unit: "W/(m²·K)" },
      { tex: String.raw`\rho_s`, key: "ice_rhos", unit: "Mg/m³" },
      { tex: String.raw`\rho_i`, key: "ice_rho", unit: "kg/m³" },
      { tex: "L_i", key: "ice_L", unit: "J/kg" },
      { tex: String.raw`\theta`, key: "ice_theta_s", unit: "K·s" },
    ],
  },
});
