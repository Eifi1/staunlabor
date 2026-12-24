import { exhibitChecks } from "../check-types";
import cases from "./cat.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  alpha: {
    tex: String.raw`\alpha = \frac{I_z}{I_x} = \frac{\tfrac12\,m\,r^2}{\tfrac1{12}\,m\,(3r^2 + h^2)}, \qquad r = 1,\ h = 4`,
    symbols: [
      { tex: String.raw`\alpha`, key: "cat_alpha" },
      { tex: "I_z", key: "cat_Iz", unit: "kg·m²" },
      { tex: "I_x", key: "cat_Ix", unit: "kg·m²" },
      { tex: "m", key: "cat_m", unit: "kg" },
      { tex: "r", key: "cat_r", unit: "m" },
      { tex: "h", key: "cat_h", unit: "m" },
    ],
  },
  flip: {
    tex: String.raw`\delta = 180^\circ - \psi_0, \qquad \psi_0 = 2\,\sin^{-1}\frac{\alpha - \sqrt{1 - \alpha + \alpha^2}}{\alpha - 1}`,
    symbols: [
      { tex: String.raw`\delta`, key: "cat_delta", unit: "°" },
      { tex: String.raw`\psi_0`, key: "cat_psi0", unit: "°" },
      { tex: String.raw`\alpha`, key: "cat_alpha" },
    ],
  },
  round: {
    tex: String.raw`\chi = 2\pi\,\frac{\alpha\,s}{c^2 + \alpha\,s^2}, \qquad s = \sin\frac{\psi}{2},\ c = \cos\frac{\psi}{2},\ \psi = 180^\circ - \delta`,
    symbols: [
      { tex: String.raw`\chi`, key: "cat_chi", unit: "°" },
      { tex: String.raw`\alpha`, key: "cat_alpha" },
      { tex: String.raw`\psi`, key: "cat_psi", unit: "°" },
      { tex: String.raw`\delta`, key: "cat_delta", unit: "°" },
    ],
  },
  spheres: {
    tex: String.raw`\alpha = 1: \qquad \Delta = 360^\circ - 2\pi\,\sin\frac{\psi}{2} = 360^\circ\,\Bigl(1 - \cos\frac{\delta}{2}\Bigr)`,
    symbols: [
      { tex: String.raw`\Delta`, key: "cat_turn", unit: "°" },
      { tex: String.raw`\psi`, key: "cat_psi", unit: "°" },
      { tex: String.raw`\delta`, key: "cat_delta", unit: "°" },
    ],
  },
  zero: {
    tex: String.raw`\vec L = \sum_{i = f,\,b} \Bigl(R_i\,I_i\,R_i^{\mathsf T}\,\vec\omega_i + m_i\,\vec r_i \times \vec v_i\Bigr) = 0`,
    symbols: [
      { tex: String.raw`\vec L`, key: "cat_L", unit: "kg·m²/s" },
      { tex: "R_i", key: "cat_R" },
      { tex: "I_i", key: "cat_I", unit: "kg·m²" },
      { tex: String.raw`\vec\omega_i`, key: "cat_omega", unit: "rad/s" },
      { tex: "m_i", key: "cat_mi", unit: "kg" },
      { tex: String.raw`\vec r_i`, key: "cat_ri", unit: "m" },
      { tex: String.raw`\vec v_i`, key: "cat_vi", unit: "m/s" },
    ],
  },
  drop: {
    tex: String.raw`t = \sqrt{\frac{2d}{g}}, \qquad d = 20\ \text{in} = 0.508\ \text{m}`,
    symbols: [{ tex: "t", key: "cat_t", unit: "s" }, { tex: "d", key: "cat_d", unit: "m" }, G],
  },
});
