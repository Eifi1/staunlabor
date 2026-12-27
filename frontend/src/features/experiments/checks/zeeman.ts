import { exhibitChecks } from "../check-types";
import cases from "./zeeman.json";

const D = { tex: "D", key: "zeeman_D", unit: "m" };
const G = { tex: "g", key: "zeeman_g" };
const LAMBDA = { tex: String.raw`\lambda`, key: "zeeman_lambda", unit: "m" };
const K = { tex: "K", key: "zeeman_K", unit: "1/(T·m)" };
const LIGHT = { tex: "c", key: "zeeman_c", unit: "m/s" };
const HEAT = [
  { tex: "k", key: "zeeman_k", unit: "J/K" },
  { tex: "T", key: "zeeman_T", unit: "K" },
  { tex: "m", key: "zeeman_m", unit: "kg" },
];

export const CHECKS = exhibitChecks(cases, {
  apart: {
    tex: String.raw`\begin{gathered} D = 2\,K\,g\,\lambda^2 B \\ K = 46.7\ \tfrac{1}{\text{T}\,\text{m}} \\ B = 0.29\ \text{T}, \quad g = 2.5 \end{gathered}`,
    symbols: [D, K, G, LAMBDA, { tex: "B", key: "zeeman_B", unit: "T" }],
  },
  hale: {
    tex: String.raw`\begin{gathered} B = \frac{D}{2\,K\,g\,\lambda^2} \\ D = 25.2\ \text{pm} \end{gathered}`,
    symbols: [{ tex: "B", key: "zeeman_B", unit: "T" }, D, K, G, LAMBDA],
  },
  heat: {
    tex: String.raw`\begin{gathered} b = \lambda\,\sqrt{\frac{8\,k\,T \ln 2}{m\,c^2}} \\ T = 4000\ \text{K} \end{gathered}`,
    symbols: [{ tex: "b", key: "zeeman_b", unit: "m" }, LAMBDA, ...HEAT, LIGHT],
  },
  edge: {
    tex: String.raw`\begin{gathered} B = \frac{B_0}{1 + \rho^2} \\ B_0 = 0.29\ \text{T}, \quad \rho = 1 \end{gathered}`,
    symbols: [
      { tex: "B", key: "zeeman_B", unit: "T" },
      { tex: "B_0", key: "zeeman_B0", unit: "T" },
      { tex: String.raw`\rho`, key: "zeeman_rho" },
    ],
  },
  gravity: {
    tex: String.raw`\begin{gathered} B \cos\gamma = \frac{\lambda_1 - \lambda_2}{2\,K\,g\,\lambda^2} \\ \gamma = 60^\circ \end{gathered}`,
    symbols: [
      { tex: "B", key: "zeeman_B", unit: "T" },
      { tex: String.raw`\gamma`, key: "zeeman_gamma", unit: "°" },
      { tex: String.raw`\lambda_1, \lambda_2`, key: "zeeman_lambda12", unit: "m" },
      K,
      G,
      LAMBDA,
    ],
  },
  parting: {
    tex: String.raw`\begin{gathered} B = \frac{w}{\sqrt{2}\,K\,g\,\lambda^2} \\ w = \frac{\lambda}{c}\sqrt{\frac{2\,k\,T}{m} + \xi^2} \end{gathered}`,
    symbols: [
      { tex: "B", key: "zeeman_B", unit: "T" },
      { tex: "w", key: "zeeman_w", unit: "m" },
      K,
      G,
      LAMBDA,
      LIGHT,
      ...HEAT,
      { tex: String.raw`\xi`, key: "zeeman_xi", unit: "m/s" },
    ],
  },
});
