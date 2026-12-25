import { exhibitChecks } from "../check-types";
import cases from "./front.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  froude: {
    tex: String.raw`\begin{gathered} U = \tfrac{1}{2}\,C, \qquad C = \sqrt{2Hg\,\frac{\rho_k - \rho_w}{\rho_k + \rho_w}} \\ \rho = \frac{p}{R\,T} \end{gathered}`,
    symbols: [
      { tex: "U", key: "front_U", unit: "m/s" },
      { tex: "C", key: "front_C", unit: "m/s" },
      { tex: "H", key: "front_H", unit: "m" },
      G,
      { tex: String.raw`\rho_k, \rho_w`, key: "front_rho", unit: "kg/m³" },
      { tex: "p", key: "front_p", unit: "Pa" },
      { tex: "R", key: "front_R", unit: "J/(kg·K)" },
      { tex: "T", key: "front_T", unit: "K" },
    ],
  },
  minute: {
    tex: String.raw`x = \tfrac{1}{2}\,C\,t, \qquad C = \sqrt{2Hg\,\frac{\rho_k - \rho_w}{\rho_k + \rho_w}}`,
    symbols: [
      { tex: "x", key: "front_x", unit: "m" },
      { tex: "C", key: "front_C", unit: "m/s" },
      { tex: "t", key: "front_t", unit: "s" },
      { tex: "H", key: "front_H", unit: "m" },
      G,
      { tex: String.raw`\rho_k, \rho_w`, key: "front_rho", unit: "kg/m³" },
    ],
  },
  lapse: {
    tex: String.raw`\Gamma_d = -\frac{dT}{dz} = \frac{g}{c_p}`,
    symbols: [
      { tex: String.raw`\Gamma_d`, key: "front_Gamma_d", unit: "K/km" },
      G,
      { tex: "c_p", key: "front_cp", unit: "J/(kg·K)" },
    ],
  },
  espy: {
    tex: String.raw`h_\text{LCL} = \frac{T - T_d}{\Gamma_d - \Gamma_\text{dew}} = 125\,(T - T_d)`,
    symbols: [
      { tex: String.raw`h_\text{LCL}`, key: "front_h", unit: "m" },
      { tex: "T", key: "front_Tair", unit: "°C" },
      { tex: "T_d", key: "front_Td", unit: "°C" },
      { tex: String.raw`\Gamma_d`, key: "front_Gamma_d", unit: "K/km" },
      { tex: String.raw`\Gamma_\text{dew}`, key: "front_Gamma_dew", unit: "K/km" },
    ],
  },
  lawrence: {
    tex: String.raw`\begin{gathered} \gamma = \ln\frac{\text{RH}}{100} + \frac{b\,T}{c + T}, \qquad T_d = \frac{c\,\gamma}{b - \gamma} \\ h_\text{LCL} = \frac{T - T_d}{\Gamma_d - \Gamma_\text{dew}} \end{gathered}`,
    symbols: [
      { tex: "RH", key: "front_RH", unit: "%" },
      { tex: String.raw`\gamma`, key: "front_gamma" },
      { tex: "b, c", key: "front_bc", unit: "–, °C" },
      { tex: "T", key: "front_Tair", unit: "°C" },
      { tex: "T_d", key: "front_Td", unit: "°C" },
      { tex: String.raw`h_\text{LCL}`, key: "front_h", unit: "m" },
      { tex: String.raw`\Gamma_d`, key: "front_Gamma_d", unit: "K/km" },
      { tex: String.raw`\Gamma_\text{dew}`, key: "front_Gamma_dew", unit: "K/km" },
    ],
  },
});
