import { exhibitChecks } from "../check-types";
import cases from "./poissonrain.json";

const LAW = [
  { tex: "k", key: "poissonrain_k" },
  { tex: String.raw`\lambda`, key: "poissonrain_lambda" },
];

export const CHECKS = exhibitChecks(cases, {
  squares: {
    tex: String.raw`\begin{gathered} E_0 = 576 \cdot e^{-\lambda} \\ \lambda = \frac{537}{576} \end{gathered}`,
    symbols: [
      { tex: "E_0", key: "poissonrain_E0" },
      { tex: String.raw`\lambda`, key: "poissonrain_lambda" },
    ],
  },
  fit: {
    tex: String.raw`\begin{gathered} p = e^{-X/2}\,\Big(1 + \frac{X}{2}\Big) \\ X = \sum_k \frac{(O_k - E_k)^2}{E_k} \end{gathered}`,
    symbols: [
      { tex: "p", key: "poissonrain_p" },
      { tex: "X", key: "poissonrain_X" },
      { tex: "O_k", key: "poissonrain_O" },
      { tex: "E_k", key: "poissonrain_E" },
      { tex: "k", key: "poissonrain_k" },
    ],
  },
  calls: {
    tex: String.raw`P = \sum_{k=1}^{4} \frac{\lambda^k}{k!}\,e^{-\lambda}, \quad \lambda = 3`,
    symbols: [{ tex: "P", key: "poissonrain_P" }, ...LAW],
  },
  triples: {
    tex: String.raw`\begin{gathered} \begin{aligned} W = 52\,\Big(1 &- e^{-\lambda}\\[-2pt] &\cdot\Big(1 + \lambda + \frac{\lambda^2}{2}\Big)\Big) \end{aligned} \\ \lambda = 1 \end{gathered}`,
    symbols: [
      { tex: "W", key: "poissonrain_W" },
      { tex: String.raw`\lambda`, key: "poissonrain_lambda" },
    ],
  },
  even: {
    tex: String.raw`Q = \frac{52!}{52^{52}}`,
    symbols: [
      { tex: "Q", key: "poissonrain_Q" },
      { tex: "52!", key: "poissonrain_factorial" },
    ],
  },
  pair: {
    tex: String.raw`P = 1 - \frac{52}{52} \cdot \frac{51}{52} \cdots \frac{41}{52}`,
    symbols: [{ tex: "P", key: "poissonrain_pair" }],
  },
});
