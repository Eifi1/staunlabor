import { exhibitChecks } from "../check-types";
import cases from "./crater.json";

export const CHECKS = exhibitChecks(cases, {
  arizona: {
    tex: String.raw`\begin{gathered} D_1 = 1.161\left(\frac{\rho}{\rho_\text{g}}\right)^{1/3} \\ {} \cdot \frac{L^{0.78}\,v^{0.44}}{g^{0.22}}\,(\sin\theta)^{1/3} \\[0.4em] D = 1.25\,D_1 \end{gathered}`,
    symbols: [
      { tex: "D", key: "crater_D", unit: "m" },
      { tex: "D_1", key: "crater_D1", unit: "m" },
      { tex: String.raw`\rho`, key: "crater_rho", unit: "kg/m³" },
      { tex: String.raw`\rho_\text{g}`, key: "crater_rhog", unit: "kg/m³" },
      { tex: "L", key: "crater_L", unit: "m" },
      { tex: "v", key: "crater_v", unit: "m/s" },
      { tex: "g", key: "crater_g", unit: "m/s²" },
      { tex: String.raw`\theta`, key: "crater_theta", unit: "°" },
    ],
  },
  ries: {
    tex: String.raw`\begin{gathered} D_1 = 1.161\left(\frac{\rho}{\rho_\text{g}}\right)^{1/3} \\ {} \cdot \frac{L^{0.78}\,v^{0.44}}{g^{0.22}}\,(\sin\theta)^{1/3} \\[0.4em] \frac{D}{\text{km}} = \frac{1.17}{3.2^{0.13}}\left(\frac{D_1}{\text{km}}\right)^{1.13} \end{gathered}`,
    symbols: [
      { tex: "D", key: "crater_D", unit: "m" },
      { tex: "D_1", key: "crater_D1", unit: "m" },
      { tex: String.raw`\rho`, key: "crater_rho", unit: "kg/m³" },
      { tex: String.raw`\rho_\text{g}`, key: "crater_rhog", unit: "kg/m³" },
      { tex: "L", key: "crater_L", unit: "m" },
      { tex: "v", key: "crater_v", unit: "m/s" },
      { tex: "g", key: "crater_g", unit: "m/s²" },
      { tex: String.raw`\theta`, key: "crater_theta", unit: "°" },
    ],
  },
  chicxulub: {
    tex: String.raw`\begin{gathered} D_1 = 1.161\left(\frac{\rho}{\rho_\text{g}}\right)^{1/3} \\ {} \cdot \frac{L^{0.78}\,v^{0.44}}{g^{0.22}}\,(\sin\theta)^{1/3} \\[0.4em] \frac{D}{\text{km}} = \frac{1.17}{3.2^{0.13}}\left(\frac{D_1}{\text{km}}\right)^{1.13} \end{gathered}`,
    symbols: [
      { tex: "D", key: "crater_D", unit: "m" },
      { tex: "D_1", key: "crater_D1", unit: "m" },
      { tex: String.raw`\rho`, key: "crater_rho", unit: "kg/m³" },
      { tex: String.raw`\rho_\text{g}`, key: "crater_rhog", unit: "kg/m³" },
      { tex: "L", key: "crater_L", unit: "m" },
      { tex: "v", key: "crater_v", unit: "m/s" },
      { tex: "g", key: "crater_g", unit: "m/s²" },
      { tex: String.raw`\theta`, key: "crater_theta", unit: "°" },
    ],
  },
  energy: {
    tex: String.raw`E = \frac{\pi}{12}\,\rho\,L^3\,v^2`,
    symbols: [
      { tex: "E", key: "crater_E", unit: "J" },
      { tex: String.raw`\rho`, key: "crater_rho", unit: "kg/m³" },
      { tex: "L", key: "crater_L", unit: "m" },
      { tex: "v", key: "crater_v", unit: "m/s" },
    ],
  },
  rare: {
    tex: String.raw`T = \frac{L_\text{km}^{\,2.354}}{1148 \cdot 1.6 \cdot 10^{-9}}`,
    symbols: [
      { tex: "T", key: "crater_T", unit: "a" },
      { tex: String.raw`L_\text{km}`, key: "crater_L", unit: "km" },
    ],
  },
  real: {
    tex: String.raw`\begin{gathered} D_1 = 1.161\left(\frac{\rho}{\rho_\text{g}}\right)^{1/3} \\ {} \cdot \frac{L^{0.78}\,v^{0.44}}{g^{0.22}}\,(\sin\theta)^{1/3} \\[0.4em] D = 1.25\,D_1 \end{gathered}`,
    symbols: [
      { tex: "D", key: "crater_D", unit: "m" },
      { tex: "D_1", key: "crater_D1", unit: "m" },
      { tex: String.raw`\rho`, key: "crater_rho", unit: "kg/m³" },
      { tex: String.raw`\rho_\text{g}`, key: "crater_rhog", unit: "kg/m³" },
      { tex: "L", key: "crater_L", unit: "m" },
      { tex: "v", key: "crater_v", unit: "m/s" },
      { tex: "g", key: "crater_g", unit: "m/s²" },
      { tex: String.raw`\theta`, key: "crater_theta", unit: "°" },
    ],
  },
});
