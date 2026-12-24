import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./race.json";
import { G, G_SHARE, H_START, K_INTEGRAL } from "./symbols";

const T_RACE: CheckSymbol = { tex: "T", key: "T_race", unit: "s" };
const T_BOTTOM: CheckSymbol = { tex: "T", key: "T_bottom", unit: "s" };
const D_RUN: CheckSymbol = { tex: "D", key: "D_run", unit: "m" };
const H_DROP: CheckSymbol = { tex: "H", key: "H_drop", unit: "m" };
const R_CYCLOID: CheckSymbol = { tex: "r", key: "r_cycloid", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  line: {
    tex: String.raw`T = \sqrt{\frac{2\,(D^2 + H^2)}{g'\,H}}, \qquad g' = \tfrac57\,g`,
    symbols: [T_RACE, D_RUN, H_DROP, G_SHARE, G],
  },
  cycloid: {
    tex: String.raw`T = \varphi_B\sqrt{\frac{r}{g'}}, \qquad \frac{\varphi_B - \sin\varphi_B}{1 - \cos\varphi_B} = \frac{D}{H}, \qquad r = \frac{H}{1 - \cos\varphi_B}`,
    symbols: [T_RACE, { tex: String.raw`\varphi_B`, key: "phi_B" }, R_CYCLOID, G_SHARE, D_RUN, H_DROP],
  },
  tautochrone: {
    tex: String.raw`T = \pi\sqrt{\frac{r}{g'}}`,
    symbols: [T_BOTTOM, R_CYCLOID, G_SHARE],
  },
  bowl: {
    tex: String.raw`T = \sqrt{\frac{R}{g'}}\;K\!\left(\sin\frac{\varphi_0}{2}\right), \qquad R = 4r, \qquad \cos\varphi_0 = 1 - \frac{h}{R}`,
    symbols: [
      T_BOTTOM,
      { tex: "R", key: "R_bowl", unit: "m" },
      G_SHARE,
      K_INTEGRAL,
      { tex: String.raw`\varphi_0`, key: "phi0_bowl", unit: "°" },
      R_CYCLOID,
      H_START,
    ],
  },
});
