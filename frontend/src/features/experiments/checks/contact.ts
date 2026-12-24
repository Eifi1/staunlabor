import { exhibitChecks } from "../check-types";
import cases from "./contact.json";

export const CHECKS = exhibitChecks(cases, {
  contact: {
    tex: String.raw`T_m = \frac{e_1 T_1 + e_2 T_2}{e_1 + e_2}, \qquad e = \sqrt{k\,\rho\,c}`,
    symbols: [
      { tex: "T_m", key: "contact_Tm", unit: "°C" },
      { tex: "T_1, T_2", key: "contact_T12", unit: "°C" },
      { tex: "e_1, e_2", key: "contact_e12", unit: "W·s½/(m²·K)" },
      { tex: "k", key: "contact_k", unit: "W/(m·K)" },
      { tex: String.raw`\rho`, key: "contact_rho", unit: "kg/m³" },
      { tex: "c", key: "contact_c", unit: "J/(kg·K)" },
    ],
  },
  aluminium: {
    tex: String.raw`e = \sqrt{\lambda\,\rho\,c_p}`,
    symbols: [
      { tex: "e", key: "contact_e", unit: "W·s½/(m²·K)" },
      { tex: String.raw`\lambda`, key: "contact_k", unit: "W/(m·K)" },
      { tex: String.raw`\rho`, key: "contact_rho", unit: "kg/m³" },
      { tex: "c_p", key: "contact_c", unit: "J/(kg·K)" },
    ],
  },
  plastic: {
    tex: String.raw`e = \sqrt{\lambda\,\rho\,c_p}`,
    symbols: [
      { tex: "e", key: "contact_e", unit: "W·s½/(m²·K)" },
      { tex: String.raw`\lambda`, key: "contact_k", unit: "W/(m·K)" },
      { tex: String.raw`\rho`, key: "contact_rho", unit: "kg/m³" },
      { tex: "c_p", key: "contact_c", unit: "J/(kg·K)" },
    ],
  },
  melted: {
    tex: String.raw`s = \frac{\bar q\,t_1}{\rho_E\,L}, \qquad \bar q = \frac{2}{\sqrt{\pi}}\,\frac{k\,(T_i - T_0)}{\sqrt{\alpha\,t_1}}`,
    symbols: [
      { tex: "s", key: "contact_s", unit: "m" },
      { tex: String.raw`\bar q`, key: "contact_qbar", unit: "W/m²" },
      { tex: "t_1", key: "contact_t", unit: "s" },
      { tex: String.raw`\rho_E`, key: "contact_rho_ice", unit: "kg/m³" },
      { tex: "L", key: "contact_L", unit: "J/kg" },
      { tex: "k", key: "contact_k", unit: "W/(m·K)" },
      { tex: "T_i", key: "contact_Ti", unit: "°C" },
      { tex: "T_0", key: "contact_T0", unit: "°C" },
      { tex: String.raw`\alpha`, key: "contact_alpha", unit: "m²/s" },
    ],
  },
  ratio: {
    tex: String.raw`\frac{t_2}{t_1} = \left(\frac{e_1}{e_2}\right)^2`,
    symbols: [
      { tex: "t_1, t_2", key: "contact_t12", unit: "s" },
      { tex: "e_1, e_2", key: "contact_e12", unit: "W·s½/(m²·K)" },
    ],
  },
  depth: {
    tex: String.raw`\delta \approx 2\sqrt{a\,t}`,
    symbols: [
      { tex: String.raw`\delta`, key: "contact_delta", unit: "m" },
      { tex: "a", key: "contact_alpha", unit: "m²/s" },
      { tex: "t", key: "contact_t", unit: "s" },
    ],
  },
});
