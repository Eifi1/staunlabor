import { exhibitChecks } from "../check-types";
import cases from "./diabolo.json";

const RATE = { tex: String.raw`\Omega`, key: "diabolo_Omega", unit: "rad/s" };
const TORQUE = { tex: "K", key: "diabolo_K", unit: "N·m" };
const ABOUT = { tex: "C", key: "diabolo_C", unit: "kg·m²" };
const ATHWART = { tex: "A", key: "diabolo_A", unit: "kg·m²" };
const SPIN = { tex: String.raw`\omega`, key: "diabolo_omega", unit: "rad/s" };
const TILT = { tex: String.raw`\dot\theta`, key: "diabolo_theta", unit: "rad/s" };
const STICK = { tex: "b", key: "diabolo_b", unit: "m" };
const MASS = { tex: "m", key: "diabolo_m", unit: "kg" };
const GRAVITY = { tex: "g", key: "diabolo_g", unit: "m/s²" };
const OFF = { tex: "e", key: "diabolo_e", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  turn: {
    tex: String.raw`\Omega = \frac{K}{C\,\omega} \qquad K = m\,g\,e`,
    symbols: [RATE, TORQUE, ABOUT, SPIN, MASS, GRAVITY, OFF],
  },
  pull: {
    tex: String.raw`b > 0,\ \omega > 0 \;\Rightarrow\; \dot\theta < 0`,
    symbols: [STICK, SPIN, TILT],
  },
  push: {
    tex: String.raw`b < 0,\ \omega > 0 \;\Rightarrow\; \dot\theta > 0`,
    symbols: [STICK, SPIN, TILT],
  },
  nearer: {
    tex: String.raw`e > 0,\ \omega > 0 \;\Rightarrow\; \Omega > 0`,
    symbols: [OFF, SPIN, RATE],
  },
  sphere: {
    tex: String.raw`\tan\alpha = \sqrt{2} \;\Rightarrow\; C = A`,
    symbols: [{ tex: String.raw`\alpha`, key: "diabolo_alpha", unit: "°" }, ABOUT, ATHWART],
  },
  least: {
    tex: String.raw`\omega_0 = \frac{\sqrt{A\,m\,g\,a}}{C}`,
    symbols: [
      { tex: String.raw`\omega_0`, key: "diabolo_omega0", unit: "rad/s" },
      ATHWART,
      ABOUT,
      MASS,
      GRAVITY,
      { tex: "a", key: "diabolo_a", unit: "m" },
    ],
  },
});
