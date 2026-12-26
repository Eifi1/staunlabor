import { exhibitChecks } from "../check-types";
import cases from "./autopilot.json";

const NEED = { tex: "u_h", key: "autopilot_uh", unit: "%" };
const LEVEL = { tex: "u_0", key: "autopilot_u0", unit: "%" };
const GRAVITY = { tex: "m g", key: "autopilot_mg", unit: "N" };
const ROLLING = { tex: "C_r", key: "autopilot_Cr" };
const AIR = { tex: "k", key: "autopilot_k", unit: "kg/m" };
const SPEED = { tex: "v", key: "autopilot_v", unit: "m/s" };
const PULL = { tex: "F", key: "autopilot_F", unit: "N" };
const SLOPE = { tex: String.raw`\theta`, key: "autopilot_theta", unit: "°" };
const GAIN = { tex: "b", key: "autopilot_b", unit: "m/s²" };
const K_P = { tex: "k_P", key: "autopilot_kP", unit: "%/(m/s)" };
const K_I = { tex: "k_I", key: "autopilot_kI", unit: "%/m" };

export const CHECKS = exhibitChecks(cases, {
  level: {
    tex: String.raw`u_0 = \frac{m g\,C_r + k\,v^2}{F(v)}`,
    symbols: [LEVEL, GRAVITY, ROLLING, AIR, SPEED, PULL],
  },
  gain: {
    tex: String.raw`b = \frac{F(v)}{m}`,
    symbols: [GAIN, PULL, { tex: "m", key: "autopilot_m", unit: "kg" }, SPEED],
  },
  hill: {
    tex: String.raw`u_h = \frac{m g\,(C_r + \sin\theta) + k\,v^2}{F(v)}`,
    symbols: [NEED, GRAVITY, ROLLING, SLOPE, AIR, SPEED, PULL],
  },
  windup: {
    tex: String.raw`t = 25\,\text{s} - 5\,\text{s}`,
    symbols: [{ tex: "t", key: "autopilot_t", unit: "s" }],
  },
  leftover: {
    tex: String.raw`\begin{gathered} k_P\,e = u_h(v) - u_0 \\ v = 20\,\text{m/s} - e \end{gathered}`,
    symbols: [K_P, { tex: "e", key: "autopilot_e", unit: "m/s" }, NEED, LEVEL, SPEED],
  },
  edge: {
    tex: String.raw`\begin{aligned} k_I = {} & (1 + a\,\tau + b\,k_D) \\ & \cdot \frac{a + b\,k_P}{\tau\,b} \end{aligned}`,
    symbols: [
      K_I,
      { tex: "a", key: "autopilot_a", unit: "1/s" },
      { tex: String.raw`\tau`, key: "autopilot_tau", unit: "s" },
      GAIN,
      { tex: "k_D", key: "autopilot_kD", unit: "%/(m/s²)" },
      K_P,
    ],
  },
});
