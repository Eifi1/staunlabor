import { exhibitChecks } from "../check-types";
import cases from "./racket.json";

export const CHECKS = exhibitChecks(cases, {
  moments: {
    tex: String.raw`I_x = \frac{1}{12}\,m\,(h^2 + d^2)`,
    symbols: [
      { tex: "I_x", key: "racket_Ix", unit: "kg·m²" },
      { tex: "m", key: "racket_m", unit: "kg" },
      { tex: "h, d", key: "racket_hd", unit: "m" },
    ],
  },
  growth: {
    tex: String.raw`\lambda^2 = \frac{(I_z - I_x)(I_x - I_y)}{I_y\,I_z}\,\omega_1^2, \qquad \varepsilon_y = \varepsilon_{y0}\,e^{\lambda t}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "racket_lambda", unit: "1/s" },
      { tex: "I_x, I_y, I_z", key: "racket_Ixyz", unit: "kg·m²" },
      { tex: String.raw`\omega_1`, key: "racket_omega1", unit: "rad/s" },
      { tex: String.raw`\varepsilon_y`, key: "racket_epsy", unit: "rad/s" },
      { tex: "t", key: "racket_t", unit: "s" },
    ],
  },
  swing: {
    tex: String.raw`\ddot\omega_1 + k\,\omega_1 = 0, \quad k = \frac{\Theta_1 - \Theta_3}{\Theta_2}\,\frac{\Theta_2 - \Theta_3}{\Theta_1}\,\omega_3^2 \ \Rightarrow\ T = \frac{2\pi}{\sqrt{k}}`,
    symbols: [
      { tex: "k", key: "racket_k_linear", unit: "1/s²" },
      { tex: String.raw`\Theta_1, \Theta_2, \Theta_3`, key: "racket_theta_spun", unit: "kg·m²" },
      { tex: String.raw`\omega_3`, key: "racket_omega3", unit: "rad/s" },
      { tex: "T", key: "racket_T_swing", unit: "s" },
    ],
  },
  period: {
    tex: String.raw`T = \frac{4K}{a}, \quad a = \sqrt{\frac{(\Theta_2 - \Theta_3)(2\Theta_1 E - L^2)}{\Theta_1\Theta_2\Theta_3}}, \quad k = \sqrt{\frac{\Theta_1 - \Theta_2}{\Theta_2 - \Theta_3}\,\frac{L^2 - 2\Theta_3 E}{2\Theta_1 E - L^2}}, \quad K = \int_0^{\pi/2}\frac{\mathrm{d}\theta}{\sqrt{1 - k^2\sin^2\theta}}`,
    symbols: [
      { tex: "T", key: "racket_T", unit: "s" },
      { tex: "a", key: "racket_a_rate", unit: "1/s" },
      { tex: "k, K", key: "racket_kK" },
      { tex: String.raw`\Theta_1 > \Theta_2 > \Theta_3`, key: "racket_theta", unit: "kg·m²" },
      { tex: "E, L", key: "racket_EL" },
    ],
  },
  turns: {
    tex: String.raw`\Delta\varphi = \int_{-\pi/2}^{\pi/2} \frac{1 - b\cos^2\psi}{\sqrt{(a + b\cos^2\psi)(c + b\cos^2\psi)}}\,\mathrm{d}\psi, \quad a = \frac{I_y}{I_z} - 1,\ b = 1 - \frac{I_y}{I_x},\ c = \frac{2I_y H}{J^2} - 1`,
    symbols: [
      { tex: String.raw`\Delta\varphi`, key: "racket_dphi", unit: "rad" },
      { tex: String.raw`\psi`, key: "racket_psi", unit: "rad" },
      { tex: "I_z < I_y < I_x", key: "racket_Izyx", unit: "kg·m²" },
      { tex: "H, J", key: "racket_HJ" },
      { tex: "a, b, c", key: "racket_abc" },
    ],
  },
  ideal: {
    tex: String.raw`\Delta\psi = \pi - 2\varepsilon_0, \quad \frac{\sqrt{1 + \frac{b}{a}\sin^2\varepsilon_0} - \cos\varepsilon_0}{\sqrt{1 + \frac{b}{a}\sin^2\varepsilon_0} + \cos\varepsilon_0} = e^{-2\sqrt{ab}\left[\pi + \arcsin\left(\sqrt{\frac{b}{a + b}}\cos\varepsilon_0\right)\right]}`,
    symbols: [
      { tex: String.raw`\Delta\psi`, key: "racket_dpsi", unit: "rad" },
      { tex: String.raw`\varepsilon_0`, key: "racket_eps0", unit: "rad" },
      { tex: "a, b", key: "racket_ab" },
    ],
  },
});
