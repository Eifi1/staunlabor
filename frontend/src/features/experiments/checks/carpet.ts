import { exhibitChecks } from "../check-types";
import cases from "./carpet.json";

const SPEED = { tex: "v", key: "carpet_v", unit: "m/s" };
const GRAVITY = { tex: "g", key: "carpet_g", unit: "m/s²" };
const RADIUS = { tex: "R", key: "carpet_R", unit: "m" };
const LENGTH = { tex: "L", key: "carpet_L", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  half: { tex: String.raw`v = \sqrt{\tfrac{14}{3}\,g\,R}`, symbols: [SPEED, GRAVITY, RADIUS] },
  quarter: {
    tex: String.raw`\frac{m}{M} = \left(\frac{R/2}{R}\right)^{2}`,
    symbols: [{ tex: "m", key: "carpet_m", unit: "kg" }, { tex: "M", key: "carpet_M", unit: "kg" }, RADIUS],
  },
  radius: {
    tex: String.raw`\pi R^2 = L\,d`,
    symbols: [RADIUS, LENGTH, { tex: "d", key: "carpet_d", unit: "m" }],
  },
  time: {
    tex: String.raw`t = \frac{L}{g R}\,\sqrt{\tfrac{7}{6}\,g\,R}`,
    symbols: [{ tex: "t", key: "carpet_t", unit: "s" }, LENGTH, GRAVITY, RADIUS],
  },
  nudge: {
    tex: String.raw`\begin{aligned} \tfrac{3}{4}\,v_0^2 = {} & C g \left(x - \tfrac{x^2}{2L}\right) \\ & {} - g R\left(1 - \left(1 - \tfrac{x}{L}\right)^{3/2}\right) \end{aligned}`,
    symbols: [
      { tex: "v_0", key: "carpet_v0", unit: "m/s" },
      { tex: "C", key: "carpet_C" },
      GRAVITY,
      { tex: "x", key: "carpet_x", unit: "m" },
      LENGTH,
      RADIUS,
    ],
  },
});
