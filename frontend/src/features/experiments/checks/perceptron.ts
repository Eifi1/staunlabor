import { exhibitChecks } from "../check-types";
import cases from "./perceptron.json";

export const CHECKS = exhibitChecks(cases, {
  iris: {
    tex: String.raw`w_2 = \eta \sum_k y_k\, x_{2,k}`,
    symbols: [
      { tex: "w_2", key: "perceptron_w2", unit: "1/cm" },
      { tex: String.raw`\eta`, key: "perceptron_eta" },
      { tex: "y_k", key: "perceptron_yk" },
      { tex: "x_{2,k}", key: "perceptron_x2k", unit: "cm" },
    ],
  },
  corners: {
    tex: String.raw`Z = 2^4 - 2 = 14`,
    symbols: [{ tex: "Z", key: "perceptron_Z" }],
  },
  colourings: {
    tex: String.raw`Z = 2 \sum_{k=0}^{2} \binom{n - 1}{k} = 2\,(1 + 5 + 10) = 32`,
    symbols: [
      { tex: "Z", key: "perceptron_Z" },
      { tex: "n", key: "perceptron_n" },
      { tex: String.raw`\binom{n - 1}{k}`, key: "perceptron_binom" },
    ],
  },
  pair: {
    tex: String.raw`k \le \left( \frac{R}{\gamma} \right)^{\!2} = \left( \frac{\sqrt{1^2 + 1^2}}{1} \right)^{\!2} = 2`,
    symbols: [
      { tex: "k", key: "perceptron_k" },
      { tex: "R", key: "perceptron_R" },
      { tex: String.raw`\gamma`, key: "perceptron_gamma" },
    ],
  },
  push: {
    tex: String.raw`y\, \Delta s = \eta \left( x_1^2 + x_2^2 + 1 \right)`,
    symbols: [
      { tex: "y", key: "perceptron_y" },
      { tex: String.raw`\Delta s`, key: "perceptron_ds" },
      { tex: String.raw`\eta`, key: "perceptron_eta" },
      { tex: "x_1, x_2", key: "perceptron_x" },
    ],
  },
  layers: {
    tex: String.raw`A \oplus B = (A \lor B) \land \lnot (A \land B)`,
    symbols: [
      { tex: "A, B", key: "perceptron_AB" },
      { tex: String.raw`\oplus`, key: "perceptron_xor" },
      { tex: String.raw`\lor, \land, \lnot`, key: "perceptron_gates" },
    ],
  },
});
