import { exhibitChecks } from "../check-types";
import cases from "./roast.json";

const RISE = [
  { tex: String.raw`\Delta T`, key: "roast_dT", unit: "K" },
  { tex: "T_{max}", key: "roast_Tmax", unit: "°F" },
  { tex: "T_{out}", key: "roast_Tout", unit: "°F" },
];
/** A rise in degrees Fahrenheit, as ThermoWorks' table has it, in kelvin. */
const rise = (peak: string) =>
  String.raw`\begin{gathered} \Delta T = \frac{T_{max} - T_{out}}{1.8} \\ T_{max} = ${peak}\ ^\circ\text{F} \\ T_{out} = 140\ ^\circ\text{F} \end{gathered}`;

export const CHECKS = exhibitChecks(cases, {
  diffusivity: {
    tex: String.raw`\alpha = 1.33 \cdot 10^{-7}\ \text{m}^2/\text{s}`,
    symbols: [{ tex: String.raw`\alpha`, key: "roast_alpha", unit: "m²/s" }],
  },
  ball: {
    tex: String.raw`\begin{gathered} T = T_1 + 2\,(T_0 - T_1)\,S \\ S = \sum_{N=1}^{\infty} (-1)^{N-1}\,e^{-N^2 \pi^2 t/\tau_0} \\ T_0 = 5\ ^\circ\text{C}, \quad T_1 = 80\ ^\circ\text{C} \\ t = 0.1\,\tau_0 \end{gathered}`,
    symbols: [
      { tex: "T", key: "roast_T", unit: "°C" },
      { tex: "T_0", key: "roast_T0", unit: "°C" },
      { tex: "T_1", key: "roast_T1", unit: "°C" },
      { tex: "S", key: "roast_S" },
      { tex: "N", key: "roast_N" },
      { tex: "t", key: "roast_t", unit: "s" },
      { tex: String.raw`\tau_0`, key: "roast_tau0", unit: "s" },
    ],
  },
  evaporation: {
    tex: String.raw`\begin{gathered} \gamma = \frac{c_p\,P}{\varepsilon\,\lambda} \\ \gamma = 67\ \text{Pa/K} \quad (z = 0) \end{gathered}`,
    symbols: [
      { tex: String.raw`\gamma`, key: "roast_gamma", unit: "Pa/K" },
      { tex: "c_p", key: "roast_cp", unit: "J/(kg·K)" },
      { tex: "P", key: "roast_P", unit: "Pa" },
      { tex: String.raw`\varepsilon`, key: "roast_eps" },
      { tex: String.raw`\lambda`, key: "roast_lambda", unit: "J/kg" },
      { tex: "z", key: "roast_z", unit: "m" },
    ],
  },
  cool_oven: { tex: rise("148.4"), symbols: RISE },
  hot_oven: { tex: rise("153.2"), symbols: RISE },
  loin: { tex: rise("155.5"), symbols: RISE },
});
