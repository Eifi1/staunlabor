import { exhibitChecks } from "../check-types";
import cases from "./firewheel.json";

const ROCKETS = { tex: "n", key: "firewheel_n" };
const THRUST = { tex: "F", key: "firewheel_F", unit: "N" };
const RADIUS = { tex: "R", key: "firewheel_R", unit: "m" };
const DRAG = { tex: "C", key: "firewheel_C" };
const FACE = { tex: "A", key: "firewheel_A", unit: "m²" };
const DENSITY = { tex: String.raw`\varrho`, key: "firewheel_rho", unit: "kg/m³" };
const GAS = { tex: "u", key: "firewheel_u", unit: "m/s" };
const BEFORE = { tex: "m_0", key: "firewheel_m0", unit: "kg" };
const AFTER = { tex: "m_1", key: "firewheel_m1", unit: "kg" };

export const CHECKS = exhibitChecks(cases, {
  torque: {
    tex: String.raw`M = n\,F\,R = 2 \cdot 4.74 \cdot 0.3`,
    symbols: [{ tex: "M", key: "firewheel_M", unit: "N·m" }, ROCKETS, THRUST, RADIUS],
  },
  air: {
    tex: String.raw`v = \sqrt{\frac{2\,F}{\varrho\,C\,A}}`,
    symbols: [{ tex: "v", key: "firewheel_v", unit: "m/s" }, THRUST, DENSITY, DRAG, FACE],
  },
  vacuum: {
    tex: String.raw`v = u\,\ln\frac{m_0}{m_1}`,
    symbols: [{ tex: "v", key: "firewheel_v", unit: "m/s" }, GAS, BEFORE, AFTER],
  },
  one: {
    tex: String.raw`q = \frac{\omega_1}{\omega_2} = \sqrt{\frac{F\,R}{2\,F\,R}}`,
    symbols: [
      { tex: "q", key: "firewheel_q" },
      { tex: String.raw`\omega_1`, key: "firewheel_omega1", unit: "1/s" },
      { tex: String.raw`\omega_2`, key: "firewheel_omega2", unit: "1/s" },
      THRUST,
      RADIUS,
    ],
  },
  bar: {
    tex: String.raw`\begin{gathered} q = \sqrt{\frac{A}{A + \tfrac14 d\,R}} \\ \tfrac14 d\,R = 3\,A \end{gathered}`,
    symbols: [{ tex: "q", key: "firewheel_q" }, FACE, { tex: "d", key: "firewheel_d", unit: "m" }, RADIUS],
  },
  coast: {
    tex: String.raw`\begin{gathered} \omega = \frac{u}{R}\,\ln\frac{m_0}{m_1}\left(1 - \frac{M_\text{Z}}{n\,F\,R}\right) \\[4pt] t = t_\text{B} + \frac{2\,m_1\,R^2\,\omega}{M_\text{Z}} \end{gathered}`,
    symbols: [
      { tex: String.raw`\omega`, key: "firewheel_omega", unit: "1/s" },
      GAS,
      RADIUS,
      BEFORE,
      AFTER,
      { tex: String.raw`M_\text{Z}`, key: "firewheel_MZ", unit: "N·m" },
      ROCKETS,
      THRUST,
      { tex: "t", key: "firewheel_t", unit: "s" },
      { tex: String.raw`t_\text{B}`, key: "firewheel_tB", unit: "s" },
    ],
  },
});
