import { exhibitChecks } from "../check-types";
import cases from "./wallrider.json";

const LEAST = { tex: String.raw`v_0`, key: "wallrider_v0", unit: "m/s" };
const RADIUS = { tex: "R", key: "wallrider_R", unit: "m" };
const CIRCLE = { tex: "r", key: "wallrider_r", unit: "m" };
const GRAVITY = { tex: "g", key: "wallrider_g", unit: "m/s²" };
const GRIP = { tex: String.raw`\mu`, key: "wallrider_mu" };
const LEAN = { tex: String.raw`\varphi`, key: "wallrider_phi", unit: "°" };
const PUSH = { tex: "n", key: "wallrider_n" };
const SPEED = { tex: "v", key: "wallrider_v", unit: "m/s" };
const HEIGHT = { tex: "h", key: "wallrider_h", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  carnival: {
    tex: String.raw`v_0 = \sqrt{\frac{g\,R}{\mu}}`,
    symbols: [LEAST, GRAVITY, RADIUS, GRIP],
  },
  equal: {
    tex: String.raw`\sqrt{1 + n^2} = \sqrt{2}, \quad n = \frac{1}{\mu} = 1`,
    symbols: [PUSH, GRIP],
  },
  half_right: {
    tex: String.raw`\tan\varphi = \frac{1}{n} = \mu = 1`,
    symbols: [LEAN, PUSH, GRIP],
  },
  record: {
    tex: String.raw`n = \frac{v^2\,r}{R^2\,g}`,
    symbols: [PUSH, SPEED, CIRCLE, RADIUS, GRAVITY],
  },
  least: {
    tex: String.raw`\begin{gathered} \mu\,\frac{v_0^2\,r}{R^2} = g \\ r = R - h\cos\varphi \end{gathered}`,
    symbols: [GRIP, LEAST, CIRCLE, RADIUS, GRAVITY, HEIGHT, LEAN],
  },
  slide: {
    tex: String.raw`\begin{gathered} a = g - \mu\,\frac{v^2\,r}{R^2} \\ s = \tfrac{1}{2}\,a\,t^2 \end{gathered}`,
    symbols: [
      { tex: "a", key: "wallrider_a", unit: "m/s²" },
      GRAVITY,
      GRIP,
      SPEED,
      CIRCLE,
      RADIUS,
      { tex: "s", key: "wallrider_s", unit: "m" },
      { tex: "t", key: "wallrider_t", unit: "s" },
    ],
  },
});
