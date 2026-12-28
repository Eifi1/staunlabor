import { exhibitChecks } from "../check-types";
import cases from "./backspinhoop.json";

const ROLL = { tex: "v", key: "backspinhoop_v", unit: "m/s" };
const START = { tex: "v_0", key: "backspinhoop_v0", unit: "m/s" };
const SPIN = { tex: String.raw`\omega_0`, key: "backspinhoop_omega0", unit: "rad/s" };
const RADIUS = { tex: "R", key: "backspinhoop_R", unit: "m" };
const FRICTION = { tex: String.raw`\mu`, key: "backspinhoop_mu" };
const GRAVITY = { tex: "g", key: "backspinhoop_g", unit: "m/s²" };

export const CHECKS = exhibitChecks(cases, {
  wheel: { tex: String.raw`v = \tfrac{1}{2}\,\omega_0\,R`, symbols: [ROLL, SPIN, RADIUS] },
  grips: {
    tex: String.raw`t = \frac{\omega_0\,R}{2\,\mu\,g}`,
    symbols: [{ tex: "t", key: "backspinhoop_t", unit: "s" }, SPIN, RADIUS, FRICTION, GRAVITY],
  },
  disc: {
    tex: String.raw`v = \frac{\omega_0\,R}{1 + m R^2/I}`,
    symbols: [
      ROLL,
      SPIN,
      RADIUS,
      { tex: "m", key: "backspinhoop_m", unit: "kg" },
      { tex: "I", key: "backspinhoop_I", unit: "kg·m²" },
    ],
  },
  ball: { tex: String.raw`v = \tfrac{5}{7}\,v_0 - \tfrac{2}{7}\,R\,\omega_0`, symbols: [ROLL, START, RADIUS, SPIN] },
  out: {
    tex: String.raw`s = \frac{v_0^2}{2\,\mu\,g}`,
    symbols: [{ tex: "s", key: "backspinhoop_s", unit: "m" }, START, FRICTION, GRAVITY],
  },
  home: { tex: String.raw`v = \tfrac{1}{2}\,(v_0 - R\,\omega_0)`, symbols: [ROLL, START, RADIUS, SPIN] },
});
