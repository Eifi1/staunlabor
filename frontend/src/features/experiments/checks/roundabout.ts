import { exhibitChecks } from "../check-types";
import cases from "./roundabout.json";

const OMEGA = { tex: String.raw`\omega`, key: "roundabout_omega", unit: "rad/s" };
const OMEGA_0 = { tex: String.raw`\omega_0`, key: "roundabout_omega0", unit: "rad/s" };
const TURNS = { tex: "f", key: "roundabout_f", unit: "1/s" };
const TURNS_0 = { tex: "f_0", key: "roundabout_f0", unit: "1/s" };
const DISC = { tex: "M", key: "roundabout_M", unit: "kg" };
const INERTIA = { tex: "I", key: "roundabout_I", unit: "kg·m²" };
const MASS = { tex: "m", key: "roundabout_m", unit: "kg" };
const RADIUS = { tex: "R", key: "roundabout_R", unit: "m" };
const SPEED = { tex: "v", key: "roundabout_v", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  runner: {
    tex: String.raw`\begin{gathered}\omega = \frac{m\,R\,v}{I + m\,R^2} \\ = \frac{400}{500}\ \text{rad/s}\end{gathered}`,
    symbols: [OMEGA, MASS, RADIUS, SPEED, INERTIA],
  },
  middle: {
    tex: String.raw`\begin{gathered}n = n_0\,\frac{I + m\,R^2}{I} \\ = 20\cdot\frac{340.48}{268.8}\end{gathered}`,
    symbols: [
      { tex: "n", key: "roundabout_n", unit: "1/min" },
      { tex: "n_0", key: "roundabout_n0", unit: "1/min" },
      { tex: "I", key: "roundabout_Irest", unit: "kg·m²" },
      MASS,
      RADIUS,
    ],
  },
  grab: {
    tex: String.raw`\begin{gathered}f = f_0\,\frac{M/2}{M/2 + m} \\ = 0.5\cdot\frac{60}{82}\end{gathered}`,
    symbols: [TURNS, TURNS_0, DISC, MASS],
  },
  straight: {
    tex: String.raw`\begin{gathered}m\,R\cdot 0 + I\,\omega_0 \\ = (I + m\,R^2)\,\omega\end{gathered}`,
    symbols: [MASS, RADIUS, INERTIA, OMEGA_0, OMEGA],
  },
  lost: {
    tex: String.raw`\begin{aligned}\Delta E ={}& \tfrac12 I\,\omega_0^2 + \tfrac12 m\,v^2 \\ &- \tfrac12 (I + m\,R^2)\,\omega^2\end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta E`, key: "roundabout_dE", unit: "J" },
      INERTIA,
      OMEGA_0,
      OMEGA,
      MASS,
      SPEED,
      RADIUS,
    ],
  },
  axle: {
    tex: String.raw`\begin{gathered}J = m\,v - m\,\omega\,R \\ = 200 - 80\end{gathered}`,
    symbols: [{ tex: "J", key: "roundabout_J", unit: "N·s" }, MASS, SPEED, OMEGA, RADIUS],
  },
});
