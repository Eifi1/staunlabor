import { exhibitChecks } from "../check-types";
import cases from "./differential.json";

export const CHECKS = exhibitChecks(cases, {
  twice: {
    tex: String.raw`\begin{gathered} \omega_K = \frac{\omega_L + \omega_R}{2} \\ \omega_R = 0 \ \Rightarrow\ \omega_L = 2\,\omega_K \end{gathered}`,
    symbols: [
      { tex: String.raw`\omega_K`, key: "differential_omega_K", unit: "rad/s" },
      { tex: String.raw`\omega_L, \omega_R`, key: "differential_omega_lr", unit: "rad/s" },
    ],
  },
  inner: {
    tex: String.raw`\tan\varphi_i = \frac{l}{r - w/2}`,
    symbols: [
      { tex: String.raw`\varphi_i`, key: "differential_phi_i", unit: "rad" },
      { tex: "l", key: "differential_l", unit: "m" },
      { tex: "r", key: "differential_r", unit: "m" },
      { tex: "w", key: "differential_w", unit: "m" },
    ],
  },
  circle: {
    tex: String.raw`D = 2\left(\frac{l}{\sin\varphi_o} + \frac{b}{2}\right)`,
    symbols: [
      { tex: "D", key: "differential_D", unit: "m" },
      { tex: "l", key: "differential_l", unit: "m" },
      { tex: String.raw`\varphi_o`, key: "differential_phi_o", unit: "rad" },
      { tex: "b", key: "differential_b", unit: "m" },
    ],
  },
  extra: {
    tex: String.raw`\begin{gathered} \Delta s = 2\pi\left(r + \tfrac{w}{2}\right) - 2\pi\left(r - \tfrac{w}{2}\right) \\ = 2\pi w \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta s`, key: "differential_ds", unit: "m" },
      { tex: "r", key: "differential_r", unit: "m" },
      { tex: "w", key: "differential_w", unit: "m" },
    ],
  },
  seventy: {
    tex: String.raw`M_L = M_R = 70\ \text{N·m}`,
    symbols: [{ tex: "M_L, M_R", key: "differential_M", unit: "N·m" }],
  },
  locked: {
    tex: String.raw`\begin{gathered} (\mu_L + \mu_R)\,N = m g \sin\theta \\ N = \tfrac14\,m g \cos\theta \\ \Rightarrow\ \tan\theta = \tfrac14(\mu_L + \mu_R) \end{gathered}`,
    symbols: [
      { tex: String.raw`\mu_L, \mu_R`, key: "differential_mu" },
      { tex: "N", key: "differential_N", unit: "N" },
      { tex: "m", key: "differential_m", unit: "kg" },
      { tex: "g", key: "differential_g", unit: "m/s²" },
      { tex: String.raw`\theta`, key: "differential_theta", unit: "rad" },
    ],
  },
});
