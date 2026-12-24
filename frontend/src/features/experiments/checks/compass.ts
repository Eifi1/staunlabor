import { exhibitChecks } from "../check-types";
import cases from "./compass.json";

export const CHECKS = exhibitChecks(cases, {
  field: {
    tex: String.raw`|\mathbf{B}| = \frac{\mu_0\,m}{4\pi a^3}\,\sqrt{4\cos^2\theta + \sin^2\theta}, \qquad \theta = 60^\circ`,
    symbols: [
      { tex: String.raw`|\mathbf{B}|`, key: "compass_B", unit: "µT" },
      { tex: String.raw`\mu_0`, key: "compass_mu0", unit: "T·m/A" },
      { tex: "m", key: "compass_m", unit: "A·m²" },
      { tex: "a", key: "compass_a", unit: "m" },
      { tex: String.raw`\theta`, key: "compass_theta", unit: "°" },
    ],
  },
  pair: {
    tex: String.raw`\Delta U = \frac{\mu_0\,m^2}{4\pi a^3} - \left(-\frac{\mu_0\,m^2}{4\pi a^3}\right) = 2\,\frac{\mu_0\,m^2}{4\pi a^3}`,
    symbols: [
      { tex: String.raw`\Delta U`, key: "compass_dU", unit: "µJ" },
      { tex: String.raw`\mu_0`, key: "compass_mu0", unit: "T·m/A" },
      { tex: "m", key: "compass_m", unit: "A·m²" },
      { tex: "a", key: "compass_a", unit: "m" },
    ],
  },
  square: {
    tex: String.raw`E/N = -2.54944\,\varepsilon, \qquad \varepsilon = \frac{\mu_0\,m^2}{4\pi a^3}`,
    symbols: [
      { tex: "E/N", key: "compass_EN", unit: "ε" },
      { tex: String.raw`\varepsilon`, key: "compass_eps", unit: "J" },
    ],
  },
  triangular: {
    tex: String.raw`E/N = -2.75854\,\varepsilon, \qquad \varepsilon = \frac{\mu_0\,m^2}{4\pi a^3}`,
    symbols: [
      { tex: "E/N", key: "compass_EN", unit: "ε" },
      { tex: String.raw`\varepsilon`, key: "compass_eps", unit: "J" },
    ],
  },
  swing: {
    tex: String.raw`T = \frac{2\pi}{\omega_0\sqrt{1 - \zeta^2}}, \qquad \omega_0^2 = \frac{m\,B}{I}, \qquad \zeta = \frac{\gamma}{2\sqrt{I\,m\,B}}`,
    symbols: [
      { tex: "T", key: "compass_T", unit: "s" },
      { tex: String.raw`\omega_0`, key: "compass_omega0", unit: "1/s" },
      { tex: String.raw`\zeta`, key: "compass_zeta" },
      { tex: "m", key: "compass_m", unit: "A·m²" },
      { tex: "B", key: "compass_BE", unit: "T" },
      { tex: "I", key: "compass_I", unit: "kg·m²" },
      { tex: String.raw`\gamma`, key: "compass_gamma", unit: "N·m·s" },
    ],
  },
});
