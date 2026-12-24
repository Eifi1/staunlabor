import { exhibitChecks } from "../check-types";
import cases from "./rings.json";

export const CHECKS = exhibitChecks(cases, {
  squares: {
    tex: String.raw`D_m^2 \propto m: \quad D_6^2 : D_1^2 = 12 : 2 = 6, \qquad t = \frac{r^2}{2R}`,
    symbols: [
      { tex: "D_m", key: "rings_D", unit: "m" },
      { tex: "m", key: "rings_m" },
      { tex: "t", key: "rings_t", unit: "m" },
      { tex: "r, R", key: "rings_rR", unit: "m" },
    ],
  },
  newton: {
    tex: String.raw`D_5 = 2\sqrt{5\,\lambda\,R}, \quad \lambda = 0.0000227\ \text{in}, \quad 2R = 182\ \text{in}; \qquad D_5^{\text{Newton}} = \tfrac{16}{79}\ \text{in}`,
    symbols: [
      { tex: "D_5", key: "rings_D5", unit: "m" },
      { tex: String.raw`\lambda`, key: "rings_lambda", unit: "m" },
      { tex: "R", key: "rings_R", unit: "m" },
    ],
  },
  water: {
    tex: String.raw`2\,n\,t = m\,\lambda \ \Rightarrow\ \frac{t_{\text{water}}}{t_{\text{air}}} = \frac{1}{n} = \frac{1}{1.333}; \quad \text{Newton: } 3 : 4`,
    symbols: [
      { tex: "n", key: "rings_n" },
      { tex: "t", key: "rings_t", unit: "m" },
      { tex: "m", key: "rings_m" },
      { tex: String.raw`\lambda`, key: "rings_lambda", unit: "m" },
    ],
  },
  young: {
    tex: String.raw`R_0 = \left(\frac{n_1 - n_2}{n_1 + n_2}\right)^2, \quad n_1 = 1.52,\ n_2 = 1.61, \quad n_1 < n_{\text{oil}} = 1.538 < n_2`,
    symbols: [
      { tex: "R_0", key: "rings_R0" },
      { tex: "n_1, n_2", key: "rings_n12" },
      { tex: String.raw`n_{\text{oil}}`, key: "rings_noil" },
    ],
  },
  fizeau: {
    tex: String.raw`N = \frac{(\lambda_1 + \lambda_2)/2}{\lambda_2 - \lambda_1}, \quad \lambda_1 = 588.995\ \text{nm},\ \lambda_2 = 589.592\ \text{nm}`,
    symbols: [
      { tex: "N", key: "rings_N" },
      { tex: String.raw`\lambda_1, \lambda_2`, key: "rings_l12", unit: "m" },
    ],
  },
  contour: {
    tex: String.raw`\Delta t = \frac{\lambda}{2} = 350\ \text{nm}, \qquad k = \frac{h}{\lambda/2} = \frac{1050\ \text{nm}}{350\ \text{nm}}`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "rings_dt", unit: "m" },
      { tex: String.raw`\lambda`, key: "rings_lambda", unit: "m" },
      { tex: "h", key: "rings_h", unit: "m" },
      { tex: "k", key: "rings_k" },
    ],
  },
});
