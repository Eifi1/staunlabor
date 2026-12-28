import { exhibitChecks } from "../check-types";
import cases from "./ollie.json";

const LEVER = { tex: "L", key: "ollie_L", unit: "m" };
const MASS = { tex: "m", key: "ollie_m", unit: "kg" };
const INERTIA = { tex: "I", key: "ollie_I", unit: "kg·m²" };
const BLOW = { tex: "P", key: "ollie_P", unit: "N·s" };
const TAIL = { tex: "v", key: "ollie_v", unit: "m/s" };
const GRAVITY = { tex: "g", key: "ollie_g", unit: "m/s²" };
const AFTER = { tex: String.raw`\omega_1`, key: "ollie_omega1", unit: "rad/s" };
const BEFORE = { tex: String.raw`\omega_0`, key: "ollie_omega0", unit: "rad/s" };
const ROSE = { tex: "u_0", key: "ollie_u0", unit: "m/s" };
const RISES = { tex: "u_1", key: "ollie_u1", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  turning: {
    tex: String.raw`\omega_1 = \omega_0 - \frac{L\,P}{I}`,
    symbols: [AFTER, BEFORE, LEVER, BLOW, INERTIA],
  },
  rise: {
    tex: String.raw`u_1 = u_0 + \frac{P}{m}`,
    symbols: [RISES, ROSE, BLOW, MASS],
  },
  loss: {
    tex: String.raw`W = \frac{1 - e^2}{2} \cdot \frac{v^2}{\frac{1}{m} + \frac{L^2}{I}}`,
    symbols: [{ tex: "W", key: "ollie_W", unit: "J" }, { tex: "e", key: "ollie_e" }, TAIL, MASS, LEVER, INERTIA],
  },
  rider: {
    tex: String.raw`u_R = \sqrt{2\,g\,h}`,
    symbols: [{ tex: "u_R", key: "ollie_uR", unit: "m/s" }, GRAVITY, { tex: "h", key: "ollie_h", unit: "m" }],
  },
  kept: {
    tex: String.raw`\begin{aligned} & I\,\omega_0 + m\,L\,u_0 \\ &= I\,\omega_1 + m\,L\,u_1 \end{aligned}`,
    symbols: [INERTIA, BEFORE, MASS, LEVER, ROSE, AFTER, RISES],
  },
  level: {
    tex: String.raw`\begin{aligned} m\,\ddot y &= N\,(\mu\sin\theta - \cos\theta) \\ &\quad - m\,g \end{aligned}`,
    symbols: [
      MASS,
      { tex: "y", key: "ollie_y", unit: "m" },
      { tex: "N", key: "ollie_N", unit: "N" },
      { tex: String.raw`\mu`, key: "ollie_mu" },
      { tex: String.raw`\theta`, key: "ollie_theta", unit: "rad" },
      GRAVITY,
    ],
  },
});
