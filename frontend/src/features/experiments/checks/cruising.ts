import { exhibitChecks } from "../check-types";
import cases from "./cruising.json";

export const CHECKS = exhibitChecks(cases, {
  tonne: {
    tex: String.raw`F_R = c_R\,m\,g`,
    symbols: [
      { tex: "F_R", key: "cruising_FR", unit: "N" },
      { tex: "c_R", key: "cruising_cR" },
      { tex: "m", key: "cruising_m", unit: "kg" },
      { tex: "g", key: "cruising_g", unit: "m/s²" },
    ],
  },
  eightfold: {
    tex: String.raw`\frac{P_L(160\ \text{km/h})}{P_L(80\ \text{km/h})} = 2^3`,
    symbols: [{ tex: "P_L", key: "cruising_PL", unit: "W" }],
  },
  headwind: {
    tex: String.raw`P_L = \tfrac12\,\rho\,c_w A\,(w + v)^2\,v`,
    symbols: [
      { tex: "P_L", key: "cruising_PL", unit: "W" },
      { tex: String.raw`\rho`, key: "cruising_rho", unit: "kg/m³" },
      { tex: "c_w A", key: "cruising_cwA", unit: "m²" },
      { tex: "w", key: "cruising_w", unit: "m/s" },
      { tex: "v", key: "cruising_v", unit: "m/s" },
    ],
  },
  equal: {
    tex: String.raw`v_= = \sqrt{\frac{2\,F_R}{\rho\,c_w A}}`,
    symbols: [
      { tex: "v_=", key: "cruising_vequal", unit: "m/s" },
      { tex: "F_R", key: "cruising_FR", unit: "N" },
      { tex: String.raw`\rho`, key: "cruising_rho", unit: "kg/m³" },
      { tex: "c_w A", key: "cruising_cwA", unit: "m²" },
    ],
  },
  thrifty: {
    tex: String.raw`v_* = \sqrt[3]{\frac{\eta\,P_N}{\rho\,c_w A}}`,
    symbols: [
      { tex: "v_*", key: "cruising_vbest", unit: "m/s" },
      { tex: String.raw`\eta`, key: "cruising_eta" },
      { tex: "P_N", key: "cruising_PN", unit: "W" },
      { tex: String.raw`\rho`, key: "cruising_rho", unit: "kg/m³" },
      { tex: "c_w A", key: "cruising_cwA", unit: "m²" },
    ],
  },
  coasting: {
    tex: String.raw`F = A + B\,v + C\,v^2`,
    symbols: [
      { tex: "F", key: "cruising_F", unit: "N" },
      { tex: "A", key: "cruising_A", unit: "N" },
      { tex: "B", key: "cruising_B", unit: "N·s/m" },
      { tex: "C", key: "cruising_C", unit: "N·s²/m²" },
      { tex: "v", key: "cruising_v", unit: "m/s" },
    ],
  },
});
