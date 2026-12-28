import { exhibitChecks } from "../check-types";
import cases from "./glassmaking.json";

const eta = { tex: String.raw`\eta`, key: "glassmaking_eta", unit: "Pa·s" };
const vft = [
  eta,
  { tex: "T", key: "glassmaking_T", unit: "°C" },
  { tex: "A", key: "glassmaking_A" },
  { tex: "B", key: "glassmaking_B", unit: "°C" },
  { tex: "T_0", key: "glassmaking_T0", unit: "°C" },
];

export const CHECKS = exhibitChecks(cases, {
  soda_hot: { tex: String.raw`\log_{10} \eta = A + \frac{B}{T - T_0}`, symbols: vft },
  soda_cool: { tex: String.raw`\log_{10} \eta = A + \frac{B}{T - T_0}`, symbols: vft },
  bottle: { tex: String.raw`T = T_0 + \frac{B}{\log_{10} \eta - A}`, symbols: vft },
  quartz: {
    tex: String.raw`\log_{10} \eta = -8.60 + \frac{E}{R\,T_K \ln 10}`,
    symbols: [
      eta,
      { tex: "E", key: "glassmaking_E", unit: "J/mol" },
      { tex: "R", key: "glassmaking_R", unit: "J/(mol·K)" },
      { tex: "T_K", key: "glassmaking_TK", unit: "K" },
    ],
  },
  bridges: {
    tex: String.raw`f = \frac{n + c}{2\,s}`,
    symbols: [
      { tex: "f", key: "glassmaking_f" },
      { tex: "n", key: "glassmaking_n", unit: "mol%" },
      { tex: "c", key: "glassmaking_c", unit: "mol%" },
      { tex: "s", key: "glassmaking_s", unit: "mol%" },
    ],
  },
  sinks: {
    tex: String.raw`\begin{gathered} h = H\,\frac{\ln(1 + K)}{K} \\ K = \frac{\rho\,g\,H\,t}{3\,\eta} \end{gathered}`,
    symbols: [
      { tex: "h", key: "glassmaking_h", unit: "m" },
      { tex: "H", key: "glassmaking_H", unit: "m" },
      { tex: "K", key: "glassmaking_K" },
      { tex: String.raw`\rho`, key: "glassmaking_rho", unit: "kg/m³" },
      { tex: "g", key: "glassmaking_g", unit: "m/s²" },
      { tex: "t", key: "glassmaking_t", unit: "s" },
      eta,
    ],
  },
});
