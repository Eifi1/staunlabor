import { exhibitChecks } from "../check-types";
import cases from "./magnetpendulum.json";

const TAU = { tex: String.raw`\tau`, key: "magnetpendulum_tau", unit: "s" };
const SWING = { tex: String.raw`\omega_0`, key: "magnetpendulum_omega" };
const PLACE = { tex: "x", key: "magnetpendulum_x" };
const REACH = { tex: "a", key: "magnetpendulum_a" };
const HEIGHT = { tex: "d", key: "magnetpendulum_d" };
/** The force along the line through magnet A and the middle, naught where a ball can stand. */
const FORCE = String.raw`\begin{aligned} 0 = {}&-\omega_0^2\,x \\[4pt] &+ \frac{a - x}{\left((a - x)^2 + d^2\right)^{3/2}} \\[4pt] &- \frac{a + 2x}{\left((\frac a2 + x)^2 + \frac14 + d^2\right)^{3/2}} \end{aligned}`;

export const CHECKS = exhibitChecks(cases, {
  settle: {
    tex: String.raw`t = 94\,\tau`,
    symbols: [{ tex: "t", key: "magnetpendulum_t", unit: "s" }, TAU],
  },
  band: {
    tex: String.raw`n = 1`,
    symbols: [{ tex: "n", key: "magnetpendulum_n" }],
  },
  three: {
    tex: String.raw`N = 3`,
    symbols: [{ tex: "N", key: "magnetpendulum_N" }],
  },
  half: {
    tex: String.raw`t_{1/2} = \frac{\ln 2}{\alpha}\,\tau`,
    symbols: [
      { tex: "t_{1/2}", key: "magnetpendulum_half", unit: "s" },
      { tex: String.raw`\alpha`, key: "magnetpendulum_alpha" },
      TAU,
    ],
  },
  rest: { tex: FORCE, symbols: [SWING, PLACE, REACH, HEIGHT] },
  balance: { tex: FORCE, symbols: [SWING, PLACE, REACH, HEIGHT] },
});
