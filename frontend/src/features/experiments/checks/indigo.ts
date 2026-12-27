import { exhibitChecks } from "../check-types";
import cases from "./indigo.json";

export const CHECKS = exhibitChecks(cases, {
  long_dips: {
    tex: String.raw`\begin{gathered} \frac{m_4}{m_1} = 1 + q + q^2 + q^3 \\[4pt] q = e^{-t/\tau}, \quad t = 1800\ \mathrm{s} \end{gathered}`,
    symbols: [
      { tex: "m_1, m_4", key: "indigo_mn", unit: "g/kg" },
      { tex: "q", key: "indigo_q" },
      { tex: "t", key: "indigo_dip", unit: "s" },
      { tex: String.raw`\tau`, key: "indigo_tau", unit: "s" },
    ],
  },
  lightness: {
    tex: String.raw`L^* = 116\,\sqrt[3]{\frac{Y}{Y_n}} - 16`,
    symbols: [
      { tex: "L^*", key: "indigo_L" },
      { tex: "Y", key: "indigo_Y" },
      { tex: "Y_n", key: "indigo_Yn" },
    ],
  },
  minute: {
    tex: String.raw`\begin{gathered} t = \frac{c\,R^2}{4\,D\,c_\mathrm{O}} \\ \times \left[X + (1-X)\ln(1-X)\right] \end{gathered}`,
    symbols: [
      { tex: "t", key: "indigo_blue", unit: "s" },
      { tex: "c", key: "indigo_c", unit: "mol/m³" },
      { tex: "R", key: "indigo_R", unit: "m" },
      { tex: "D", key: "indigo_D", unit: "m²/s" },
      { tex: String.raw`c_\mathrm{O}`, key: "indigo_cO", unit: "mol/m³" },
      { tex: "X", key: "indigo_X" },
    ],
  },
  metres: {
    tex: String.raw`\begin{gathered} s = v\,N\,t \\[4pt] v = 35\ \mathrm{m/min} \\ N = 8, \quad t = 1\ \mathrm{min} \end{gathered}`,
    symbols: [
      { tex: "s", key: "indigo_s", unit: "m" },
      { tex: "v", key: "indigo_v", unit: "m/min" },
      { tex: "N", key: "indigo_N" },
      { tex: "t", key: "indigo_airing", unit: "min" },
    ],
  },
  bare: {
    tex: String.raw`\begin{gathered} w = \frac{\sqrt{k^2 - (R-a)^2}}{R} \\[4pt] k = 100, \quad R = 200 \\ a = 110\ \mathrm{µm} \end{gathered}`,
    symbols: [
      { tex: "w", key: "indigo_w" },
      { tex: "k", key: "indigo_k", unit: "µm" },
      { tex: "R", key: "indigo_R", unit: "µm" },
      { tex: "a", key: "indigo_a", unit: "µm" },
    ],
  },
  air: {
    tex: String.raw`\begin{gathered} V = \frac{1\ \mathrm{g}}{M}\cdot\frac{V_m}{0.2095} \\[4pt] V_m = \frac{R_g\,T}{P} \end{gathered}`,
    symbols: [
      { tex: "V", key: "indigo_V", unit: "L" },
      { tex: "M", key: "indigo_M", unit: "g/mol" },
      { tex: "V_m", key: "indigo_Vm", unit: "L/mol" },
      { tex: "R_g", key: "indigo_Rg", unit: "L·atm/(mol·K)" },
      { tex: "T", key: "indigo_T", unit: "K" },
      { tex: "P", key: "indigo_P", unit: "atm" },
    ],
  },
});
