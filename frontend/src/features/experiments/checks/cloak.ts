import { exhibitChecks } from "../check-types";
import cases from "./cloak.json";

export const CHECKS = exhibitChecks(cases, {
  air: {
    tex: String.raw`R_0 = \left(\frac{n_g - n_a}{n_g + n_a}\right)^{2}`,
    symbols: [
      { tex: "R_0", key: "cloak_R0" },
      { tex: "n_g", key: "cloak_ng" },
      { tex: "n_a", key: "cloak_na" },
    ],
  },
  water: {
    tex: String.raw`R_0 = \left(\frac{n_g - n_w}{n_g + n_w}\right)^{2}`,
    symbols: [
      { tex: "R_0", key: "cloak_R0" },
      { tex: "n_g", key: "cloak_ng" },
      { tex: "n_w", key: "cloak_nw" },
    ],
  },
  lens: {
    tex: String.raw`\text{EFL} = \frac{n\,D}{4\,(n - 1)}, \qquad n = \frac{n_g}{n_w}`,
    symbols: [
      { tex: String.raw`\text{EFL}`, key: "cloak_EFL", unit: "mm" },
      { tex: "D", key: "cloak_Drod", unit: "mm" },
      { tex: "n", key: "cloak_nrel" },
      { tex: "n_g", key: "cloak_ng" },
      { tex: "n_w", key: "cloak_nw" },
    ],
  },
  cauchy: {
    tex: String.raw`n(\lambda) = A + \frac{B}{\lambda^2}, \quad B = \frac{n_F - n_C}{\lambda_F^{-2} - \lambda_C^{-2}}, \quad A = n_d - \frac{B}{\lambda_d^2}`,
    symbols: [
      { tex: String.raw`n(\lambda)`, key: "cloak_n" },
      { tex: String.raw`\lambda`, key: "cloak_lambda", unit: "µm" },
      { tex: "A", key: "cloak_A" },
      { tex: "B", key: "cloak_B", unit: "µm²" },
      { tex: "n_F, n_C", key: "cloak_nFC" },
      { tex: "n_d", key: "cloak_nd" },
    ],
  },
  christiansen: {
    tex: String.raw`A_g + \frac{B_g}{\lambda^2} = A_l + \frac{B_l}{\lambda^2}, \qquad B_l = \frac{n_D - 1}{V\,(\lambda_F^{-2} - \lambda_C^{-2})}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "cloak_lambda", unit: "µm" },
      { tex: "A_g, B_g", key: "cloak_ABg" },
      { tex: "A_l, B_l", key: "cloak_ABl" },
      { tex: "n_D", key: "cloak_nD" },
      { tex: "V", key: "cloak_V" },
    ],
  },
  vanish: {
    tex: String.raw`n_l = n_g \ \Rightarrow\ R_0 = 0, \quad D = 0`,
    symbols: [
      { tex: "n_l", key: "cloak_nl" },
      { tex: "n_g", key: "cloak_ng" },
      { tex: "R_0", key: "cloak_R0" },
      { tex: "D", key: "cloak_D", unit: "rad" },
    ],
  },
});
