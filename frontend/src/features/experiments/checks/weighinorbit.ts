import { exhibitChecks } from "../check-types";
import cases from "./weighinorbit.json";

export const CHECKS = exhibitChecks(cases, {
  springs: {
    tex: String.raw`\begin{gathered} K = 2\,k \\ K = \frac{4\pi^2\,m_1}{T_1^2 - T_0^2} \end{gathered}`,
    symbols: [
      { tex: "K", key: "weighinorbit_K", unit: "N/m" },
      { tex: "k", key: "weighinorbit_k", unit: "N/m" },
      { tex: "m_1", key: "weighinorbit_m1", unit: "kg" },
      { tex: "T_1", key: "weighinorbit_T1", unit: "s" },
      { tex: "T_0", key: "weighinorbit_T0", unit: "s" },
    ],
  },
  hundred: {
    tex: String.raw`3\,T = 6\pi\sqrt{\frac{M_0 + m}{K}}`,
    symbols: [
      { tex: "T", key: "weighinorbit_T", unit: "s" },
      { tex: "M_0", key: "weighinorbit_M0", unit: "kg" },
      { tex: "m", key: "weighinorbit_m", unit: "kg" },
      { tex: "K", key: "weighinorbit_K", unit: "N/m" },
    ],
  },
  people: {
    tex: String.raw`m_b - m_a = \frac{K\,(T_b^2 - T_a^2)}{4\pi^2}`,
    symbols: [
      { tex: "m_a, m_b", key: "weighinorbit_mab", unit: "kg" },
      { tex: "K", key: "weighinorbit_K", unit: "N/m" },
      { tex: "T_a, T_b", key: "weighinorbit_Tab", unit: "s" },
    ],
  },
  blade: {
    tex: String.raw`T_2 = T_1\,\sqrt{\frac{m_2}{m_1}}`,
    symbols: [
      { tex: "T_2", key: "weighinorbit_blade_T2", unit: "s" },
      { tex: "T_1", key: "weighinorbit_blade_T1", unit: "s" },
      { tex: "m_2", key: "weighinorbit_blade_m2", unit: "kg" },
      { tex: "m_1", key: "weighinorbit_blade_m1", unit: "kg" },
    ],
  },
  loose: {
    tex: String.raw`m_\text{A} = m + m_\text{L}\,\frac{f^2}{f_\text{L}^2 - f^2}`,
    symbols: [
      { tex: String.raw`m_\text{A}`, key: "weighinorbit_mA", unit: "kg" },
      { tex: "m", key: "weighinorbit_m", unit: "kg" },
      { tex: String.raw`m_\text{L}`, key: "weighinorbit_mL", unit: "kg" },
      { tex: "f", key: "weighinorbit_f", unit: "Hz" },
      { tex: String.raw`f_\text{L}`, key: "weighinorbit_fL", unit: "Hz" },
    ],
  },
  moon: {
    tex: String.raw`m_\text{W} = m\,\frac{g}{g_\text{E}}`,
    symbols: [
      { tex: String.raw`m_\text{W}`, key: "weighinorbit_mW", unit: "kg" },
      { tex: "m", key: "weighinorbit_m", unit: "kg" },
      { tex: "g", key: "weighinorbit_g", unit: "m/s²" },
      { tex: String.raw`g_\text{E}`, key: "weighinorbit_gE", unit: "m/s²" },
    ],
  },
});
