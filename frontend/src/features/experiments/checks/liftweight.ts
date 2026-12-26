import { exhibitChecks } from "../check-types";
import cases from "./liftweight.json";

const CAR = { tex: "P", key: "liftweight_P", unit: "kg" };
const RATED = { tex: "Q", key: "liftweight_Q", unit: "kg" };
const WEIGHT = { tex: "W", key: "liftweight_W", unit: "kg" };
const FRICTION = { tex: String.raw`\rho`, key: "liftweight_rho" };
const GRAVITY = { tex: "g", key: "liftweight_g", unit: "m/s²" };
const SPEED = { tex: "v", key: "liftweight_v", unit: "m/s" };
const EFFICIENCY = { tex: String.raw`\eta`, key: "liftweight_eta" };
const POWER = { tex: "N", key: "liftweight_N", unit: "W" };

export const CHECKS = exhibitChecks(cases, {
  grip: {
    tex: String.raw`e^{f\alpha},\quad f = \frac{\mu}{\sin(\gamma/2)}`,
    symbols: [
      { tex: "f", key: "liftweight_f" },
      { tex: String.raw`\alpha`, key: "liftweight_alpha", unit: "rad" },
      { tex: String.raw`\mu`, key: "liftweight_mu" },
      { tex: String.raw`\gamma`, key: "liftweight_gamma", unit: "rad" },
    ],
  },
  stop: {
    tex: String.raw`\frac{T_1}{T_2} = \frac{(P+Q)\,(g+a)}{W\,(g-a)}`,
    symbols: [
      { tex: "T_1", key: "liftweight_T1", unit: "N" },
      { tex: "T_2", key: "liftweight_T2", unit: "N" },
      CAR,
      RATED,
      GRAVITY,
      { tex: "a", key: "liftweight_a", unit: "m/s²" },
      WEIGHT,
    ],
  },
  half: { tex: String.raw`W = P + \frac{Q}{2}`, symbols: [WEIGHT, CAR, RATED] },
  up: {
    tex: String.raw`N = (P - W + \rho\,Q)\,g\,v\,\eta`,
    symbols: [POWER, CAR, WEIGHT, FRICTION, RATED, GRAVITY, SPEED, EFFICIENCY],
  },
  down: {
    tex: String.raw`N = \frac{(W - P + \rho\,Q)\,g\,v}{\eta}`,
    symbols: [POWER, WEIGHT, CAR, FRICTION, RATED, GRAVITY, SPEED, EFFICIENCY],
  },
  even: {
    tex: String.raw`N = \frac{\rho\,Q\,g\,v}{\eta}`,
    symbols: [POWER, FRICTION, RATED, GRAVITY, SPEED, EFFICIENCY],
  },
});
