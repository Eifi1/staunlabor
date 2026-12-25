import { exhibitChecks } from "../check-types";
import cases from "./bakingpowder.json";

const AMOUNT = { tex: "n", key: "bakingpowder_n", unit: "mol" };
const MASS = { tex: "m", key: "bakingpowder_m", unit: "g" };
const SHARE = { tex: "w", key: "bakingpowder_w" };
const SODA = { tex: "M", key: "bakingpowder_M", unit: "g/mol" };
const MOLE = { tex: String.raw`V_\mathrm{m}`, key: "bakingpowder_Vm", unit: "mL/mmol" };
const VOLUME = { tex: "V", key: "bakingpowder_V", unit: "mL" };
const HEAT = { tex: "T", key: "bakingpowder_T", unit: "K" };
const AIR = { tex: "p", key: "bakingpowder_p", unit: "kPa" };
const STEAM = { tex: String.raw`p_\mathrm{w}`, key: "bakingpowder_pw", unit: "kPa" };
const MOIST = String.raw`V = n\,V_\mathrm{m}\,\frac{T}{298.15\ \mathrm{K}}\cdot\frac{p}{p - p_\mathrm{w}}`;

export const CHECKS = exhibitChecks(cases, {
  spoonful: {
    tex: String.raw`\begin{gathered} m_\mathrm{C} = \frac{w\,m}{M}\,M_\mathrm{C} \\[4pt] m = 4.6\ \mathrm{g}, \quad w = 0.30 \end{gathered}`,
    symbols: [
      { tex: String.raw`m_\mathrm{C}`, key: "bakingpowder_mC", unit: "g" },
      MASS,
      SHARE,
      SODA,
      { tex: String.raw`M_\mathrm{C}`, key: "bakingpowder_MC", unit: "g/mol" },
    ],
  },
  mole: {
    tex: String.raw`V_\mathrm{m} = \frac{V}{n} = \frac{R\,T}{p}`,
    symbols: [MOLE, VOLUME, AMOUNT, { tex: "R", key: "bakingpowder_R", unit: "J/(mol·K)" }, HEAT, AIR],
  },
  thirds: {
    tex: String.raw`k = \frac{m_{20}}{m_{85}} = \frac{2}{3}`,
    symbols: [
      { tex: "k", key: "bakingpowder_k" },
      { tex: "m_{20}", key: "bakingpowder_m20", unit: "mg" },
      { tex: "m_{85}", key: "bakingpowder_m85", unit: "mg" },
    ],
  },
  steam: {
    tex: String.raw`p_\mathrm{w}(85\,^\circ\mathrm{C}) = 57.867\ \mathrm{kPa}`,
    symbols: [STEAM],
  },
  oven: {
    tex: String.raw`\begin{gathered} ${MOIST} \\[4pt] T = 358.15\ \mathrm{K}, \quad p_\mathrm{w} = 57.867\ \mathrm{kPa} \end{gathered}`,
    symbols: [VOLUME, AMOUNT, MOLE, HEAT, AIR, STEAM],
  },
  early: {
    tex: String.raw`\begin{gathered} ${MOIST} \\[4pt] T = 293.15\ \mathrm{K}, \quad p_\mathrm{w} = 2.339\ \mathrm{kPa} \end{gathered}`,
    symbols: [VOLUME, AMOUNT, MOLE, HEAT, AIR, STEAM],
  },
});
