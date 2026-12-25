import { exhibitChecks } from "../check-types";
import cases from "./spring.json";
import { INERTIA, MASS } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  fast_mode: {
    tex: String.raw`T_1 = \frac{2\pi}{\omega_1}, \qquad \omega_{1,2}^2 = \tfrac12\Bigl\{\omega_\theta^2 + \omega_z^2 \pm \bigl[(\omega_\theta^2 - \omega_z^2)^2 + \varepsilon^2/mI\bigr]^{1/2}\Bigr\}, \qquad z_0 = \frac{2I}{\varepsilon}\,(\omega_1^2 - \omega_\theta^2)\,\theta_0`,
    symbols: [
      { tex: "T_1", key: "spring_T1", unit: "s" },
      { tex: String.raw`\omega_1, \omega_2`, key: "spring_omega12", unit: "1/s" },
      { tex: String.raw`\omega_z^2 = k/m`, key: "spring_omega_z", unit: "1/s²" },
      { tex: String.raw`\omega_\theta^2 = \delta/I`, key: "spring_omega_theta", unit: "1/s²" },
      { tex: String.raw`\varepsilon`, key: "spring_epsilon", unit: "N" },
      MASS,
      INERTIA,
      { tex: "z_0", key: "spring_z0", unit: "m" },
      { tex: String.raw`\theta_0`, key: "spring_theta0", unit: "rad" },
    ],
  },
  slow_mode: {
    tex: String.raw`T_2 = \frac{2\pi}{\omega_2}, \qquad z_0 = \frac{2I}{\varepsilon}\,(\omega_2^2 - \omega_\theta^2)\,\theta_0`,
    symbols: [
      { tex: "T_2", key: "spring_T2", unit: "s" },
      { tex: String.raw`\omega_2`, key: "spring_omega2", unit: "1/s" },
      { tex: String.raw`\omega_\theta^2 = \delta/I`, key: "spring_omega_theta", unit: "1/s²" },
      { tex: String.raw`\varepsilon`, key: "spring_epsilon", unit: "N" },
      INERTIA,
      { tex: "z_0", key: "spring_z0", unit: "m" },
      { tex: String.raw`\theta_0`, key: "spring_theta0", unit: "rad" },
    ],
  },
  beat: {
    tex: String.raw`T_{\text{beat}} = \frac{2\pi}{\omega_B}, \qquad \omega_B = \omega_1 - \omega_2`,
    symbols: [
      { tex: String.raw`T_{\text{beat}}`, key: "spring_T_beat", unit: "s" },
      { tex: String.raw`\omega_B`, key: "spring_omega_B", unit: "1/s" },
      { tex: String.raw`\omega_1, \omega_2`, key: "spring_omega12", unit: "1/s" },
    ],
  },
  measured: {
    tex: String.raw`T_{\text{beat}} = \frac{2\pi}{\omega_B}, \qquad \omega_B = 0.232\ \text{rad/s}`,
    symbols: [
      { tex: String.raw`T_{\text{beat}}`, key: "spring_T_beat", unit: "s" },
      { tex: String.raw`\omega_B`, key: "spring_omega_B_measured", unit: "1/s" },
    ],
  },
  energy: {
    tex: String.raw`E = \tfrac12\,m\dot z^2 + \tfrac12\,I\dot\theta^2 + \tfrac12\,k z^2 + \tfrac12\,\delta\theta^2 + \tfrac12\,\varepsilon z\theta = \tfrac12\,k z_0^2`,
    symbols: [
      { tex: "E", key: "spring_E", unit: "J" },
      MASS,
      INERTIA,
      { tex: "z", key: "spring_z", unit: "m" },
      { tex: String.raw`\theta`, key: "spring_theta", unit: "rad" },
      { tex: "k", key: "spring_k", unit: "N/m" },
      { tex: String.raw`\delta`, key: "spring_delta", unit: "N·m" },
      { tex: String.raw`\varepsilon`, key: "spring_epsilon", unit: "N" },
      { tex: "z_0", key: "spring_pull", unit: "m" },
    ],
  },
});
