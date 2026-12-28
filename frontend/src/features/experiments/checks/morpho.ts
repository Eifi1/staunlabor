import { exhibitChecks } from "../check-types";
import cases from "./morpho.json";

const LIGHT = { tex: String.raw`\lambda`, key: "morpho_lambda", unit: "nm" };
const LAYER = { tex: "d_1", key: "morpho_d1", unit: "nm" };
const GAP = { tex: "d_2", key: "morpho_d2", unit: "nm" };
const CHITIN = { tex: "n_1", key: "morpho_n1" };
const FILLING = { tex: "n_2", key: "morpho_n2" };
const STACK = [LIGHT, CHITIN, LAYER, FILLING, GAP];

/** `λ = 2(n₁d₁ + n₂d₂)` with the page's sizes and the filling's index. */
const inStep = (index: string) =>
  String.raw`\begin{gathered} \lambda = 2\,(n_1 d_1 + n_2 d_2) \\ n_1 = 1.56, \quad n_2 = ${index} \\ d_1 = 54\ \text{nm}, \quad d_2 = 142\ \text{nm} \end{gathered}`;

export const CHECKS = exhibitChecks(cases, {
  dry: { tex: inStep("1.00"), symbols: STACK },
  methanol: { tex: inStep("1.326"), symbols: STACK },
  nitrogen: { tex: inStep("1.200"), symbols: STACK },
  mirror: {
    tex: String.raw`\begin{gathered} R = \left(\frac{n_1^{2N} - 1}{n_1^{2N} + 1}\right)^2 \\ n_1 = 1.56, \quad N = 4 \end{gathered}`,
    symbols: [{ tex: "R", key: "morpho_R" }, CHITIN, { tex: "N", key: "morpho_N" }],
  },
  slant: {
    tex: String.raw`\begin{aligned} \lambda &= \frac{2 n_1 d_1}{\cos\theta_1} \\ &\quad - 2 d_1 \tan\theta_1 \sin\theta \\ &\quad + \frac{2 n_2 d_2}{\cos\theta_2} \\ &\quad - 2 d_2 \tan\theta_2 \sin\theta \\ \sin\theta &= n_1 \sin\theta_1 = n_2 \sin\theta_2 \\ \theta &= 45° \end{aligned}`,
    symbols: [
      ...STACK,
      { tex: String.raw`\theta`, key: "morpho_theta", unit: "°" },
      { tex: String.raw`\theta_1`, key: "morpho_theta1", unit: "°" },
      { tex: String.raw`\theta_2`, key: "morpho_theta2", unit: "°" },
    ],
  },
  pigment: {
    tex: String.raw`\begin{gathered} M = e^{-4\pi k d/\lambda} \\ k = 2.5\,e^{-\lambda/270\ \text{nm}} \\ d = 160\ \text{nm}, \quad \lambda = 450\ \text{nm} \end{gathered}`,
    symbols: [
      { tex: "M", key: "morpho_M" },
      { tex: "k", key: "morpho_k" },
      { tex: "d", key: "morpho_d", unit: "nm" },
      LIGHT,
    ],
  },
});
