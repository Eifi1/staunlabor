import { exhibitChecks } from "../check-types";
import cases from "./swivel.json";

export const CHECKS = exhibitChecks(cases, {
  wheel: {
    tex: String.raw`L = I_w\,\omega, \qquad I_w = m\,r^2, \qquad \omega = 2\pi n`,
    symbols: [
      { tex: "L", key: "swivel_L", unit: "kg·m²/s" },
      { tex: "I_w", key: "swivel_I", unit: "kg·m²" },
      { tex: String.raw`\omega`, key: "swivel_omega", unit: "rad/s" },
      { tex: "m", key: "swivel_m", unit: "kg" },
      { tex: "r", key: "swivel_r", unit: "m" },
      { tex: "n", key: "swivel_n", unit: "1/s" },
    ],
  },
  flip: {
    tex: String.raw`\begin{aligned} I_c\,\Omega &= 2\,I_w\,\omega, \qquad \ell^2 = s^2 + d^2, \\ I_c &= I_0 + 2\left(\tfrac{1}{12}\,m_a\,\ell^2 + m_a\,\frac{s^2 + d^2}{4}\right) + m\,d^2 \end{aligned}`,
    symbols: [
      { tex: "I_c", key: "swivel_Ic", unit: "kg·m²" },
      { tex: String.raw`\Omega`, key: "swivel_Omega", unit: "rad/s" },
      { tex: "I_w", key: "swivel_I", unit: "kg·m²" },
      { tex: String.raw`\omega`, key: "swivel_omega", unit: "rad/s" },
      { tex: "I_0", key: "swivel_I0", unit: "kg·m²" },
      { tex: "m_a", key: "swivel_ma", unit: "kg" },
      { tex: String.raw`\ell`, key: "swivel_l", unit: "m" },
      { tex: "s", key: "swivel_s", unit: "m" },
      { tex: "d", key: "swivel_d", unit: "m" },
      { tex: "m", key: "swivel_m", unit: "kg" },
    ],
  },
  level: {
    tex: String.raw`\left(I_c + \tfrac12\,m\,r^2\right)\Omega = I_w\,\omega`,
    symbols: [
      { tex: "I_c", key: "swivel_Ic", unit: "kg·m²" },
      { tex: "m", key: "swivel_m", unit: "kg" },
      { tex: "r", key: "swivel_r", unit: "m" },
      { tex: String.raw`\Omega`, key: "swivel_Omega", unit: "rad/s" },
      { tex: "I_w", key: "swivel_I", unit: "kg·m²" },
      { tex: String.raw`\omega`, key: "swivel_omega", unit: "rad/s" },
    ],
  },
  push: {
    tex: String.raw`\tau = \dot\theta\,L, \qquad L = I_w\,\omega, \qquad \dot\theta = \pi\ \mathrm{s^{-1}}`,
    symbols: [
      { tex: String.raw`\tau`, key: "swivel_tau", unit: "N·m" },
      { tex: String.raw`\dot\theta`, key: "swivel_theta_dot", unit: "rad/s" },
      { tex: "L", key: "swivel_L", unit: "kg·m²/s" },
      { tex: "I_w", key: "swivel_I", unit: "kg·m²" },
      { tex: String.raw`\omega`, key: "swivel_omega", unit: "rad/s" },
    ],
  },
  bearing: {
    tex: String.raw`\frac{dL}{dt} = -\tau_f \;\Rightarrow\; I_c\,\Omega = 2\,I_w\,\omega - \tau_f\,t, \qquad t = 10\ \mathrm{s}`,
    symbols: [
      { tex: "I_c", key: "swivel_Ic", unit: "kg·m²" },
      { tex: String.raw`\Omega`, key: "swivel_Omega", unit: "rad/s" },
      { tex: "I_w", key: "swivel_I", unit: "kg·m²" },
      { tex: String.raw`\omega`, key: "swivel_omega", unit: "rad/s" },
      { tex: String.raw`\tau_f`, key: "swivel_tauf", unit: "N·m" },
      { tex: "t", key: "swivel_t", unit: "s" },
    ],
  },
});
