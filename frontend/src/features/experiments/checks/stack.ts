import { exhibitChecks } from "../check-types";
import cases from "./stack.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  contact: {
    tex: String.raw`F_0 = 8K_dR^2\tau\left[\frac{E(l_1^2) - K(l_1^2)}{l_1} - \frac{E(l_2^2) - K(l_2^2)}{l_2}\right], \quad K_d = \frac{\mu_0 M^2}{2}, \quad \tau = \frac{t}{2R}, \quad l_1 = \frac{1}{\sqrt{1 + 4\tau^2}}, \quad l_2 = \frac{1}{\sqrt{1 + \tau^2}}, \qquad R = 1.5\ \text{mm},\ t = 3\ \text{mm},\ M = 0.859\ \text{MA/m}`,
    symbols: [
      { tex: "F_0", key: "stack_F0", unit: "N" },
      { tex: "K_d", key: "stack_Kd", unit: "J/m³" },
      { tex: "M", key: "stack_M", unit: "A/m" },
      { tex: "R", key: "stack_R", unit: "m" },
      { tex: "t", key: "stack_t", unit: "m" },
      { tex: String.raw`\tau`, key: "stack_tau" },
      { tex: "l_1, l_2", key: "stack_l" },
      { tex: "K, E", key: "stack_KE" },
    ],
  },
  measured: {
    tex: String.raw`\frac{F_0 - F_m}{F_m}, \qquad F_m = 2.63 \pm 0.03\ \text{N}, \qquad R = 1.5\ \text{mm},\ t = 3\ \text{mm}`,
    symbols: [
      { tex: "F_0", key: "stack_F0", unit: "N" },
      { tex: "F_m", key: "stack_Fm", unit: "N" },
      { tex: "R", key: "stack_R", unit: "m" },
      { tex: "t", key: "stack_t", unit: "m" },
    ],
  },
  disc: {
    tex: String.raw`2\pi K_d R^2 \sum_{i,j=\pm1} i\,j\,A(\zeta + i\tau + j\tau) = m_R\,g, \quad A(\omega) = \frac{\omega}{\pi k}E(k^2) - \frac{(2 + \omega^2/2)\,k\,\omega}{2\pi}K(k^2) + \frac{1}{2}, \quad k^2 = \frac{4}{4 + \omega^2}, \quad \zeta = \frac{t + h}{R}, \qquad R = 16\ \text{mm},\ t = 6\ \text{mm},\ B_r = 0.385\ \text{T}`,
    symbols: [
      { tex: "K_d", key: "stack_Kd", unit: "J/m³" },
      { tex: "R", key: "stack_R", unit: "m" },
      { tex: "t", key: "stack_t", unit: "m" },
      { tex: "h", key: "stack_h", unit: "m" },
      { tex: String.raw`\tau, \zeta`, key: "stack_tauzeta" },
      { tex: String.raw`\omega, k`, key: "stack_omega" },
      { tex: "m_R", key: "stack_mR", unit: "kg" },
      G,
    ],
  },
  dipole: {
    tex: String.raw`\frac{3\mu_0\,m^2}{2\pi\,x^4} = m_R\,g, \qquad m = M\,\pi R^2 t, \qquad h = x - t, \qquad R = 1.5\ \text{mm},\ t = 3\ \text{mm},\ M = 0.859\ \text{MA/m}`,
    symbols: [
      { tex: "m", key: "stack_m", unit: "A·m²" },
      { tex: "x", key: "stack_x", unit: "m" },
      { tex: "h", key: "stack_h", unit: "m" },
      { tex: "m_R", key: "stack_mR", unit: "kg" },
      { tex: "M", key: "stack_M", unit: "A/m" },
      G,
    ],
  },
  balance: {
    tex: String.raw`F_W = (N - 1)\,m_R\,g, \qquad m_R = \rho\,\frac{\pi}{4}\,(D^2 - d^2)\,t, \qquad N = 5,\ D = 32\ \text{mm},\ d = 17\ \text{mm},\ t = 6\ \text{mm}`,
    symbols: [
      { tex: "F_W", key: "stack_FW", unit: "N" },
      { tex: "N", key: "stack_N" },
      { tex: "m_R", key: "stack_mR", unit: "kg" },
      { tex: String.raw`\rho`, key: "stack_rho", unit: "kg/m³" },
      { tex: "D, d", key: "stack_Dd", unit: "m" },
      G,
    ],
  },
});
