import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./cannon.json";
import { G, MASS, TAU_CANNON, TIME } from "./symbols";

const V_IMPACT: CheckSymbol = { tex: "v", key: "v_impact", unit: "m/s" };
const V_INF_CANNON: CheckSymbol = { tex: String.raw`v_\infty`, key: "cannon_v_inf", unit: "m/s" };
const K_FLOOR: CheckSymbol = { tex: "K", key: "K_floor", unit: "N/m¹·⁵" };

export const CHECKS = exhibitChecks(cases, {
  impact: {
    tex: String.raw`v = v_\infty \tanh\frac{g t}{v_\infty}, \qquad h = \frac{v_\infty^2}{g}\,\ln\cosh\frac{g t}{v_\infty}, \qquad v_\infty = \sqrt{\frac{2 m g}{\rho\, C_D A}}`,
    symbols: [
      V_IMPACT,
      V_INF_CANNON,
      G,
      TIME,
      { tex: "h", key: "cannon_h_drop", unit: "m" },
      MASS,
      { tex: String.raw`\rho`, key: "cannon_rho_air", unit: "kg/m³" },
      { tex: "C_D", key: "cannon_c_drag" },
      { tex: "A", key: "cannon_A_cross", unit: "m²" },
    ],
  },
  floor_peak: {
    tex: String.raw`F_{\max} = K\,\delta^{3/2}, \qquad \tfrac25\,K\,\delta^{5/2} = \tfrac12\,m v^2 + m g\,\delta, \qquad K = \tfrac43\,\frac{E}{1 - \nu^2}\sqrt{R}`,
    symbols: [
      { tex: String.raw`F_{\max}`, key: "F_floor", unit: "N" },
      K_FLOOR,
      { tex: String.raw`\delta`, key: "hM", unit: "m" },
      MASS,
      V_IMPACT,
      G,
      { tex: "E", key: "youngs", unit: "Pa" },
      { tex: String.raw`\nu`, key: "nu_poisson" },
      { tex: "R", key: "r", unit: "m" },
    ],
  },
  floor_time: {
    tex: String.raw`\tau = 2\left(\frac{25\,m^2}{16\,K^2 v}\right)^{1/5} \int_0^1 \frac{dx}{\sqrt{1 - x^{5/2}}}`,
    symbols: [TAU_CANNON, MASS, K_FLOOR, V_IMPACT],
  },
  floor_impulse: {
    tex: String.raw`J = 2\,m v + m g\,\tau`,
    symbols: [{ tex: "J", key: "J_impulse", unit: "N·s" }, MASS, V_IMPACT, G, TAU_CANNON],
  },
  five_ideal: {
    tex: String.raw`u_1 = v, \qquad u_k = \frac{2\,m_{k-1}\,u_{k-1} + (m_{k-1} - m_k)\,v}{m_{k-1} + m_k}, \quad k = 2 \ldots 5`,
    symbols: [{ tex: "u_k", key: "cannon_u_k", unit: "m/s" }, { tex: "m_k", key: "cannon_m_k", unit: "kg" }, V_IMPACT],
  },
});
