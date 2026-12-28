import { exhibitChecks } from "../check-types";
import cases from "./liftsafety.json";

const TRIP = { tex: "v", key: "liftsafety_v", unit: "m/s" };
const GRAVITY = { tex: "g", key: "liftsafety_g", unit: "m/s²" };
const FRICTION = { tex: String.raw`\mu`, key: "liftsafety_mu" };
const PRESS = { tex: "N", key: "liftsafety_N", unit: "kN" };
const FEET_A_MINUTE = { tex: "V", key: "liftsafety_V", unit: "ft/min" };

export const CHECKS = exhibitChecks(cases, {
  drop: {
    tex: String.raw`h = \frac{v^2}{2\,g}`,
    symbols: [{ tex: "h", key: "liftsafety_h", unit: "m" }, TRIP, GRAVITY],
  },
  bind: {
    tex: String.raw`\alpha_0 = \arctan \mu`,
    symbols: [{ tex: String.raw`\alpha_0`, key: "liftsafety_alpha0", unit: "°" }, FRICTION],
  },
  steep: {
    tex: String.raw`N = \frac{Z}{\tan\alpha - \mu}`,
    symbols: [
      PRESS,
      { tex: "Z", key: "liftsafety_Z", unit: "kN" },
      { tex: String.raw`\alpha`, key: "liftsafety_alpha", unit: "°" },
      FRICTION,
    ],
  },
  longest: {
    tex: String.raw`S = \frac{V^2}{81\,144} + 0.84`,
    symbols: [{ tex: "S", key: "liftsafety_S", unit: "ft" }, FEET_A_MINUTE],
  },
  shortest: {
    tex: String.raw`S' = \frac{V^2}{231\,840}`,
    symbols: [{ tex: "S'", key: "liftsafety_S1", unit: "ft" }, FEET_A_MINUTE],
  },
  energy: {
    tex: String.raw`m\,g\,H = F \left( \tfrac{1}{2}\,s + r \right)`,
    symbols: [
      { tex: "m", key: "liftsafety_m", unit: "kg" },
      GRAVITY,
      { tex: "H", key: "liftsafety_H", unit: "m" },
      { tex: "F", key: "liftsafety_F", unit: "N" },
      { tex: "s", key: "liftsafety_s", unit: "m" },
      { tex: "r", key: "liftsafety_r", unit: "m" },
    ],
  },
});
