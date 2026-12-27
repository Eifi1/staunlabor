import { exhibitChecks } from "../check-types";
import cases from "./escalator.json";

const STANDING = { tex: "C_s", key: "escalator_Cs", unit: "1/min" };
const WALKING = { tex: "C_w", key: "escalator_Cw", unit: "1/min" };
const BELT = { tex: "v", key: "escalator_v", unit: "m/s" };
const WALK = { tex: "u", key: "escalator_u", unit: "m/s" };
const STEP = { tex: "D", key: "escalator_D", unit: "m" };
const STEPS = { tex: "n_s", key: "escalator_ns" };
const SHARE = { tex: "p", key: "escalator_p" };
const CLEARS = { tex: "Q", key: "escalator_Q", unit: "1/min" };
const HEIGHT = { tex: "h", key: "escalator_h", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  standing: {
    tex: String.raw`C_s = \frac{60\,v}{D\,n_s}`,
    symbols: [STANDING, BELT, STEP, STEPS],
  },
  walking: {
    tex: String.raw`C_w = \frac{60\,(v + u)}{3\,D}`,
    symbols: [WALKING, BELT, WALK, STEP],
  },
  both: {
    tex: String.raw`2\,C_s = \frac{120\,v}{D\,n_s}`,
    symbols: [STANDING, BELT, STEP, STEPS],
  },
  forty: {
    tex: String.raw`Q = \min\left(\frac{C_s}{1 - p},\ \frac{C_w}{p}\right)`,
    symbols: [CLEARS, STANDING, WALKING, SHARE],
  },
  ride: {
    tex: String.raw`t = \frac{h}{v\,\sin 30^\circ}`,
    symbols: [{ tex: "t", key: "escalator_t", unit: "s" }, HEIGHT, BELT],
  },
  walkers: {
    tex: String.raw`N^* = \frac{t - t_w}{\dfrac{30}{Q} - \dfrac{15}{C_s}}`,
    symbols: [
      { tex: "N^*", key: "escalator_Nstar" },
      { tex: "t", key: "escalator_t", unit: "s" },
      { tex: "t_w", key: "escalator_tw", unit: "s" },
      CLEARS,
      STANDING,
    ],
  },
});
