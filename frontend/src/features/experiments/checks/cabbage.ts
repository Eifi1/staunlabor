import { exhibitChecks } from "../check-types";
import cases from "./cabbage.json";

export const CHECKS = exhibitChecks(cases, {
  step: {
    tex: String.raw`\frac{x_2}{x_1} = 10^{\,8.15 - 7.15} = 10`,
    symbols: [
      { tex: "x_1", key: "cabbage_x1" },
      { tex: "x_2", key: "cabbage_x2" },
    ],
  },
  juice: {
    tex: String.raw`\frac{A_8}{A_5} = \frac{1.91}{0.31} = 6.2`,
    symbols: [
      { tex: "A_8", key: "cabbage_A8" },
      { tex: "A_5", key: "cabbage_A5" },
    ],
  },
  shift: {
    tex: String.raw`\Delta\lambda = \frac{81 + 105}{2}\,\mathrm{nm} = 93\,\mathrm{nm}`,
    symbols: [{ tex: String.raw`\Delta\lambda`, key: "cabbage_shift", unit: "nm" }],
  },
  glass: {
    tex: String.raw`\frac{I}{I_0} = 10^{-\varepsilon\,c\,\ell} = 10^{-2}`,
    symbols: [
      { tex: "I", key: "cabbage_I", unit: "W/m²" },
      { tex: "I_0", key: "cabbage_I0", unit: "W/m²" },
      { tex: String.raw`\varepsilon`, key: "cabbage_eps", unit: "L/(mol·cm)" },
      { tex: "c", key: "cabbage_c", unit: "mol/L" },
      { tex: String.raw`\ell`, key: "cabbage_l", unit: "cm" },
    ],
  },
  baking: {
    tex: String.raw`\mathrm{pH} = \frac{\mathrm{p}K_1 + \mathrm{p}K_2}{2}`,
    symbols: [
      { tex: String.raw`\mathrm{pH}`, key: "cabbage_pH" },
      { tex: String.raw`\mathrm{p}K_1,\ \mathrm{p}K_2`, key: "cabbage_pK" },
    ],
  },
  washing: {
    tex: String.raw`\frac{x^2}{c - x} = \frac{K_w}{K_2}`,
    symbols: [
      { tex: "x", key: "cabbage_hydroxide", unit: "mol/L" },
      { tex: "c", key: "cabbage_soda", unit: "mol/L" },
      { tex: "K_w", key: "cabbage_Kw", unit: "(mol/L)²" },
      { tex: "K_2", key: "cabbage_K2", unit: "mol/L" },
    ],
  },
});
