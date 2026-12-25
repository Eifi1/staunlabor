import { exhibitChecks } from "../check-types";
import cases from "./boatlift.json";

const RHO = { tex: String.raw`\rho`, key: "boatlift_rho", unit: "kg/m³" };
const AREA = { tex: "A", key: "boatlift_A", unit: "m²" };
const EXTRA = { tex: String.raw`\Delta z`, key: "boatlift_dz", unit: "m" };
const EXCESS = { tex: String.raw`\Delta m`, key: "boatlift_dm", unit: "kg" };
const ENERGY = { tex: "E", key: "boatlift_E", unit: "J" };
const FRICTION = { tex: "E_R", key: "boatlift_ER", unit: "J" };
const RISE = [
  { tex: "g", key: "boatlift_g", unit: "m/s²" },
  { tex: "h", key: "boatlift_h", unit: "m" },
];

export const CHECKS = exhibitChecks(cases, {
  same_weight: {
    tex: String.raw`\begin{aligned} (m_1 + w_1) &+ (m_2 + w_2) \\ &= 500\ \text{t} \end{aligned}`,
    symbols: [
      { tex: "m_1, m_2", key: "boatlift_m12", unit: "t" },
      { tex: "w_1, w_2", key: "boatlift_w12", unit: "t" },
    ],
  },
  centimetre: {
    tex: String.raw`\Delta m = \rho\,A\,\Delta z`,
    symbols: [EXCESS, RHO, AREA, EXTRA],
  },
  half_turn: {
    tex: String.raw`T = \frac{E_R}{P_R}`,
    symbols: [{ tex: "T", key: "boatlift_T", unit: "s" }, FRICTION, { tex: "P_R", key: "boatlift_PR", unit: "W" }],
  },
  peterborough: {
    tex: String.raw`\Delta m = \rho\,A\,\Delta z`,
    symbols: [EXCESS, RHO, AREA, EXTRA],
  },
  level_limit: {
    tex: String.raw`E = E_R + \rho\,A\,|\Delta z|\,g\,h`,
    symbols: [ENERGY, FRICTION, RHO, AREA, EXTRA, ...RISE],
  },
  gates_shut: {
    tex: String.raw`E = E_R + m\,g\,h`,
    symbols: [ENERGY, FRICTION, { tex: "m", key: "boatlift_m", unit: "kg" }, ...RISE],
  },
});
