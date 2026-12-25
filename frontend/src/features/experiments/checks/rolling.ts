import { exhibitChecks } from "../check-types";
import cases from "./rolling.json";

export const CHECKS = exhibitChecks(cases, {
  oblique: {
    tex: String.raw`T_e = \frac{3\,T^2}{3\,T + V\cos\alpha}`,
    symbols: [
      { tex: "T_e", key: "rolling_Te", unit: "s" },
      { tex: "T", key: "rolling_T", unit: "s" },
      { tex: "V", key: "rolling_V", unit: "kn" },
      { tex: String.raw`\alpha`, key: "rolling_alpha", unit: "°" },
    ],
  },
  sample: {
    tex: String.raw`T_e = \frac{2\pi}{\omega_e}`,
    symbols: [
      { tex: "T_e", key: "rolling_Te", unit: "s" },
      { tex: String.raw`\omega_e`, key: "rolling_omega_e", unit: "1/s" },
    ],
  },
  storm: {
    tex: String.raw`\frac{T_r}{T_e} = \frac{1}{0.5}`,
    symbols: [
      { tex: "T_r", key: "rolling_Tr", unit: "s" },
      { tex: "T_e", key: "rolling_Te", unit: "s" },
    ],
  },
  edge: {
    tex: String.raw`\begin{aligned} p &= \frac{1}{4} - \frac{q}{2} - \frac{q^2}{8} \\ &\quad + \frac{q^3}{32} - \frac{q^4}{384} \\ p &= \frac{\omega_0^2}{\omega_e^2}, \quad q = C\,p \\ C &= \frac{3.77}{4.52}\cdot\frac{H}{15.06} \end{aligned}`,
    symbols: [
      { tex: "p", key: "rolling_p" },
      { tex: "q", key: "rolling_q" },
      { tex: String.raw`\omega_0`, key: "rolling_omega_0", unit: "1/s" },
      { tex: String.raw`\omega_e`, key: "rolling_omega_e", unit: "1/s" },
      { tex: "C", key: "rolling_C" },
      { tex: "H", key: "rolling_H", unit: "m" },
    ],
  },
  growth: {
    tex: String.raw`x = e^{2\pi\,(C/4 - \zeta)}`,
    symbols: [
      { tex: "x", key: "rolling_x" },
      { tex: "C", key: "rolling_C" },
      { tex: String.raw`\zeta`, key: "rolling_zeta" },
    ],
  },
});
