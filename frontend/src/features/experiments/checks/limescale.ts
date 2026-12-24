import { exhibitChecks } from "../check-types";
import cases from "./limescale.json";

export const CHECKS = exhibitChecks(cases, {
  manual: {
    tex: String.raw`m = 1.657 \cdot 100.087 = 165.8`,
    symbols: [{ tex: "m", key: "limescale_m", unit: "mg/L" }],
  },
  acidity: {
    tex: String.raw`\mathrm{pH} = 7.292`,
    symbols: [{ tex: String.raw`\mathrm{pH}`, key: "limescale_pH" }],
  },
  cube: {
    tex: String.raw`\begin{gathered} c = \sqrt[3]{\frac{K_H \, K_1 \, K_C \, P}{4 \, K_2 \, \gamma_1^2 \, \gamma_2}} \\ {} = 2.68 \cdot 10^{-3} \end{gathered}`,
    symbols: [
      { tex: "c", key: "limescale_c", unit: "mol/L" },
      { tex: "K_H", key: "limescale_KH", unit: "mol/(L·atm)" },
      { tex: "K_1, K_2", key: "limescale_K12", unit: "mol/L" },
      { tex: "K_C", key: "limescale_KC", unit: "(mol/L)²" },
      { tex: "P", key: "limescale_P", unit: "atm" },
      { tex: String.raw`\gamma_1, \gamma_2`, key: "limescale_gamma" },
    ],
  },
  growth: {
    tex: String.raw`\begin{gathered} W = 1.168 \cdot 10^{9} \, \alpha \, (c - c_\mathrm{eq}) \\ \alpha = 1.32 \cdot 10^{-5} \end{gathered}`,
    symbols: [
      { tex: "W", key: "limescale_W", unit: "cm/a" },
      { tex: String.raw`\alpha`, key: "limescale_alpha", unit: "cm/s" },
      { tex: String.raw`c, c_\mathrm{eq}`, key: "limescale_cc", unit: "mol/cm³" },
    ],
  },
  year: {
    tex: String.raw`M = 365 \cdot \frac{268 - 18}{1000} = 91`,
    symbols: [{ tex: "M", key: "limescale_M", unit: "g" }],
  },
});
