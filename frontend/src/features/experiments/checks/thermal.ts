import { exhibitChecks } from "../check-types";
import cases from "./thermal.json";

export const CHECKS = exhibitChecks(cases, {
  sigma: {
    tex: String.raw`M^\circ = \sigma\,T^4, \qquad \sigma = \frac{2\pi^5 k^4}{15\,c^2 h^3}`,
    symbols: [
      { tex: String.raw`M^\circ`, key: "thermal_M", unit: "W/m²" },
      { tex: String.raw`\sigma`, key: "thermal_sigma", unit: "W/(m²·K⁴)" },
      { tex: "T", key: "thermal_T", unit: "K" },
      { tex: "h, c, k", key: "thermal_hck" },
    ],
  },
  wien: {
    tex: String.raw`\begin{gathered} \lambda_\text{peak} = \frac{b}{T}, \qquad b = \frac{h c}{k\,x} \\ x = 5\,(1 - e^{-x}) \end{gathered}`,
    symbols: [
      { tex: String.raw`\lambda_\text{peak}`, key: "thermal_lambda_peak", unit: "m" },
      { tex: "b", key: "thermal_b", unit: "m·K" },
      { tex: "T", key: "thermal_T", unit: "K" },
      { tex: "x", key: "thermal_x" },
      { tex: "h, c, k", key: "thermal_hck" },
    ],
  },
  median: {
    tex: String.raw`\begin{gathered} \frac{\pi}{\sigma T^4} \int_0^{\lambda_{50}} B_\lambda\,d\lambda = \frac{1}{2} \\ \lambda_{50} = \frac{4107\ \mu\text{m·K}}{T} \end{gathered}`,
    symbols: [
      { tex: String.raw`\lambda_{50}`, key: "thermal_lambda_50", unit: "µm" },
      { tex: String.raw`B_\lambda`, key: "thermal_B", unit: "W/(m²·sr·m)" },
      { tex: String.raw`\sigma`, key: "thermal_sigma", unit: "W/(m²·K⁴)" },
      { tex: "T", key: "thermal_T", unit: "K" },
    ],
  },
  band: {
    tex: String.raw`\begin{gathered} \eta = \frac{\pi}{\sigma T^4} \int_{8\,\mu\text{m}}^{14\,\mu\text{m}} B_\lambda\,d\lambda \\ B_\lambda = \frac{2 h c^2}{\lambda^5}\,\frac{1}{e^{h c/(\lambda k T)} - 1} \end{gathered}`,
    symbols: [
      { tex: String.raw`\eta`, key: "thermal_eta" },
      { tex: String.raw`B_\lambda`, key: "thermal_B", unit: "W/(m²·sr·m)" },
      { tex: String.raw`\lambda`, key: "thermal_lambda", unit: "m" },
      { tex: "T", key: "thermal_T", unit: "K" },
      { tex: "h, c, k", key: "thermal_hck" },
    ],
  },
  polished: {
    tex: String.raw`\begin{gathered} L = \varepsilon\,L_B(T) + (1 - \varepsilon)\,L_B(T_R) \\ L_B(T_S) = L \end{gathered}`,
    symbols: [
      { tex: "L", key: "thermal_L", unit: "W/(m²·sr)" },
      { tex: "L_B", key: "thermal_LB", unit: "W/(m²·sr)" },
      { tex: String.raw`\varepsilon`, key: "thermal_eps" },
      { tex: "T", key: "thermal_T_cup", unit: "K" },
      { tex: "T_R", key: "thermal_TR", unit: "K" },
      { tex: "T_S", key: "thermal_TS", unit: "°C" },
    ],
  },
  mirror: {
    tex: String.raw`\begin{aligned} L &= \varepsilon\,L_B(T) + (1 - \varepsilon)\,L_H \\ L_H &= \varepsilon_H\,L_B(T_H) \\ &\quad + (1 - \varepsilon_H)\,L_B(T_R) \\ L_B(T_S) &= L \end{aligned}`,
    symbols: [
      { tex: "L", key: "thermal_L", unit: "W/(m²·sr)" },
      { tex: "L_B", key: "thermal_LB", unit: "W/(m²·sr)" },
      { tex: "L_H", key: "thermal_LH", unit: "W/(m²·sr)" },
      { tex: String.raw`\varepsilon`, key: "thermal_eps" },
      { tex: String.raw`\varepsilon_H`, key: "thermal_epsH" },
      { tex: "T_H", key: "thermal_TH", unit: "K" },
      { tex: "T_R", key: "thermal_TR", unit: "K" },
      { tex: "T_S", key: "thermal_TS", unit: "°C" },
    ],
  },
});
