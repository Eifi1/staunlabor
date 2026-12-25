import { exhibitChecks } from "../check-types";
import cases from "./breath.json";

export const CHECKS = exhibitChecks(cases, {
  jeans: {
    tex: String.raw`\lambda = \frac{10^{22} \cdot 10^{22}}{10^{44}} = 1`,
    symbols: [{ tex: String.raw`\lambda`, key: "breath_lambda" }],
  },
  litre: {
    tex: String.raw`\begin{gathered} N = \frac{N_\mathrm{A} \cdot 1\,\mathrm{L}}{V_\mathrm{m}} \\ V_\mathrm{m} = 22.414\,\mathrm{L} \cdot \frac{293.15}{273.15} \end{gathered}`,
    symbols: [
      { tex: "N", key: "breath_N" },
      { tex: String.raw`N_\mathrm{A}`, key: "breath_NA", unit: "1/mol" },
      { tex: String.raw`V_\mathrm{m}`, key: "breath_Vm", unit: "L/mol" },
    ],
  },
  barometer: {
    tex: String.raw`N = \frac{N_\mathrm{A}}{M}\left(\frac{p \cdot 4\pi r^2}{g} - m_\mathrm{w}\right)`,
    symbols: [
      { tex: "N", key: "breath_N" },
      { tex: String.raw`N_\mathrm{A}`, key: "breath_NA", unit: "1/mol" },
      { tex: "M", key: "breath_M", unit: "kg/mol" },
      { tex: "p", key: "breath_p", unit: "Pa" },
      { tex: "r", key: "breath_r", unit: "m" },
      { tex: "g", key: "breath_g", unit: "m/s²" },
      { tex: String.raw`m_\mathrm{w}`, key: "breath_mw", unit: "kg" },
    ],
  },
  chance: {
    tex: String.raw`P = 1 - e^{-1} = 1 - 0.368`,
    symbols: [{ tex: "P", key: "breath_P" }],
  },
  drop: {
    tex: String.raw`N = \frac{5 \cdot 10^{21}}{3}`,
    symbols: [{ tex: "N", key: "breath_N" }],
  },
  glass: {
    tex: String.raw`\lambda = \frac{200}{18} \cdot 6.022 \cdot 10^{23} \cdot \frac{0.2}{1.335 \cdot 10^{21}}`,
    symbols: [{ tex: String.raw`\lambda`, key: "breath_lambda" }],
  },
});
