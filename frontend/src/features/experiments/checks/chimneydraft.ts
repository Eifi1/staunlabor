import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./chimneydraft.json";

const PULL: CheckSymbol = { tex: String.raw`\Delta p`, key: "chimneydraft_dp", unit: "Pa" };
const FACTOR: CheckSymbol = { tex: "C", key: "chimneydraft_C", unit: "K/m" };
const AIR: CheckSymbol = { tex: "p", key: "chimneydraft_p", unit: "Pa" };
const HEIGHT: CheckSymbol = { tex: "H", key: "chimneydraft_H", unit: "m" };
const OUTSIDE: CheckSymbol = { tex: "T_o", key: "chimneydraft_To", unit: "K" };
const INSIDE: CheckSymbol = { tex: "T_i", key: "chimneydraft_Ti", unit: "K" };

const PULL_FORMULA = {
  tex: String.raw`\Delta p = C\,p\,H\left(\frac{1}{T_o} - \frac{1}{T_i}\right)`,
  symbols: [PULL, FACTOR, AIR, HEIGHT, OUTSIDE, INSIDE],
};
const SPEED_FORMULA = {
  tex: String.raw`v = \sqrt{\frac{2\,g\,H\,(T_i/T_o - 1)}{\zeta + \lambda\,H/D}}`,
  symbols: [
    { tex: "v", key: "chimneydraft_v", unit: "m/s" },
    { tex: "g", key: "chimneydraft_g", unit: "m/s²" },
    HEIGHT,
    INSIDE,
    OUTSIDE,
    { tex: String.raw`\zeta`, key: "chimneydraft_zeta" },
    { tex: String.raw`\lambda`, key: "chimneydraft_lambda" },
    { tex: "D", key: "chimneydraft_D", unit: "m" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  inches: PULL_FORMULA,
  peclet: SPEED_FORMULA,
  tower: SPEED_FORMULA,
  summer: PULL_FORMULA,
  best: {
    tex: String.raw`\rho_i = \frac{\rho_o}{2} \ \Rightarrow\ T_i = 2\,T_o`,
    symbols: [
      { tex: String.raw`\rho_i`, key: "chimneydraft_rhoi", unit: "kg/m³" },
      { tex: String.raw`\rho_o`, key: "chimneydraft_rhoo", unit: "kg/m³" },
      INSIDE,
      OUTSIDE,
    ],
  },
  duct: SPEED_FORMULA,
});
