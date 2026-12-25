import { exhibitChecks } from "../check-types";
import cases from "./waterhammer.json";

const SURGE = { tex: String.raw`\Delta p`, key: "waterhammer_dp", unit: "Pa" };
const DENSITY = { tex: String.raw`\varrho`, key: "waterhammer_rho", unit: "kg/m³" };
const WAVE = { tex: "c", key: "waterhammer_c", unit: "m/s" };
const SPEED = { tex: "v", key: "waterhammer_v", unit: "m/s" };
const BULK = { tex: "K", key: "waterhammer_K", unit: "Pa" };
const BORE = { tex: "D", key: "waterhammer_D", unit: "m" };
const MODULUS = { tex: "E", key: "waterhammer_E", unit: "Pa" };
const WALL = { tex: "e", key: "waterhammer_e", unit: "m" };
const HEAD = { tex: "H", key: "waterhammer_H", unit: "m" };
const GRAVITY = { tex: "g", key: "waterhammer_g", unit: "m/s²" };
const HIGHEST = { tex: "p", key: "waterhammer_p", unit: "Pa" };

export const CHECKS = exhibitChecks(cases, {
  speed: {
    tex: String.raw`\begin{gathered} c = \sqrt{\frac{K/\varrho}{1 + \dfrac{K\,D}{E\,e}}} \\[4pt] D = 100\ \text{mm}, \quad e = 4\ \text{mm} \end{gathered}`,
    symbols: [WAVE, BULK, DENSITY, BORE, MODULUS, WALL],
  },
  surge: {
    tex: String.raw`\begin{gathered} \Delta p = \varrho\,c\,v \\[4pt] c = 1315\ \text{m/s}, \quad v = 2\ \text{m/s} \end{gathered}`,
    symbols: [SURGE, DENSITY, WAVE, SPEED],
  },
  plastic: {
    tex: String.raw`\begin{gathered} \Delta p = \varrho\,c\,v \\[4pt] c = 375\ \text{m/s}, \quad v = 2\ \text{m/s} \end{gathered}`,
    symbols: [SURGE, DENSITY, WAVE, SPEED],
  },
  slow: {
    tex: String.raw`\begin{gathered} \Delta p = \frac{2\,\varrho\,L\,v}{t_\text{c}} \\[4pt] L = 10\ \text{m}, \quad t_\text{c} = 100\ \text{ms} \end{gathered}`,
    symbols: [
      SURGE,
      DENSITY,
      { tex: "L", key: "waterhammer_L", unit: "m" },
      SPEED,
      { tex: String.raw`t_\text{c}`, key: "waterhammer_tc", unit: "s" },
    ],
  },
  bench: {
    tex: String.raw`\begin{gathered} p = \varrho\,g\,H \\ H = 58.9\ \text{m} \end{gathered}`,
    symbols: [HIGHEST, DENSITY, GRAVITY, HEAD],
  },
  torn: {
    tex: String.raw`\begin{gathered} p = \varrho\,g\,H \\ H = 102.7\ \text{m} \end{gathered}`,
    symbols: [HIGHEST, DENSITY, GRAVITY, HEAD],
  },
});
