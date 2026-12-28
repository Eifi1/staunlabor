import { exhibitChecks } from "../check-types";
import cases from "./loopingpendulum.json";

const NUT = { tex: "m", key: "loopingpendulum_m", unit: "kg" };
const MUG = { tex: "M", key: "loopingpendulum_M", unit: "kg" };
const FRICTION = { tex: String.raw`\mu`, key: "loopingpendulum_mu" };
const GRAVITY = { tex: "g", key: "loopingpendulum_g", unit: "m/s²" };
const DROP = { tex: "s", key: "loopingpendulum_s", unit: "m" };
const FREE = { tex: String.raw`\ell_h`, key: "loopingpendulum_l", unit: "m" };
const ANGLE = { tex: String.raw`\theta_h`, key: "loopingpendulum_theta", unit: "rad" };
const RADIUS = { tex: "R", key: "loopingpendulum_R", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  drop: {
    tex: String.raw`s = 0.37\ \text{m}`,
    symbols: [DROP],
  },
  stop: {
    tex: String.raw`t_h = 0.38\ \text{s}`,
    symbols: [{ tex: "t_h", key: "loopingpendulum_t", unit: "s" }],
  },
  wound: {
    tex: String.raw`n = \frac{1}{2\pi}\left(\theta_h + \frac{\ell_h - 1\ \text{cm}}{R}\right)`,
    symbols: [{ tex: "n", key: "loopingpendulum_n" }, ANGLE, FREE, RADIUS],
  },
  straight: {
    tex: String.raw`\begin{aligned} a &= g\,\frac{M - m\,e^{\mu\pi}}{M + m\,e^{\mu\pi}} \\ t &= \sqrt{2h/a} \end{aligned}`,
    symbols: [
      { tex: "a", key: "loopingpendulum_a", unit: "m/s²" },
      GRAVITY,
      MUG,
      NUT,
      FRICTION,
      { tex: "t", key: "loopingpendulum_tf", unit: "s" },
      { tex: "h", key: "loopingpendulum_h", unit: "m" },
    ],
  },
  alone: {
    tex: String.raw`n = \frac{\ln(M/m)}{2\pi\,\mu}`,
    symbols: [{ tex: "n", key: "loopingpendulum_n" }, MUG, NUT, FRICTION],
  },
  energy: {
    tex: String.raw`E_m + Q + W = M\,g\,s`,
    symbols: [
      { tex: "E_m", key: "loopingpendulum_Em", unit: "J" },
      { tex: "Q", key: "loopingpendulum_Q", unit: "J" },
      { tex: "W", key: "loopingpendulum_W", unit: "J" },
      MUG,
      GRAVITY,
      DROP,
    ],
  },
});
