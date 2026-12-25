import { exhibitChecks } from "../check-types";
import cases from "./weighearth.json";

const D = { tex: "D", key: "weighearth_D" };
const G = { tex: "g", key: "weighearth_g", unit: "m/s²" };
const BIG_G = { tex: "G", key: "weighearth_G", unit: "m³/(kg·s²)" };
const R_EARTH = { tex: "R", key: "weighearth_R", unit: "m" };
const RHO = { tex: String.raw`\varrho`, key: "weighearth_rho", unit: "kg/m³" };
const L = { tex: "L", key: "weighearth_L", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  aside: {
    tex: String.raw`\begin{gathered} s = \frac{B}{2} \cdot \frac{25.4\ \text{mm}}{20} \cdot \frac{36.65}{38.3} \\ B = \frac{5.9 + 6.1 + 5.72}{3} \end{gathered}`,
    symbols: [
      { tex: "s", key: "weighearth_s", unit: "mm" },
      { tex: "B", key: "weighearth_B" },
    ],
  },
  share: {
    tex: String.raw`\frac{m g}{F} = 8\,739\,000 \cdot D`,
    symbols: [{ tex: "m g", key: "weighearth_mg", unit: "N" }, { tex: "F", key: "weighearth_F", unit: "N" }, D],
  },
  far: {
    tex: String.raw`1 - \left(\frac{r}{\sqrt{r^2 + L^2}}\right)^{3} = 0.9983`,
    symbols: [{ tex: "r", key: "weighearth_r", unit: "m" }, L],
  },
  wire: {
    tex: String.raw`\kappa = \left(\frac{2\pi}{T}\right)^{2} \frac{m L^2}{2}`,
    symbols: [
      { tex: String.raw`\kappa`, key: "weighearth_kappa", unit: "N·m/rad" },
      { tex: "T", key: "weighearth_T", unit: "s" },
      { tex: "m", key: "weighearth_m", unit: "kg" },
      L,
    ],
  },
  density: {
    tex: String.raw`\varrho = \frac{3\,g}{4\pi R\,G}`,
    symbols: [RHO, G, R_EARTH, BIG_G],
  },
  draught: {
    tex: String.raw`\begin{gathered} \frac{(s + p) - (-s + p)}{2} = s \\ \varrho = \frac{3\,g}{4\pi R\,G} \end{gathered}`,
    symbols: [
      { tex: "s", key: "weighearth_s", unit: "mm" },
      { tex: "p", key: "weighearth_p", unit: "mm" },
      RHO,
      G,
      R_EARTH,
      BIG_G,
    ],
  },
});
