import { exhibitChecks } from "../check-types";
import cases from "./tuningfork.json";

export const CHECKS = exhibitChecks(cases, {
  fundamental: {
    tex: String.raw`f_1 = \frac{(\beta_1 L)^2}{2\pi L^2}\sqrt{\frac{E\,I}{\rho\,A}}, \qquad \frac{I}{A} = \frac{b^2}{12}, \qquad \beta_1 L = 0.596864\,\pi`,
    symbols: [
      { tex: "f_1", key: "tuningfork_f1", unit: "Hz" },
      { tex: String.raw`\beta_n L`, key: "tuningfork_betaL" },
      { tex: "L", key: "tuningfork_L", unit: "m" },
      { tex: "E", key: "tuningfork_E", unit: "Pa" },
      { tex: "I", key: "tuningfork_I", unit: "m⁴" },
      { tex: String.raw`\rho`, key: "tuningfork_rho", unit: "kg/m³" },
      { tex: "A", key: "tuningfork_A", unit: "m²" },
      { tex: "b", key: "tuningfork_b", unit: "m" },
    ],
  },
  clang: {
    tex: String.raw`\frac{f_2}{f_1} = \left(\frac{\beta_2 L}{\beta_1 L}\right)^2 = \left(\frac{1.49418}{0.596864}\right)^2`,
    symbols: [
      { tex: "f_n", key: "tuningfork_fn", unit: "Hz" },
      { tex: String.raw`\beta_n L`, key: "tuningfork_betaL" },
    ],
  },
  node: {
    tex: String.raw`\hat w_2(x) = \cosh\beta_2 x - \cos\beta_2 x + \frac{\cos\beta_2 L + \cosh\beta_2 L}{\sin\beta_2 L + \sinh\beta_2 L}\,(\sin\beta_2 x - \sinh\beta_2 x) = 0, \quad 0 < x < L`,
    symbols: [
      { tex: String.raw`\hat w_2`, key: "tuningfork_w2" },
      { tex: String.raw`\beta_2`, key: "tuningfork_beta2", unit: "1/m" },
      { tex: "x", key: "tuningfork_x", unit: "m" },
      { tex: "L", key: "tuningfork_L", unit: "m" },
    ],
  },
  decay: {
    tex: String.raw`\tau = \frac{2Q}{\omega_N} = \frac{2Q}{2\pi f_1}, \qquad Q = 1000`,
    symbols: [
      { tex: String.raw`\tau`, key: "tuningfork_tau", unit: "s" },
      { tex: "Q", key: "tuningfork_Q" },
      { tex: String.raw`\omega_N`, key: "tuningfork_omega", unit: "1/s" },
      { tex: "f_1", key: "tuningfork_f1", unit: "Hz" },
    ],
  },
  quiet_near: {
    tex: String.raw`p(r,\theta) = \frac{A}{r}\left[(1 - 3\cos^2\theta)\left(\frac{ik}{r} - \frac{1}{r^2} + \frac{k^2}{3}\right) - \frac{k^2}{3}\right], \qquad |p(r,\theta^*)| = \min_\theta |p(r,\theta)|, \quad kr = 0.39`,
    symbols: [
      { tex: "p", key: "tuningfork_p", unit: "Pa" },
      { tex: "A", key: "tuningfork_Aq", unit: "Pa·m" },
      { tex: "r", key: "tuningfork_r", unit: "m" },
      { tex: String.raw`\theta`, key: "tuningfork_theta", unit: "°" },
      { tex: "k", key: "tuningfork_k", unit: "1/m" },
      { tex: String.raw`\theta^*`, key: "tuningfork_thetaq", unit: "°" },
    ],
  },
  across: {
    tex: String.raw`\Delta L = 20\,\log_{10}\frac{|p(r, 0^\circ)|}{|p(r, 90^\circ)|}, \qquad kr = 0.39`,
    symbols: [
      { tex: String.raw`\Delta L`, key: "tuningfork_dL", unit: "dB" },
      { tex: "p", key: "tuningfork_p", unit: "Pa" },
      { tex: "r", key: "tuningfork_r", unit: "m" },
      { tex: "k", key: "tuningfork_k", unit: "1/m" },
    ],
  },
});
