import { exhibitChecks } from "../check-types";
import cases from "./forks.json";
import { G, T_PERIOD } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  centre: {
    tex: String.raw`\vec R = \frac{\sum_i m_i\,\vec r_i}{\sum_i m_i}, \qquad d = \lvert\vec R\rvert`,
    symbols: [
      { tex: String.raw`\vec R`, key: "forks_R", unit: "m" },
      { tex: "m_i", key: "forks_mi", unit: "kg" },
      { tex: String.raw`\vec r_i`, key: "forks_ri", unit: "m" },
      { tex: "d", key: "forks_d", unit: "m" },
    ],
  },
  rest_tilt: {
    tex: String.raw`\tan\theta_0 = \frac{x_S}{-z_S}`,
    symbols: [
      { tex: String.raw`\theta_0`, key: "forks_theta0", unit: "°" },
      { tex: "x_S, z_S", key: "forks_xz", unit: "m" },
    ],
  },
  stable: {
    tex: String.raw`\begin{gathered} V(\theta) = m\,g\,h(\theta), \quad h = -d\cos(\theta - \theta_0) \\ V''(\theta_0) = m\,g\,d > 0 \end{gathered}`,
    symbols: [
      { tex: "V", key: "forks_V", unit: "J" },
      { tex: "m", key: "forks_m", unit: "kg" },
      G,
      { tex: "h", key: "forks_h", unit: "m" },
      { tex: "d", key: "forks_d", unit: "m" },
      { tex: String.raw`\theta`, key: "forks_theta", unit: "rad" },
      { tex: String.raw`\theta_0`, key: "forks_theta0", unit: "rad" },
    ],
  },
  period: {
    tex: String.raw`\begin{gathered} T = 2\pi\sqrt{\frac{I_O}{m\,g\,r_\oplus}}, \quad I = I_\mathrm{cm} + m\,a^2 \\ I_\mathrm{end} = \tfrac13\,m_f\,\ell^2, \quad I_\mathrm{center} = \tfrac1{12}\,m_t\,L^2 \end{gathered}`,
    symbols: [
      T_PERIOD,
      { tex: "I_O", key: "forks_IO", unit: "kg·m²" },
      { tex: "m", key: "forks_m", unit: "kg" },
      G,
      { tex: String.raw`r_\oplus`, key: "forks_d", unit: "m" },
      { tex: String.raw`I_\mathrm{cm}`, key: "forks_Icm", unit: "kg·m²" },
      { tex: "a", key: "forks_a", unit: "m" },
      { tex: String.raw`I_\mathrm{end}`, key: "forks_Iend", unit: "kg·m²" },
      { tex: "m_f", key: "forks_mf", unit: "kg" },
      { tex: String.raw`\ell`, key: "forks_l", unit: "m" },
      { tex: String.raw`I_\mathrm{center}`, key: "forks_Icenter", unit: "kg·m²" },
      { tex: "m_t", key: "forks_mt", unit: "kg" },
      { tex: "L", key: "forks_L", unit: "m" },
    ],
  },
  burnt: {
    tex: String.raw`\vec R' = \frac{m\,\vec R - m_\mathrm{in}\,\vec r_\mathrm{in}}{m - m_\mathrm{in}}`,
    symbols: [
      { tex: String.raw`\vec R'`, key: "forks_Rb", unit: "m" },
      { tex: "m", key: "forks_m", unit: "kg" },
      { tex: String.raw`\vec R`, key: "forks_R", unit: "m" },
      { tex: String.raw`m_\mathrm{in}`, key: "forks_min", unit: "kg" },
      { tex: String.raw`\vec r_\mathrm{in}`, key: "forks_rin", unit: "m" },
    ],
  },
});
