import { exhibitChecks } from "../check-types";
import cases from "./pistolshrimp.json";

const LEVEL = [
  { tex: "L", key: "pistolshrimp_L", unit: "dB" },
  { tex: "p", key: "pistolshrimp_p", unit: "Pa" },
];

export const CHECKS = exhibitChecks(cases, {
  radius: {
    tex: String.raw`\begin{gathered} R_m(P_a, \sigma) \\ P_a = 220\ \text{kPa}, \quad \sigma = 360\ \text{µs} \end{gathered}`,
    symbols: [
      { tex: "R_m", key: "pistolshrimp_Rm", unit: "m" },
      { tex: "P_a", key: "pistolshrimp_Pa", unit: "Pa" },
      { tex: String.raw`\sigma`, key: "pistolshrimp_sigma", unit: "s" },
    ],
  },
  drop: {
    tex: String.raw`P_a = \tfrac{1}{2}\,\rho\,v^2, \quad v = 25\ \text{m/s}`,
    symbols: [
      { tex: "P_a", key: "pistolshrimp_Pa", unit: "Pa" },
      { tex: String.raw`\rho`, key: "pistolshrimp_rho", unit: "kg/m³" },
      { tex: "v", key: "pistolshrimp_v", unit: "m/s" },
    ],
  },
  fall: {
    tex: String.raw`\begin{gathered} T = 0.9147\,R_m \sqrt{\frac{\rho}{P_0 - P_v}} \\ R_m = 3.6\ \text{mm} \end{gathered}`,
    symbols: [
      { tex: "T", key: "pistolshrimp_T", unit: "s" },
      { tex: "R_m", key: "pistolshrimp_Rm", unit: "m" },
      { tex: String.raw`\rho`, key: "pistolshrimp_rho", unit: "kg/m³" },
      { tex: "P_0", key: "pistolshrimp_P0", unit: "Pa" },
      { tex: "P_v", key: "pistolshrimp_Pv", unit: "Pa" },
    ],
  },
  near: {
    tex: String.raw`\begin{gathered} L = 20 \lg \frac{p}{1\ \text{µPa}} \\ p = 80\ \text{kPa} \end{gathered}`,
    symbols: LEVEL,
  },
  metre: {
    tex: String.raw`\begin{gathered} L = 20 \lg \frac{p}{1\ \text{µPa}} \\ p = 80\ \text{kPa} \cdot \frac{4\ \text{cm}}{100\ \text{cm}} \end{gathered}`,
    symbols: LEVEL,
  },
  deepest: {
    tex: String.raw`z = \frac{\tfrac{1}{2}\,\rho\,v^2 - (P_0 - P_v)}{\rho\,g}`,
    symbols: [
      { tex: "z", key: "pistolshrimp_z", unit: "m" },
      { tex: String.raw`\rho`, key: "pistolshrimp_rho", unit: "kg/m³" },
      { tex: "v", key: "pistolshrimp_v", unit: "m/s" },
      { tex: "P_0", key: "pistolshrimp_P0", unit: "Pa" },
      { tex: "P_v", key: "pistolshrimp_Pv", unit: "Pa" },
      { tex: "g", key: "pistolshrimp_g", unit: "m/s²" },
    ],
  },
});
