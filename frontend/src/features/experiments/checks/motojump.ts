import { exhibitChecks } from "../check-types";
import cases from "./motojump.json";

const WHEEL = { tex: "J", key: "motojump_J", unit: "kg·m²" };
const BODY = { tex: "I", key: "motojump_I", unit: "kg·m²" };
const SPEED = { tex: "v", key: "motojump_v", unit: "m/s" };
const RADIUS = { tex: "r", key: "motojump_r", unit: "m" };
const RATE = { tex: "q_0", key: "motojump_q0", unit: "rad/s" };
const RAMP = { tex: String.raw`\alpha`, key: "motojump_alpha", unit: "°" };
const FLIGHT = { tex: "T", key: "motojump_T", unit: "s" };
const TORQUE = { tex: "M", key: "motojump_M", unit: "N·m" };

export const CHECKS = exhibitChecks(cases, {
  flight: {
    tex: String.raw`T = \frac{2\,v\,\sin\alpha}{g}`,
    symbols: [FLIGHT, SPEED, RAMP, { tex: "g", key: "motojump_g", unit: "m/s²" }],
  },
  rolling: {
    tex: String.raw`n = \frac{v}{2\pi\,r}`,
    symbols: [{ tex: "n", key: "motojump_n", unit: "1/s" }, SPEED, RADIUS],
  },
  budget: {
    tex: String.raw`\Delta q = \frac{J\,\Delta\omega}{I}`,
    symbols: [
      { tex: String.raw`\Delta q`, key: "motojump_dq", unit: "rad/s" },
      WHEEL,
      { tex: String.raw`\Delta\omega`, key: "motojump_domega", unit: "rad/s" },
      BODY,
    ],
  },
  reaction: {
    tex: String.raw`\dot q = \frac{M}{I}`,
    symbols: [{ tex: String.raw`\dot q`, key: "motojump_qdot", unit: "rad/s²" }, TORQUE, BODY],
  },
  kept: {
    tex: String.raw`D = J\,\frac{v}{r} - I\,q_0`,
    symbols: [{ tex: "D", key: "motojump_D", unit: "kg·m²/s" }, WHEEL, SPEED, RADIUS, BODY, RATE],
  },
  landing: {
    tex: String.raw`\theta_T = \alpha + \int_0^T q\,\mathrm{d}t`,
    symbols: [
      { tex: String.raw`\theta_T`, key: "motojump_theta", unit: "°" },
      RAMP,
      { tex: "q", key: "motojump_q", unit: "rad/s" },
      FLIGHT,
      { tex: "t", key: "motojump_t", unit: "s" },
    ],
  },
});
