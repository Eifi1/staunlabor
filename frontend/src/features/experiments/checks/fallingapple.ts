import { exhibitChecks } from "../check-types";
import cases from "./fallingapple.json";

const DISTANCE = { tex: "d", key: "fallingapple_d", unit: "m" };
const HEIGHT = { tex: "H", key: "fallingapple_H", unit: "m" };
const SPEED = { tex: "v", key: "fallingapple_v", unit: "m/s" };
const ANGLE = { tex: String.raw`\theta`, key: "fallingapple_theta", unit: "°" };
const GRAVITY = { tex: "g", key: "fallingapple_g", unit: "m/s²" };
const PASSED = { tex: "T", key: "fallingapple_T", unit: "s" };
const GAP = { tex: "a", key: "fallingapple_a", unit: "m" };
const BALL_DRAG = { tex: "k", key: "fallingapple_k", unit: "1/m" };

export const CHECKS = exhibitChecks(cases, {
  time: {
    tex: String.raw`T = \frac{d}{v\,\cos\theta}`,
    symbols: [PASSED, DISTANCE, SPEED, ANGLE],
  },
  meeting: {
    tex: String.raw`y = v\,T\sin\theta - \frac{g\,T^2}{2}`,
    symbols: [{ tex: "y", key: "fallingapple_y", unit: "m" }, SPEED, PASSED, ANGLE, GRAVITY],
  },
  angle: {
    tex: String.raw`\begin{aligned} \tan\theta &= \frac{v^2 - \sqrt{w}}{g\,d} \\[4pt] w &= v^4 - g\,(g d^2 + 2 H v^2) \end{aligned}`,
    symbols: [ANGLE, SPEED, GRAVITY, DISTANCE, HEIGHT, { tex: "w", key: "fallingapple_w", unit: "m⁴/s⁴" }],
  },
  fall: {
    tex: String.raw`\begin{aligned} s &= \frac{u^2}{g}\,\ln\cosh\frac{g\,T}{u} \\[4pt] u &= \sqrt{\frac{2\,m\,g}{\rho\,C\,A}} \end{aligned}`,
    symbols: [
      { tex: "s", key: "fallingapple_s", unit: "m" },
      { tex: "u", key: "fallingapple_u", unit: "m/s" },
      GRAVITY,
      PASSED,
      { tex: "m", key: "fallingapple_m", unit: "kg" },
      { tex: String.raw`\rho`, key: "fallingapple_rho", unit: "kg/m³" },
      { tex: "C", key: "fallingapple_C" },
      { tex: "A", key: "fallingapple_A", unit: "m²" },
    ],
  },
  late: {
    tex: String.raw`a = -g\,\tau\,\Bigl(T - \frac{\tau}{2}\Bigr)`,
    symbols: [GAP, GRAVITY, { tex: String.raw`\tau`, key: "fallingapple_tau", unit: "s" }, PASSED],
  },
  air: {
    tex: String.raw`\begin{aligned} \dot{\vec v} &= \vec g - k\,\lvert\vec v\rvert\,\vec v \\[4pt] a &= y(T) - \bigl(H - s(T)\bigr) \end{aligned}`,
    symbols: [
      { tex: String.raw`\vec v`, key: "fallingapple_vec_v", unit: "m/s" },
      { tex: String.raw`\vec g`, key: "fallingapple_vec_g", unit: "m/s²" },
      BALL_DRAG,
      GAP,
      { tex: "y", key: "fallingapple_y", unit: "m" },
      PASSED,
      HEIGHT,
      { tex: "s", key: "fallingapple_s", unit: "m" },
    ],
  },
});
