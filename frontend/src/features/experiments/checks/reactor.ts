import { exhibitChecks } from "../check-types";
import cases from "./reactor.json";

export const CHECKS = exhibitChecks(cases, {
  generations: {
    tex: String.raw`\frac{N_g}{N_0} = k^{\,g} = 1.001^{5000}`,
    symbols: [
      { tex: "N_g", key: "reactor_N" },
      { tex: "N_0", key: "reactor_N0" },
      { tex: "k", key: "reactor_k" },
      { tex: "g", key: "reactor_g" },
    ],
  },
  period: {
    tex: String.raw`\rho = \frac{l}{T} + \sum_{i=1}^{6} \frac{\beta_i}{1 + \lambda_i T}`,
    symbols: [
      { tex: String.raw`\rho`, key: "reactor_rho" },
      { tex: "l", key: "reactor_l", unit: "s" },
      { tex: "T", key: "reactor_T", unit: "s" },
      { tex: String.raw`\beta_i`, key: "reactor_betai" },
      { tex: String.raw`\lambda_i`, key: "reactor_lambdai", unit: "1/s" },
    ],
  },
  jump: {
    tex: String.raw`\frac{P}{P_0} = \frac{\beta}{\beta - \rho} = \frac{0.0065}{0.0065 - 0.0020}`,
    symbols: [
      { tex: "P", key: "reactor_P" },
      { tex: "P_0", key: "reactor_P0" },
      { tex: String.raw`\beta`, key: "reactor_beta" },
      { tex: String.raw`\rho`, key: "reactor_rho" },
    ],
  },
  delay: {
    tex: String.raw`\bar t = \frac{\sum_i \beta_i\,T_i/\ln 2}{\sum_i \beta_i}`,
    symbols: [
      { tex: String.raw`\bar t`, key: "reactor_delay", unit: "s" },
      { tex: String.raw`\beta_i`, key: "reactor_betai" },
      { tex: "T_i", key: "reactor_half", unit: "s" },
    ],
  },
  shutdown: {
    tex: String.raw`T_- \to \frac{1}{\lambda_1} = \frac{1}{0.0124}`,
    symbols: [
      { tex: "T_-", key: "reactor_Tdown", unit: "s" },
      { tex: String.raw`\lambda_1`, key: "reactor_lambda1", unit: "1/s" },
    ],
  },
  brake: {
    tex: String.raw`\frac{P}{P_0} = 1 + \frac{\rho}{a} = 1 + \frac{0.000999}{0.005}`,
    symbols: [
      { tex: "P", key: "reactor_P" },
      { tex: "P_0", key: "reactor_P0" },
      { tex: String.raw`\rho`, key: "reactor_rho" },
      { tex: "a", key: "reactor_a" },
    ],
  },
});
