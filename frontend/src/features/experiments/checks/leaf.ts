import { exhibitChecks } from "../check-types";
import cases from "./leaf.json";

export const CHECKS = exhibitChecks(cases, {
  sun_bends: {
    tex: String.raw`P(1164) - R = 0.95 \cdot 21.8`,
    symbols: [
      { tex: "P", key: "leaf_P", unit: "µmol/(m²·s)" },
      { tex: "R", key: "leaf_R", unit: "µmol/(m²·s)" },
    ],
  },
  shade_bends: {
    tex: String.raw`P(797) - R = 0.95 \cdot 13.1`,
    symbols: [
      { tex: "P", key: "leaf_P", unit: "µmol/(m²·s)" },
      { tex: "R", key: "leaf_R", unit: "µmol/(m²·s)" },
    ],
  },
  even_day: {
    tex: String.raw`12\ \mathrm{h} \cdot P(I) = 24\ \mathrm{h} \cdot R`,
    symbols: [
      { tex: "P", key: "leaf_P", unit: "µmol/(m²·s)" },
      { tex: "I", key: "leaf_I", unit: "µmol/(m²·s)" },
      { tex: "R", key: "leaf_R", unit: "µmol/(m²·s)" },
    ],
  },
  office: {
    tex: String.raw`N = 6.8 \cdot 9 \cdot 3600 \cdot 10^{-6} = 0.22`,
    symbols: [{ tex: "N", key: "leaf_N", unit: "mol/m²" }],
  },
  daylight: {
    tex: String.raw`E = \frac{265}{4.56} \cdot 17.3 = 1005`,
    symbols: [{ tex: "E", key: "leaf_E", unit: "lx" }],
  },
  last_green: {
    tex: String.raw`1000\,\varphi\, e^{-\varphi I / P_\infty} = 1.09`,
    symbols: [
      { tex: String.raw`\varphi`, key: "leaf_phi" },
      { tex: "I", key: "leaf_I", unit: "µmol/(m²·s)" },
      { tex: String.raw`P_\infty`, key: "leaf_Pinf", unit: "µmol/(m²·s)" },
    ],
  },
});
