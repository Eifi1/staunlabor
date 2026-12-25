import { exhibitChecks } from "../check-types";
import cases from "./flutter.json";

const CRITICAL = [
  { tex: String.raw`U_c`, key: "flutter_Uc", unit: "m/s" },
  { tex: "v", key: "flutter_v" },
  { tex: "n", key: "flutter_n", unit: "1/s" },
  { tex: "B", key: "flutter_B", unit: "m" },
  { tex: "A_2^*", key: "flutter_A2" },
  { tex: "I", key: "flutter_I", unit: "kg·m" },
  { tex: String.raw`\zeta`, key: "flutter_zeta" },
  { tex: String.raw`\rho`, key: "flutter_rho", unit: "kg/m³" },
];

export const CHECKS = exhibitChecks(cases, {
  critical: {
    tex: String.raw`\begin{aligned} A_2^*(v) &= \frac{2I\zeta}{\rho B^4} = 0.072 \\ v &= 3.50, \quad U_c = v\,n\,B \end{aligned}`,
    symbols: CRITICAL,
  },
  damped: {
    tex: String.raw`\begin{aligned} A_2^*(v) &= \frac{2I\zeta}{\rho B^4} = 0.290 \\ v &= 5.75, \quad U_c = v\,n\,B \end{aligned}`,
    symbols: CRITICAL,
  },
  tunnel: {
    tex: String.raw`\begin{aligned} U_c &= \sqrt{50}\;U_m \\ U_m &= 3.3\ \text{ft/s} \end{aligned}`,
    symbols: [
      { tex: String.raw`U_c`, key: "flutter_Uc", unit: "m/s" },
      { tex: String.raw`U_m`, key: "flutter_Um", unit: "m/s" },
    ],
  },
  vortices: {
    tex: String.raw`f_s = \frac{S\,U}{D}`,
    symbols: [
      { tex: "f_s", key: "flutter_fs", unit: "1/s" },
      { tex: "S", key: "flutter_S" },
      { tex: "U", key: "flutter_U", unit: "m/s" },
      { tex: "D", key: "flutter_D", unit: "m" },
    ],
  },
  grown: {
    tex: String.raw`\begin{aligned} I\,(\ddot\alpha &+ 2\zeta\omega\dot\alpha + \omega^2\alpha) \\ &= \rho B^4 \omega\,A_2^*\,\dot\alpha \end{aligned}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "flutter_alpha", unit: "rad" },
      { tex: "I", key: "flutter_I", unit: "kg·m" },
      { tex: String.raw`\zeta`, key: "flutter_zeta" },
      { tex: String.raw`\omega`, key: "flutter_omega", unit: "1/s" },
      { tex: String.raw`\rho`, key: "flutter_rho", unit: "kg/m³" },
      { tex: "B", key: "flutter_B", unit: "m" },
      { tex: "A_2^*", key: "flutter_A2" },
    ],
  },
  stiffer: {
    tex: String.raw`\begin{aligned} n &= \frac{1}{2\pi}\sqrt{\frac{\kappa}{I}} \\ U_c &= v\,n\,B \end{aligned}`,
    symbols: [
      { tex: "n", key: "flutter_n", unit: "1/s" },
      { tex: String.raw`\kappa`, key: "flutter_kappa", unit: "N/rad" },
      { tex: "I", key: "flutter_I", unit: "kg·m" },
      { tex: String.raw`U_c`, key: "flutter_Uc", unit: "m/s" },
      { tex: "v", key: "flutter_v" },
      { tex: "B", key: "flutter_B", unit: "m" },
    ],
  },
});
