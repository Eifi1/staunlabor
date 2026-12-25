import { exhibitChecks } from "../check-types";
import cases from "./electrolysis.json";

export const CHECKS = exhibitChecks(cases, {
  faraday: {
    tex: String.raw`V = \frac{Q}{2F}\,V_\mathrm{m}, \qquad Q = 0.5\,\mathrm{A} \cdot 600\,\mathrm{s}`,
    symbols: [
      { tex: "V", key: "electrolysis_V", unit: "mL" },
      { tex: "Q", key: "electrolysis_Q", unit: "C" },
      { tex: "F", key: "electrolysis_F", unit: "C/mol" },
      { tex: String.raw`V_\mathrm{m}`, key: "electrolysis_Vm", unit: "mL/mol" },
    ],
  },
  grains: {
    tex: String.raw`r = \frac{V_{\mathrm{H_2}}}{V_{\mathrm{O_2}}} = \frac{142}{72} = 1.972`,
    symbols: [{ tex: "r", key: "electrolysis_r" }],
  },
  least: {
    tex: String.raw`U_{\min} = \frac{\Delta G}{2F}`,
    symbols: [
      { tex: String.raw`U_{\min}`, key: "electrolysis_Umin", unit: "V" },
      { tex: String.raw`\Delta G`, key: "electrolysis_G", unit: "J/mol" },
      { tex: "F", key: "electrolysis_F", unit: "C/mol" },
    ],
  },
  whole: {
    tex: String.raw`w = \frac{2\,F\,U}{M}, \qquad U = 1.48\,\mathrm{V}`,
    symbols: [
      { tex: "w", key: "electrolysis_w", unit: "J/kg" },
      { tex: "U", key: "electrolysis_U", unit: "V" },
      { tex: "F", key: "electrolysis_F", unit: "C/mol" },
      { tex: "M", key: "electrolysis_M", unit: "kg/mol" },
    ],
  },
  industry: {
    tex: String.raw`w = \frac{2\,F\,U}{M}, \qquad U = 1.9\,\mathrm{V}`,
    symbols: [
      { tex: "w", key: "electrolysis_w", unit: "J/kg" },
      { tex: "U", key: "electrolysis_U", unit: "V" },
      { tex: "F", key: "electrolysis_F", unit: "C/mol" },
      { tex: "M", key: "electrolysis_M", unit: "kg/mol" },
    ],
  },
  share: {
    tex: String.raw`\eta = \frac{U_{\mathrm{H}}}{U} = \frac{1.48\,\mathrm{V}}{1.9\,\mathrm{V}}`,
    symbols: [
      { tex: String.raw`\eta`, key: "electrolysis_eta" },
      { tex: String.raw`U_{\mathrm{H}}`, key: "electrolysis_UH", unit: "V" },
      { tex: "U", key: "electrolysis_U", unit: "V" },
    ],
  },
});
