import { exhibitChecks } from "../check-types";
import cases from "./convection.json";

export const CHECKS = exhibitChecks(cases, {
  onset: {
    tex: String.raw`\left(D^2 - a^2\right)^3 W = -a^2 R_a W, \quad W = DW = \left(D^2 - a^2\right)^2 W = 0 \ \text{at}\ z = \pm\tfrac12 \;\Rightarrow\; a_c = 3.117,\ R_c = 1707.762`,
    symbols: [
      { tex: "W", key: "convection_W" },
      { tex: "D = d/dz", key: "convection_D" },
      { tex: "a", key: "convection_a" },
      { tex: "R_a", key: "convection_Ra" },
      { tex: "z", key: "convection_z" },
      { tex: "a_c, R_c", key: "convection_Rc" },
    ],
  },
  width: {
    tex: String.raw`\lambda_c = \frac{2\pi}{q_c} = 2.016, \quad q_c = 3.117, \qquad \Lambda = \lambda_c\,d`,
    symbols: [
      { tex: String.raw`\lambda_c`, key: "convection_lambda" },
      { tex: "q_c", key: "convection_qc" },
      { tex: "d", key: "convection_d", unit: "mm" },
      { tex: String.raw`\Lambda`, key: "convection_pair", unit: "mm" },
    ],
  },
  open: {
    tex: String.raw`R_c = \frac{17610.39}{2^4} \approx 1100.65, \qquad a_c = \frac{5.365}{2} \approx 2.682`,
    symbols: [
      { tex: "a_c, R_c", key: "convection_Rc" },
      { tex: "a", key: "convection_a" },
    ],
  },
  settle: {
    tex: String.raw`\tau_0^{-1} = \frac{19.65\,\mathrm{Pr}}{\mathrm{Pr} + 0.5117}\,\frac{\kappa}{d^2}, \qquad \kappa = \frac{k}{\rho\,c_p}, \qquad \mathrm{Pr} = \frac{\nu}{\kappa}`,
    symbols: [
      { tex: String.raw`\tau_0`, key: "convection_tau0", unit: "s" },
      { tex: String.raw`\mathrm{Pr}`, key: "convection_Pr" },
      { tex: String.raw`\kappa`, key: "convection_kappa", unit: "m²/s" },
      { tex: "d", key: "convection_d", unit: "m" },
      { tex: "k", key: "convection_k", unit: "W/(m·K)" },
      { tex: String.raw`\rho`, key: "convection_rho", unit: "kg/m³" },
      { tex: "c_p", key: "convection_cp", unit: "J/(kg·K)" },
      { tex: String.raw`\nu`, key: "convection_nu", unit: "m²/s" },
    ],
  },
  curve: {
    tex: String.raw`\tau_0\,\partial_t A = \varepsilon A + \xi_0^2\,\partial_x^2 A - g|A|^2 A \;\Rightarrow\; \frac{\mathrm{Ra}(k)}{\mathrm{Ra}_c} - 1 = \xi_0^2\,(k - k_c)^2, \qquad \xi_0^2 = 0.148`,
    symbols: [
      { tex: String.raw`\tau_0`, key: "convection_tau0", unit: "s" },
      { tex: "A", key: "convection_A" },
      { tex: String.raw`\varepsilon`, key: "convection_eps" },
      { tex: String.raw`\xi_0^2`, key: "convection_xi" },
      { tex: "g", key: "convection_g" },
      { tex: "x", key: "convection_x" },
      { tex: "k, k_c", key: "convection_kk" },
      { tex: String.raw`\mathrm{Ra}, \mathrm{Ra}_c`, key: "convection_Ra" },
    ],
  },
  root: {
    tex: String.raw`|A|_{\max} = \left(\frac{2\sigma_r}{l_r}\right)^{1/2} \propto \sqrt{\varepsilon}, \qquad \frac{A(\varepsilon = 0.4)}{A(\varepsilon = 0.1)} = \sqrt{\frac{0.4}{0.1}} = 2`,
    symbols: [
      { tex: "A", key: "convection_A" },
      { tex: String.raw`\sigma_r`, key: "convection_sigma", unit: "1/s" },
      { tex: "l_r", key: "convection_l", unit: "1/s" },
      { tex: String.raw`\varepsilon`, key: "convection_eps" },
    ],
  },
});
