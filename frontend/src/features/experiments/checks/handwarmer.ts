import { exhibitChecks } from "../check-types";
import cases from "./handwarmer.json";

const IRON = { tex: "m", key: "handwarmer_m", unit: "g" };
const MOLE = { tex: "M", key: "handwarmer_M", unit: "g/mol" };

export const CHECKS = exhibitChecks(cases, {
  heat: {
    tex: String.raw`\begin{gathered} Q = \frac{m}{M}\cdot\frac{H}{2}, \\[0.4em] H = 824.2\ \text{kJ/mol} \end{gathered}`,
    symbols: [
      { tex: "Q", key: "handwarmer_Q", unit: "kJ" },
      IRON,
      MOLE,
      { tex: "H", key: "handwarmer_H", unit: "kJ/mol" },
    ],
  },
  oxygen: {
    tex: String.raw`\begin{gathered} m_\text{O} = \frac{m}{M}\cdot\frac{3}{4}\,M_\text{O}, \\[0.4em] M_\text{O} = 31.998\ \text{g/mol} \end{gathered}`,
    symbols: [
      { tex: String.raw`m_\text{O}`, key: "handwarmer_mO", unit: "g" },
      IRON,
      MOLE,
      { tex: String.raw`M_\text{O}`, key: "handwarmer_MO", unit: "g/mol" },
    ],
  },
  hours: {
    tex: String.raw`t_{40} = 18 \ldots 20\ \text{h}`,
    symbols: [{ tex: "t_{40}", key: "handwarmer_t40", unit: "h" }],
  },
  average: {
    tex: String.raw`\bar T = 48 \ldots 52\ \text{°C}`,
    symbols: [{ tex: String.raw`\bar T`, key: "handwarmer_Tmean", unit: "°C" }],
  },
  second: {
    tex: String.raw`\begin{gathered} \dot V_2 = \frac{8000}{6000}\,\dot V_1, \\[0.4em] T_\text{max} = 60 \ldots 63\ \text{°C} \end{gathered}`,
    symbols: [
      { tex: String.raw`\dot V_1`, key: "handwarmer_V1", unit: "L/h" },
      { tex: String.raw`\dot V_2`, key: "handwarmer_V2", unit: "L/h" },
      { tex: String.raw`T_\text{max}`, key: "handwarmer_Tmax", unit: "°C" },
    ],
  },
  shut: {
    tex: String.raw`\frac{T - T_a}{T_0 - T_a} = e^{-G\,t/C}`,
    symbols: [
      { tex: "T", key: "handwarmer_T", unit: "°C" },
      { tex: "T_a", key: "handwarmer_Ta", unit: "°C" },
      { tex: "T_0", key: "handwarmer_T0", unit: "°C" },
      { tex: "G", key: "handwarmer_G", unit: "W/K" },
      { tex: "t", key: "handwarmer_t", unit: "s" },
      { tex: "C", key: "handwarmer_C", unit: "J/K" },
    ],
  },
});
