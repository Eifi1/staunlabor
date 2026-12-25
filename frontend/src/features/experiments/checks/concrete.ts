import { exhibitChecks } from "../check-types";
import cases from "./concrete.json";

export const CHECKS = exhibitChecks(cases, {
  most: {
    tex: String.raw`\alpha_u = \frac{1.031\,w}{0.194 + w}`,
    symbols: [
      { tex: String.raw`\alpha_u`, key: "concrete_alpha_u" },
      { tex: "w", key: "concrete_w", unit: "kg/kg" },
    ],
  },
  water: {
    tex: String.raw`W = 0.23\,C\,\alpha_u\,e^{-(\tau/t)^{\beta}}`,
    symbols: [
      { tex: "W", key: "concrete_Ws", unit: "kg" },
      { tex: "C", key: "concrete_C", unit: "kg/m³" },
      { tex: String.raw`\alpha_u`, key: "concrete_alpha_u" },
      { tex: String.raw`\tau`, key: "concrete_tau", unit: "h" },
      { tex: "t", key: "concrete_t", unit: "h" },
      { tex: String.raw`\beta`, key: "concrete_beta" },
    ],
  },
  week: {
    tex: String.raw`v = \frac{f_7}{f_{28}}`,
    symbols: [
      { tex: "v", key: "concrete_v" },
      { tex: "f_7", key: "concrete_f7", unit: "MPa" },
      { tex: "f_{28}", key: "concrete_f28", unit: "MPa" },
    ],
  },
  cold: {
    tex: String.raw`r = \exp\left[\frac{E}{R}\left(\frac{1}{T_r} - \frac{1}{T}\right)\right]`,
    symbols: [
      { tex: "r", key: "concrete_r" },
      { tex: "E", key: "concrete_E", unit: "J/mol" },
      { tex: "R", key: "concrete_R", unit: "J/(mol·K)" },
      { tex: "T_r", key: "concrete_Tr", unit: "K" },
      { tex: "T", key: "concrete_T", unit: "K" },
    ],
  },
  sealed: {
    tex: String.raw`\Delta T = \frac{H\,C\,\alpha_u}{\rho\,c}`,
    symbols: [
      { tex: String.raw`\Delta T`, key: "concrete_dT", unit: "K" },
      { tex: "H", key: "concrete_H", unit: "J/kg" },
      { tex: "C", key: "concrete_C", unit: "kg/m³" },
      { tex: String.raw`\alpha_u`, key: "concrete_alpha_u" },
      { tex: String.raw`\rho`, key: "concrete_rho", unit: "kg/m³" },
      { tex: "c", key: "concrete_c", unit: "J/(kg·K)" },
    ],
  },
  middle: {
    tex: String.raw`\Delta T = T_{\max} - T_a`,
    symbols: [
      { tex: String.raw`\Delta T`, key: "concrete_dT", unit: "K" },
      { tex: String.raw`T_{\max}`, key: "concrete_Tm", unit: "°C" },
      { tex: "T_a", key: "concrete_Ta", unit: "°C" },
    ],
  },
});
