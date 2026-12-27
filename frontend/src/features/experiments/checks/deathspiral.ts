import { exhibitChecks } from "../check-types";
import cases from "./deathspiral.json";

const FORCE = { tex: "F", key: "deathspiral_F", unit: "N" };
const OMEGA = { tex: String.raw`\omega`, key: "deathspiral_omega", unit: "rad/s" };

export const CHECKS = exhibitChecks(cases, {
  equal: {
    tex: String.raw`\begin{gathered} F = m\,r\,\omega^2 \\ \omega = \frac{2\pi}{T} \end{gathered}`,
    symbols: [
      FORCE,
      { tex: "m", key: "deathspiral_m", unit: "kg" },
      { tex: "r", key: "deathspiral_r", unit: "m" },
      OMEGA,
      { tex: "T", key: "deathspiral_T", unit: "s" },
    ],
  },
  twins: {
    tex: String.raw`v = \omega\,r`,
    symbols: [{ tex: "v", key: "deathspiral_v", unit: "m/s" }, OMEGA, { tex: "r", key: "deathspiral_r", unit: "m" }],
  },
  ice: {
    tex: String.raw`F_\text{E} = (m_1 + m_2)\,\omega^2\,R`,
    symbols: [
      { tex: String.raw`F_\text{E}`, key: "deathspiral_FE", unit: "N" },
      { tex: "m_1, m_2", key: "deathspiral_ms", unit: "kg" },
      OMEGA,
      { tex: "R", key: "deathspiral_R", unit: "m" },
    ],
  },
  centre: {
    tex: String.raw`r_1 = d\,\frac{m_2}{m_1 + m_2}`,
    symbols: [
      { tex: "r_1", key: "deathspiral_r1", unit: "m" },
      { tex: "d", key: "deathspiral_d", unit: "m" },
      { tex: "m_1, m_2", key: "deathspiral_ms", unit: "kg" },
    ],
  },
  tilt: {
    tex: String.raw`\begin{gathered} \alpha = \arctan\frac{v^2}{g\,r_2} \\ v = \omega\,r_2 \end{gathered}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "deathspiral_alpha", unit: "°" },
      { tex: "v", key: "deathspiral_v", unit: "m/s" },
      { tex: "g", key: "deathspiral_g", unit: "m/s²" },
      { tex: "r_2", key: "deathspiral_r2", unit: "m" },
      OMEGA,
    ],
  },
  closer: {
    tex: String.raw`\begin{gathered} F' = m_2\,\omega'^2\,s\,r_2 \\ \omega' = \frac{\omega}{s^2} \end{gathered}`,
    symbols: [
      { tex: "F'", key: "deathspiral_F1", unit: "N" },
      { tex: "m_2", key: "deathspiral_m2", unit: "kg" },
      { tex: String.raw`\omega, \omega'`, key: "deathspiral_omegas", unit: "rad/s" },
      { tex: "s", key: "deathspiral_s" },
      { tex: "r_2", key: "deathspiral_r2", unit: "m" },
    ],
  },
});
