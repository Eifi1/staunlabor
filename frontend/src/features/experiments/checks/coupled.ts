import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./coupled.json";
import { G, K_INTEGRAL, LENGTH, MASS, THETA, THETA0, T_PERIOD } from "./symbols";

const KAPPA: CheckSymbol = { tex: String.raw`\kappa`, key: "kappa", unit: "1/s²" };
const K_SPRING: CheckSymbol = { tex: "k", key: "k_spring", unit: "N/m" };
const A_SPRING: CheckSymbol = { tex: "a", key: "a_spring", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  together: {
    tex: String.raw`T = 4\sqrt{\frac{L}{g}}\;K\!\left(\sin\frac{\theta_0}{2}\right)`,
    symbols: [T_PERIOD, LENGTH, G, K_INTEGRAL, THETA0],
  },
  against: {
    tex: String.raw`T = 4\int_0^{\theta_0}\frac{d\theta}{\sqrt{2\,\bigl(V(\theta_0) - V(\theta)\bigr)}}, \qquad V(\theta) = -\frac{g}{L}\cos\theta + \kappa\sin^2\theta, \qquad \kappa = \frac{k\,a^2}{m\,L^2}`,
    symbols: [
      T_PERIOD,
      THETA0,
      THETA,
      { tex: "V", key: "V_pot", unit: "1/s²" },
      G,
      LENGTH,
      KAPPA,
      K_SPRING,
      A_SPRING,
      MASS,
    ],
  },
  beat: {
    tex: String.raw`T_{\text{beat}} = \frac{2\pi}{\omega_+ - \omega_-}, \qquad \omega_-^2 = \frac{g}{L}, \qquad \omega_+^2 = \frac{g}{L} + 2\kappa`,
    symbols: [
      { tex: String.raw`T_{\text{beat}}`, key: "T_beat", unit: "s" },
      { tex: String.raw`\omega_-`, key: "omega_minus", unit: "1/s" },
      { tex: String.raw`\omega_+`, key: "omega_plus", unit: "1/s" },
      G,
      LENGTH,
      KAPPA,
    ],
  },
  energy: {
    tex: String.raw`E = \sum_{i=1,2}\Bigl(\tfrac12\,m L^2\dot\theta_i^2 + m g L\,(1 - \cos\theta_i)\Bigr) + \tfrac12\,k\,a^2\,(\sin\theta_2 - \sin\theta_1)^2`,
    symbols: [
      { tex: "E", key: "E_pair", unit: "J" },
      MASS,
      LENGTH,
      { tex: String.raw`\dot\theta_i`, key: "thetadot_i", unit: "1/s" },
      G,
      { tex: String.raw`\theta_i`, key: "coupled_theta_i", unit: "°" },
      K_SPRING,
      A_SPRING,
    ],
  },
});
