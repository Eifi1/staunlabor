import { exhibitChecks } from "../check-types";
import cases from "./rattleback.json";

export const CHECKS = exhibitChecks(cases, {
  pitch: {
    tex: String.raw`f_p = \frac{\omega_p}{2\pi} = \frac{1.44}{2\pi}\sqrt{\frac{g}{a}}, \qquad \omega_{p}^2 = \tfrac12\Bigl[H_{11} + H_{22} + \sqrt{(H_{11} - H_{22})^2 + 4H_{12}^2}\Bigr]`,
    symbols: [
      { tex: "f_p", key: "rattleback_fp", unit: "Hz" },
      { tex: String.raw`\omega_p`, key: "rattleback_omega_p", unit: "rad/s" },
      { tex: "g", key: "rattleback_g", unit: "m/s²" },
      { tex: "a", key: "rattleback_a", unit: "m" },
      { tex: "H", key: "rattleback_H", unit: "1/s²" },
    ],
  },
  roll: {
    tex: String.raw`f_r = \frac{\omega_r}{2\pi} = \frac{0.602}{2\pi}\sqrt{\frac{g}{a}}, \qquad \omega_{r}^2 = \tfrac12\Bigl[H_{11} + H_{22} - \sqrt{(H_{11} - H_{22})^2 + 4H_{12}^2}\Bigr]`,
    symbols: [
      { tex: "f_r", key: "rattleback_fr", unit: "Hz" },
      { tex: String.raw`\omega_r`, key: "rattleback_omega_r", unit: "rad/s" },
      { tex: "g", key: "rattleback_g", unit: "m/s²" },
      { tex: "a", key: "rattleback_a", unit: "m" },
      { tex: "H", key: "rattleback_H", unit: "1/s²" },
    ],
  },
  torque: {
    tex: String.raw`K_p = -\tfrac12\sin 2\xi\,\Bigl(\frac1\beta - \frac1\alpha\Bigr)\Bigl(\frac1\varphi - \frac1\theta\Bigr)\frac{\omega_p^2}{\omega_p^2 - \omega_r^2} = 0.553`,
    symbols: [
      { tex: "K_p", key: "rattleback_Kp" },
      { tex: String.raw`\xi`, key: "rattleback_xi", unit: "°" },
      { tex: String.raw`\alpha, \beta`, key: "rattleback_alpha_beta" },
      { tex: String.raw`\theta, \varphi`, key: "rattleback_theta_phi" },
      { tex: String.raw`\omega_p, \omega_r`, key: "rattleback_omega_pr", unit: "rad/s" },
    ],
  },
  wrong_way: {
    tex: String.raw`t_r = 112\,\tilde t, \qquad \tilde t = \sqrt{\frac{a}{g}} = \sqrt{\frac{0.01\ \text{m}}{9.80665\ \text{m/s}^2}} = 31.93\ \text{ms}`,
    symbols: [
      { tex: "t_r", key: "rattleback_tr", unit: "s" },
      { tex: String.raw`\tilde t`, key: "rattleback_t_unit", unit: "s" },
      { tex: "a", key: "rattleback_a", unit: "m" },
      { tex: "g", key: "rattleback_g", unit: "m/s²" },
    ],
  },
  right_way: {
    tex: String.raw`t_r = 810\,\tilde t, \qquad \tilde t = \sqrt{\frac{a}{g}} = 31.93\ \text{ms}`,
    symbols: [
      { tex: "t_r", key: "rattleback_tr", unit: "s" },
      { tex: String.raw`\tilde t`, key: "rattleback_t_unit", unit: "s" },
      { tex: "a", key: "rattleback_a", unit: "m" },
      { tex: "g", key: "rattleback_g", unit: "m/s²" },
    ],
  },
  energy: {
    tex: String.raw`\frac{E}{M g a} = \tfrac12\bigl(\alpha\,\omega_{x0}^2 + \beta\,\omega_{y0}^2 + \gamma\,\omega_{z0}^2\bigr), \qquad (\omega_{x0}, \omega_{y0}, \omega_{z0}) = (0.01\cos\psi_p,\ 0.01\sin\psi_p,\ -0.1)\sqrt{\frac ga}`,
    symbols: [
      { tex: "E", key: "rattleback_E", unit: "J" },
      { tex: "M", key: "rattleback_M", unit: "kg" },
      { tex: String.raw`\omega_{x0}, \omega_{y0}, \omega_{z0}`, key: "rattleback_omega0", unit: "rad/s" },
      { tex: String.raw`\alpha, \beta`, key: "rattleback_alpha_beta" },
      { tex: String.raw`\gamma`, key: "rattleback_gamma" },
      { tex: String.raw`\psi_p`, key: "rattleback_psi_p", unit: "°" },
    ],
  },
});
