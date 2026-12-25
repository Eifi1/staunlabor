import { exhibitChecks } from "../check-types";
import cases from "./leidenfrost.json";

export const CHECKS = exhibitChecks(cases, {
  point: {
    tex: String.raw`T_L \approx 193\,^\circ\mathrm{C}, \qquad \tau(T_L) = \max_{T_w} \tau(T_w)`,
    symbols: [
      { tex: "T_L", key: "leidenfrost_TL", unit: "°C" },
      { tex: String.raw`\tau`, key: "leidenfrost_tau", unit: "s" },
      { tex: "T_w", key: "leidenfrost_Tw", unit: "°C" },
    ],
  },
  number: {
    tex: String.raw`E = \frac{\lambda_v\,\mu_v\,\Delta T}{\gamma\,\rho_v\,\ell_c\,L}`,
    symbols: [
      { tex: "E", key: "leidenfrost_E" },
      { tex: String.raw`\lambda_v`, key: "leidenfrost_k", unit: "W/(m·K)" },
      { tex: String.raw`\mu_v`, key: "leidenfrost_mu", unit: "Pa·s" },
      { tex: String.raw`\Delta T`, key: "leidenfrost_dT", unit: "K" },
      { tex: String.raw`\gamma`, key: "leidenfrost_gamma", unit: "N/m" },
      { tex: String.raw`\rho_v`, key: "leidenfrost_rho_v", unit: "kg/m³" },
      { tex: String.raw`\ell_c`, key: "leidenfrost_lc", unit: "m" },
      { tex: "L", key: "leidenfrost_L", unit: "J/kg" },
    ],
  },
  film: {
    tex: String.raw`q = -\frac{e^3}{12\,\mu_v}\,\nabla P, \quad J = \frac{\lambda_v\,\Delta T}{L\,e}, \quad e^4 = \frac{9\,\mu_v\,\lambda_v\,\Delta T\,r}{8\,\rho_v\,L\,\rho_w\,g}`,
    symbols: [
      { tex: "q", key: "leidenfrost_q", unit: "m²/s" },
      { tex: "e", key: "leidenfrost_e", unit: "m" },
      { tex: String.raw`\mu_v`, key: "leidenfrost_mu", unit: "Pa·s" },
      { tex: "P", key: "leidenfrost_P", unit: "Pa" },
      { tex: "J", key: "leidenfrost_J", unit: "kg/(m²·s)" },
      { tex: String.raw`\lambda_v`, key: "leidenfrost_k", unit: "W/(m·K)" },
      { tex: String.raw`\Delta T`, key: "leidenfrost_dT", unit: "K" },
      { tex: "L", key: "leidenfrost_L", unit: "J/kg" },
      { tex: "r", key: "leidenfrost_r", unit: "m" },
      { tex: String.raw`\rho_v`, key: "leidenfrost_rho_v", unit: "kg/m³" },
      { tex: String.raw`\rho_w`, key: "leidenfrost_rho_w", unit: "kg/m³" },
      { tex: "g", key: "leidenfrost_g", unit: "m/s²" },
    ],
  },
  scaling: {
    tex: String.raw`\frac{e(T_2)}{e(T_1)} = \left(\frac{E(T_2)}{E(T_1)}\right)^{1/4}`,
    symbols: [
      { tex: "e", key: "leidenfrost_e", unit: "m" },
      { tex: "E", key: "leidenfrost_E" },
      { tex: "T_1, T_2", key: "leidenfrost_T12", unit: "°C" },
    ],
  },
  lifetime: {
    tex: String.raw`\tau = \int_0^{r_0} \frac{dr}{\left|\dot r\right|}, \quad \dot r = -\frac{\lambda_v\,\Delta T}{\rho_w\,L}\left(\frac{1}{4e} + \frac{1}{r}\right)`,
    symbols: [
      { tex: String.raw`\tau`, key: "leidenfrost_tau", unit: "s" },
      { tex: "r_0", key: "leidenfrost_r0", unit: "m" },
      { tex: "r", key: "leidenfrost_r", unit: "m" },
      { tex: String.raw`\lambda_v`, key: "leidenfrost_k", unit: "W/(m·K)" },
      { tex: String.raw`\Delta T`, key: "leidenfrost_dT", unit: "K" },
      { tex: String.raw`\rho_w`, key: "leidenfrost_rho_w", unit: "kg/m³" },
      { tex: "L", key: "leidenfrost_L", unit: "J/kg" },
      { tex: "e", key: "leidenfrost_e", unit: "m" },
    ],
  },
});
