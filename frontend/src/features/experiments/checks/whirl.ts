import { exhibitChecks } from "../check-types";
import cases from "./whirl.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  laguerre: {
    tex: String.raw`\omega_1 = \sqrt{x_1\,\frac{g}{\ell}}, \qquad L_3(x_1) = 0, \quad L_3(x) = 1 - 3x + \tfrac32 x^2 - \tfrac16 x^3, \quad \ell = 0.8\ \text{m}`,
    symbols: [
      { tex: String.raw`\omega_1`, key: "whirl_omega1", unit: "rad/s" },
      { tex: "x_1", key: "whirl_x1" },
      { tex: "L_3", key: "whirl_L3" },
      { tex: String.raw`\ell`, key: "whirl_ell", unit: "m" },
      G,
    ],
  },
  third_mode: {
    tex: String.raw`\frac{q_3}{q_1} = \frac{L_0(x_3)}{L_2(x_3)} = \frac{1}{1 - 2x_3 + \tfrac12 x_3^2}, \qquad L_3(x_3) = 0`,
    symbols: [
      { tex: "q_1, q_3", key: "whirl_q13" },
      { tex: "x_3", key: "whirl_x3" },
      { tex: "L_0, L_2, L_3", key: "whirl_Ln" },
    ],
  },
  bound: {
    tex: String.raw`x_{n,1} > \frac{j_{0,1}^2}{\nu}, \quad \nu = 4n + 2, \quad n = 3, \quad j_{0,1} = 2.4048, \qquad \omega_1 = \sqrt{x_{n,1}\,\frac{g}{\ell}}`,
    symbols: [
      { tex: "x_{n,1}", key: "whirl_xn1" },
      { tex: "j_{0,1}", key: "whirl_j01" },
      { tex: String.raw`\nu`, key: "whirl_nu" },
      { tex: "n", key: "whirl_n" },
      { tex: String.raw`\omega_1`, key: "whirl_omega1", unit: "rad/s" },
      { tex: String.raw`\ell`, key: "whirl_ell", unit: "m" },
      G,
    ],
  },
  kolodner: {
    tex: String.raw`\omega_1^2\,\frac{L}{g} = \frac{\sigma_1^2}{4}, \qquad \sigma_1 = 2.4048, \quad L = 2.4\ \text{m}`,
    symbols: [
      { tex: String.raw`\omega_1`, key: "whirl_omega1", unit: "rad/s" },
      { tex: "L", key: "whirl_L", unit: "m" },
      { tex: String.raw`\sigma_1`, key: "whirl_sigma1" },
      G,
    ],
  },
  conical: {
    tex: String.raw`t = 2\pi\sqrt{\frac{L\cos\theta}{g}}, \quad \omega = \frac{2\pi}{t} = 2\sqrt{\frac{g}{L}} \;\Rightarrow\; \cos\theta = \frac14, \qquad r = L\sin\theta`,
    symbols: [
      { tex: "t", key: "whirl_t", unit: "s" },
      { tex: "L", key: "whirl_Lpend", unit: "m" },
      { tex: String.raw`\theta`, key: "whirl_theta", unit: "rad" },
      { tex: String.raw`\omega`, key: "whirl_omega", unit: "rad/s" },
      { tex: "r", key: "whirl_r", unit: "m" },
      G,
    ],
  },
  power: {
    tex: String.raw`\sum_j \tfrac12\,\rho\,c_d\,A\,(\omega r_j)^2\cdot\omega r_j = a\,\omega\,\frac{n\,m\,g\,(y_0 - y_1)}{h_1}, \qquad A = \frac{\pi d^2}{4}`,
    symbols: [
      { tex: String.raw`\rho`, key: "whirl_rho", unit: "kg/m³" },
      { tex: "c_d", key: "whirl_cd" },
      { tex: "A", key: "whirl_A", unit: "m²" },
      { tex: "d", key: "whirl_d", unit: "m" },
      { tex: "r_j", key: "whirl_rj", unit: "m" },
      { tex: String.raw`\omega`, key: "whirl_omega", unit: "rad/s" },
      { tex: "a", key: "whirl_a", unit: "m" },
      { tex: "n, m", key: "whirl_nm", unit: "kg" },
      { tex: "y_0 - y_1", key: "whirl_y", unit: "m" },
      { tex: "h_1", key: "whirl_h1", unit: "m" },
      G,
    ],
  },
});
