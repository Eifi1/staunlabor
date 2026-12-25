import { exhibitChecks } from "../check-types";
import cases from "./rocket.json";
import { G, TIME } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  flight: {
    tex: String.raw`h_{mes} \approx h_{\max} = y\,\big|_{v = 0}`,
    symbols: [
      { tex: "h_{mes}", key: "rocket_hmes", unit: "m" },
      { tex: String.raw`h_{\max}`, key: "rocket_hmax", unit: "m" },
      { tex: "y", key: "rocket_y", unit: "m" },
      { tex: "v", key: "rocket_v", unit: "m/s" },
    ],
  },
  burn: {
    tex: String.raw`p(V) = p_0\left(\frac{V_0}{V}\right)^n, \qquad t_b = \frac{1}{A}\sqrt{\frac{\rho}{2}}\int_{V_0}^{V_b}\frac{dV}{\sqrt{p_0 V_0^n V^{-n} - p_a}}`,
    symbols: [
      { tex: "t_b", key: "rocket_tb", unit: "s" },
      { tex: "A", key: "rocket_Ae", unit: "m²" },
      { tex: String.raw`\rho`, key: "rocket_rho", unit: "kg/m³" },
      { tex: "V", key: "rocket_V", unit: "m³" },
      { tex: "V_0", key: "rocket_V0", unit: "m³" },
      { tex: "V_b", key: "rocket_Vb", unit: "m³" },
      { tex: "p_0", key: "rocket_p0", unit: "Pa" },
      { tex: "n", key: "rocket_n" },
      { tex: "p_a", key: "rocket_Pa", unit: "Pa" },
    ],
  },
  reference: {
    tex: String.raw`\frac{dv}{dt} = \frac{2A\,(p_0 V_0^n V^{-n} - p_a) - D\,v^2}{M + m_{air} + \rho V_b - \rho V} - g`,
    symbols: [
      { tex: "v", key: "rocket_v", unit: "m/s" },
      TIME,
      { tex: "A", key: "rocket_Ae", unit: "m²" },
      { tex: "p_0", key: "rocket_p0", unit: "Pa" },
      { tex: "V_0, V", key: "rocket_V", unit: "m³" },
      { tex: "n", key: "rocket_n" },
      { tex: "p_a", key: "rocket_Pa", unit: "Pa" },
      { tex: "D", key: "rocket_D", unit: "kg/m" },
      { tex: "M", key: "rocket_M", unit: "kg" },
      { tex: "m_{air}", key: "rocket_mair", unit: "kg" },
      { tex: String.raw`\rho`, key: "rocket_rho", unit: "kg/m³" },
      { tex: "V_b", key: "rocket_Vb", unit: "m³" },
      G,
    ],
  },
  tsiolkovsky: {
    tex: String.raw`\Delta v = v_e \ln\frac{m_0}{m_f} \quad\longrightarrow\quad \Delta v = \int_{m_f}^{m_0} u\,\frac{dm}{m}`,
    symbols: [
      { tex: String.raw`\Delta v`, key: "rocket_dv", unit: "m/s" },
      { tex: "v_e", key: "rocket_ve", unit: "m/s" },
      { tex: "m_0", key: "rocket_m0", unit: "kg" },
      { tex: "m_f", key: "rocket_mf", unit: "kg" },
      { tex: "u", key: "rocket_u", unit: "m/s" },
      { tex: "m", key: "rocket_m", unit: "kg" },
    ],
  },
  coast: {
    tex: String.raw`h_c = \frac{1}{2\psi}\ln\left(1 + \frac{\psi}{g}\,v_{\max}^2\right), \qquad \psi = \frac{\rho_{air}\,c_D\,A_R}{2M}`,
    symbols: [
      { tex: "h_c", key: "rocket_hc", unit: "m" },
      { tex: String.raw`\psi`, key: "rocket_psi", unit: "1/m" },
      G,
      { tex: String.raw`v_{\max}`, key: "rocket_vmax", unit: "m/s" },
      { tex: String.raw`\rho_{air}`, key: "rocket_rhoair", unit: "kg/m³" },
      { tex: "c_D", key: "rocket_cd" },
      { tex: "A_R", key: "rocket_AR", unit: "m²" },
      { tex: "M", key: "rocket_M", unit: "kg" },
    ],
  },
  best: {
    tex: String.raw`f \approx \tfrac13`,
    symbols: [{ tex: "f", key: "rocket_fill" }],
  },
});
