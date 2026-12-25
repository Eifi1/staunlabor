import { exhibitChecks } from "../check-types";
import cases from "./drain.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  lautrup: {
    tex: String.raw`L - h_0 = \frac{1}{g}\int_0^\infty \frac{v^2}{s}\,\mathrm{d}s = k\,\frac{\Omega^2 c^2}{g}, \quad k = \int_0^\infty \frac{\left(1 - e^{-s^2}\right)^2}{s^3}\,\mathrm{d}s = 0.693147, \quad c = 1\ \text{cm},\ \Omega = 63\ \text{s}^{-1}`,
    symbols: [
      { tex: "L - h_0", key: "drain_depth", unit: "m" },
      { tex: "k", key: "drain_k" },
      { tex: String.raw`\Omega`, key: "drain_Omega", unit: "1/s" },
      { tex: "c", key: "drain_c", unit: "m" },
      { tex: "v", key: "drain_v", unit: "m/s" },
      G,
    ],
  },
  surface: {
    tex: String.raw`h(r) = L - \frac{1}{g}\int_r^\infty \frac{v^2}{s}\,\mathrm{d}s, \quad v(s) = \frac{\Gamma}{2\pi s}\left(1 - e^{-a s^2/(2\nu_t)}\right), \quad r = 1\ \text{cm}`,
    symbols: [
      { tex: "h", key: "drain_h", unit: "m" },
      { tex: "L", key: "drain_L", unit: "m" },
      { tex: "v", key: "drain_v", unit: "m/s" },
      { tex: String.raw`\Gamma`, key: "drain_Gamma", unit: "m²/s" },
      { tex: "a", key: "drain_a", unit: "1/s" },
      { tex: String.raw`\nu_t`, key: "drain_nut", unit: "m²/s" },
      { tex: "r, s", key: "drain_r", unit: "m" },
      G,
    ],
  },
  odgaard: {
    tex: String.raw`H_D = \frac{1}{g}\left(\frac{\Gamma}{2\pi}\right)^2 \int_0^\infty \left(1 - e^{-a r^2/(2\nu_t)}\right)^2 r^{-3}\,\mathrm{d}r, \quad a = \frac{2Q}{\pi D^2 H}, \quad \nu_t = \nu + k\,\Gamma`,
    symbols: [
      { tex: "H_D", key: "drain_HD", unit: "m" },
      { tex: String.raw`\Gamma`, key: "drain_Gamma", unit: "m²/s" },
      { tex: "a", key: "drain_a", unit: "1/s" },
      { tex: String.raw`\nu_t`, key: "drain_nut", unit: "m²/s" },
      { tex: "Q", key: "drain_Q", unit: "m³/s" },
      { tex: "D", key: "drain_D", unit: "m" },
      { tex: "H", key: "drain_H", unit: "m" },
      { tex: String.raw`\nu`, key: "drain_nu", unit: "m²/s" },
      { tex: "k", key: "drain_kO" },
      { tex: "r", key: "drain_r", unit: "m" },
      G,
    ],
  },
  core: {
    tex: String.raw`V_\theta = \frac{\Gamma}{2\pi r}\left[1 - e^{-1.25\,r^2/r_c^2}\right] = \frac{\Gamma}{2\pi r}\left[1 - e^{-a r^2/(2\nu_t)}\right] \ \Rightarrow\ r_c = \sqrt{\frac{2.5\,\nu_t}{a}}`,
    symbols: [
      { tex: String.raw`V_\theta`, key: "drain_v", unit: "m/s" },
      { tex: "r_c", key: "drain_rc", unit: "m" },
      { tex: String.raw`\Gamma`, key: "drain_Gamma", unit: "m²/s" },
      { tex: "a", key: "drain_a", unit: "1/s" },
      { tex: String.raw`\nu_t`, key: "drain_nut", unit: "m²/s" },
      { tex: "r", key: "drain_r", unit: "m" },
    ],
  },
  burgers: {
    tex: String.raw`v_\theta = \frac{\Gamma}{2\pi r}\left(1 - e^{-\alpha r^2/(2\nu)}\right), \quad \alpha = \frac{2Q}{\pi D^2 H}, \quad \nu \to \nu_t = \nu + k\,\Gamma, \quad r = 1\ \text{cm}`,
    symbols: [
      { tex: String.raw`v_\theta`, key: "drain_v", unit: "m/s" },
      { tex: String.raw`\alpha`, key: "drain_alpha", unit: "1/s" },
      { tex: String.raw`\Gamma`, key: "drain_Gamma", unit: "m²/s" },
      { tex: String.raw`\nu, \nu_t`, key: "drain_nut", unit: "m²/s" },
      { tex: "Q", key: "drain_Q", unit: "m³/s" },
      { tex: "D", key: "drain_D", unit: "m" },
      { tex: "H", key: "drain_H", unit: "m" },
      { tex: "k", key: "drain_kO" },
      { tex: "r", key: "drain_r", unit: "m" },
    ],
  },
  bucket: {
    tex: String.raw`z(r) = \alpha r^2 + d, \quad \alpha = \frac{\omega^2}{2g}, \qquad z(R) - z(0) = \alpha R^2, \quad \omega = \frac{v_R}{R}`,
    symbols: [
      { tex: "z", key: "drain_z", unit: "m" },
      { tex: String.raw`\alpha`, key: "drain_alphaP", unit: "1/m" },
      { tex: "d", key: "drain_d", unit: "m" },
      { tex: String.raw`\omega`, key: "drain_omega", unit: "1/s" },
      { tex: "R", key: "drain_R", unit: "m" },
      { tex: "v_R", key: "drain_vR", unit: "m/s" },
      G,
    ],
  },
});
