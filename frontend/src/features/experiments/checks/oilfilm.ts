import { exhibitChecks } from "../check-types";
import cases from "./oilfilm.json";

export const CHECKS = exhibitChecks(cases, {
  rayleigh: {
    tex: String.raw`\begin{gathered} h = \frac{0.00081 / 0.9\ \mathrm{cm^3}}{\frac{\pi}{4} (84\ \mathrm{cm})^2} \\ {} = 1.62\ \mathrm{nm} \end{gathered}`,
    symbols: [{ tex: "h", key: "oilfilm_h", unit: "nm" }],
  },
  franklin: {
    tex: String.raw`\begin{gathered} h = \frac{2 \cdot 10^{-6}\ \mathrm{m^3}}{2420 \cdot 0.9144^2\ \mathrm{m^2}} \\ {} = 0.99\ \mathrm{nm} \end{gathered}`,
    symbols: [{ tex: "h", key: "oilfilm_h", unit: "nm" }],
  },
  room: {
    tex: String.raw`\begin{gathered} D = \sqrt{\frac{4}{\pi} \cdot \frac{V N_\mathrm{A}}{V_\mathrm{m}} \cdot a} \\ {} = 10.6\ \mathrm{cm} \end{gathered}`,
    symbols: [
      { tex: "D", key: "oilfilm_D", unit: "cm" },
      { tex: "V", key: "oilfilm_V", unit: "cm³" },
      { tex: String.raw`N_\mathrm{A}`, key: "oilfilm_NA", unit: "1/mol" },
      { tex: String.raw`V_\mathrm{m}`, key: "oilfilm_Vm", unit: "cm³/mol" },
      { tex: "a", key: "oilfilm_a", unit: "cm²" },
    ],
  },
  cubes: {
    tex: String.raw`N = \frac{V_\mathrm{m}}{h^3} = 7.4 \cdot 10^{23}`,
    symbols: [
      { tex: "N", key: "oilfilm_N", unit: "1/mol" },
      { tex: String.raw`V_\mathrm{m}`, key: "oilfilm_Vm", unit: "cm³/mol" },
      { tex: "h", key: "oilfilm_h", unit: "cm" },
    ],
  },
  shape: {
    tex: String.raw`\begin{gathered} N = \left( \frac{11.2}{6.8} \right)^{2} \frac{V_\mathrm{m}}{h^3} \\ {} = 6.09 \cdot 10^{23} \end{gathered}`,
    symbols: [
      { tex: "N", key: "oilfilm_N", unit: "1/mol" },
      { tex: String.raw`V_\mathrm{m}`, key: "oilfilm_Vm", unit: "cm³/mol" },
      { tex: "h", key: "oilfilm_h", unit: "cm" },
    ],
  },
  sixth: {
    tex: String.raw`\frac{N'}{N} = \left( \frac{h}{h'} \right)^{3} = 1.1^{6} = 1.77`,
    symbols: [
      { tex: "N, N'", key: "oilfilm_NN", unit: "1/mol" },
      { tex: "h, h'", key: "oilfilm_hh", unit: "nm" },
    ],
  },
});
