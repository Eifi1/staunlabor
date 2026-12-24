import { exhibitChecks } from "../check-types";
import cases from "./predator.json";

export const CHECKS = exhibitChecks(cases, {
  means: {
    tex: String.raw`\bar{x} = \frac{1}{T}\int_0^T x\,\mathrm{d}t = \frac{\gamma}{\delta}, \qquad \bar{y} = \frac{1}{T}\int_0^T y\,\mathrm{d}t = \frac{\alpha}{\beta}`,
    symbols: [
      { tex: String.raw`\bar{x}, \bar{y}`, key: "predator_means" },
      { tex: "x, y", key: "predator_xy" },
      { tex: "T", key: "predator_T", unit: "a" },
      { tex: "t", key: "predator_t", unit: "a" },
      { tex: String.raw`\alpha, \gamma`, key: "predator_alpha_gamma", unit: "1/a" },
      { tex: String.raw`\beta, \delta`, key: "predator_beta_delta", unit: "1/(10³·a)" },
    ],
  },
  small: {
    tex: String.raw`\lambda_{1,2} = \pm\,i\sqrt{\alpha\gamma}, \qquad T_0 = \frac{2\pi}{\sqrt{\lambda_1\lambda_2}} = \frac{2\pi}{\sqrt{\alpha\gamma}}`,
    symbols: [
      { tex: String.raw`\lambda_{1,2}`, key: "predator_lambda", unit: "1/a" },
      { tex: "T_0", key: "predator_T0", unit: "a" },
      { tex: String.raw`\alpha, \gamma`, key: "predator_alpha_gamma", unit: "1/a" },
    ],
  },
  quarter: {
    tex: String.raw`\Delta\varphi = 90^\circ \ \Rightarrow\ \frac{t_L}{T} = \frac{90^\circ}{360^\circ} = \frac{1}{4}`,
    symbols: [
      { tex: String.raw`\Delta\varphi`, key: "predator_phase", unit: "°" },
      { tex: "t_L", key: "predator_tL", unit: "a" },
      { tex: "T", key: "predator_T", unit: "a" },
    ],
  },
  conserved: {
    tex: String.raw`V(x, y) = \delta x - \gamma \ln x + \beta y - \alpha \ln y = V(x_0, y_0)`,
    symbols: [
      { tex: "V", key: "predator_V" },
      { tex: "x, y", key: "predator_xy" },
      { tex: "x_0, y_0", key: "predator_x0y0" },
      { tex: String.raw`\alpha, \gamma`, key: "predator_alpha_gamma", unit: "1/a" },
      { tex: String.raw`\beta, \delta`, key: "predator_beta_delta", unit: "1/(10³·a)" },
    ],
  },
  pelts: {
    tex: String.raw`E = \sum_{j=1}^{21} \bigl(x(t_j) - H_j\bigr)^2 + \bigl(y(t_j) - L_j\bigr)^2`,
    symbols: [
      { tex: "E", key: "predator_E" },
      { tex: String.raw`x(t_j), y(t_j)`, key: "predator_xy_tj" },
      { tex: "H_j, L_j", key: "predator_HL" },
      { tex: "t_j", key: "predator_tj", unit: "a" },
    ],
  },
  food: {
    tex: String.raw`N_2^* = \frac{\gamma_2\varepsilon_1 - \alpha_1\varepsilon_2}{\alpha_1\alpha_2 + \gamma_1\gamma_2} \ \overset{\alpha_2 = 0}{=}\ \frac{\delta\,\alpha - (\alpha/K)\,\gamma}{\beta\,\delta}`,
    symbols: [
      { tex: "N_2^*", key: "predator_N2" },
      { tex: String.raw`\varepsilon_1, \varepsilon_2`, key: "predator_eps", unit: "1/a" },
      { tex: String.raw`\gamma_1, \gamma_2`, key: "predator_gam12", unit: "1/(10³·a)" },
      { tex: String.raw`\alpha_1, \alpha_2`, key: "predator_alp12", unit: "1/(10³·a)" },
      { tex: "K", key: "predator_K" },
      { tex: String.raw`\alpha, \gamma`, key: "predator_alpha_gamma", unit: "1/a" },
      { tex: String.raw`\beta, \delta`, key: "predator_beta_delta", unit: "1/(10³·a)" },
    ],
  },
});
