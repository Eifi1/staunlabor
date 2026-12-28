import { exhibitChecks } from "../check-types";
import cases from "./trickroping.json";

const RADIUS = { tex: "r", key: "trickroping_r", unit: "m" };
const TILT = { tex: String.raw`\theta`, key: "trickroping_theta", unit: "°" };
const TURNING = { tex: String.raw`\omega`, key: "trickroping_omega", unit: "rad/s" };
const GRAVITY = { tex: "g", key: "trickroping_g", unit: "m/s²" };
const ROPE = { tex: "S", key: "trickroping_S", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  radius: {
    tex: String.raw`r = \frac{(2\pi + \sin\theta)\,g}{\omega^2 \cos\theta}`,
    symbols: [RADIUS, TILT, GRAVITY, TURNING],
  },
  pull: {
    tex: String.raw`T = \mu\,\omega^2 r^2`,
    symbols: [
      { tex: "T", key: "trickroping_T", unit: "N" },
      { tex: String.raw`\mu`, key: "trickroping_mu", unit: "kg/m" },
      TURNING,
      RADIUS,
    ],
  },
  tilt: {
    tex: String.raw`\begin{aligned} \frac{1}{\alpha} &= \frac{2\pi + \sin\theta}{\cos\theta}\,\Bigl(\frac{3}{4} + e + \frac{l}{3}\Bigr) \\[4pt] &\quad - \Bigl(1 + e + \frac{l}{2}\Bigr)\tan\theta \end{aligned}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "trickroping_alpha", unit: "rad" },
      TILT,
      { tex: "e", key: "trickroping_e" },
      { tex: "l", key: "trickroping_l" },
    ],
  },
  spoke: {
    tex: String.raw`\frac{L}{2\pi\,r}`,
    symbols: [{ tex: "L", key: "trickroping_L", unit: "m" }, RADIUS],
  },
  share: {
    tex: String.raw`q = \frac{2\pi\,r}{S}`,
    symbols: [{ tex: "q", key: "trickroping_q" }, RADIUS, ROPE],
  },
  slowest: {
    tex: String.raw`\begin{aligned} n_0 &= \min_\theta \frac{1}{2\pi}\sqrt{\frac{g}{S}\,f(\theta)} \\[4pt] f(\theta) &= \frac{2\pi + \sin\theta}{\cos\theta} \\[4pt] &\quad \cdot \Bigl(2\pi + \frac{1}{\sin\theta}\Bigr) \end{aligned}`,
    symbols: [{ tex: "n_0", key: "trickroping_n0", unit: "1/s" }, TILT, GRAVITY, ROPE],
  },
});
