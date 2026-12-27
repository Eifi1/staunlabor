import { exhibitChecks } from "../check-types";
import cases from "./neutronstar.json";

/** The mean density; the sun's and the two neutron stars' cases share it. */
const DENSITY = {
  tex: String.raw`\rho = \frac{3M}{4\pi R^3}`,
  symbols: [
    { tex: String.raw`\rho`, key: "neutronstar_rho", unit: "kg/m³" },
    { tex: "M", key: "neutronstar_M", unit: "kg" },
    { tex: "R", key: "neutronstar_R", unit: "m" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  sun: DENSITY,
  light: DENSITY,
  heavy: DENSITY,
  gravity: {
    tex: String.raw`g = \frac{GM}{R^2\,\sqrt{1 - r_s/R}}`,
    symbols: [
      { tex: "g", key: "neutronstar_g", unit: "m/s²" },
      { tex: "G", key: "neutronstar_G", unit: "m³/(kg·s²)" },
      { tex: "M", key: "neutronstar_M", unit: "kg" },
      { tex: "R", key: "neutronstar_R", unit: "m" },
      { tex: "r_s", key: "neutronstar_rs", unit: "m" },
    ],
  },
  pressure: {
    tex: String.raw`\begin{gathered} p = \rho c^2\,\frac{1 - w}{3w - 1} \\ w = \sqrt{1 - r_s/R} \end{gathered}`,
    symbols: [
      { tex: "p", key: "neutronstar_p", unit: "Pa" },
      { tex: String.raw`\rho`, key: "neutronstar_rho", unit: "kg/m³" },
      { tex: "c", key: "neutronstar_c", unit: "m/s" },
      { tex: "w", key: "neutronstar_w" },
      { tex: "r_s", key: "neutronstar_rs", unit: "m" },
      { tex: "R", key: "neutronstar_R", unit: "m" },
    ],
  },
  drop: {
    tex: String.raw`v = \sqrt{2\,g\,h}`,
    symbols: [
      { tex: "v", key: "neutronstar_v", unit: "m/s" },
      { tex: "g", key: "neutronstar_g", unit: "m/s²" },
      { tex: "h", key: "neutronstar_h", unit: "m" },
    ],
  },
});
