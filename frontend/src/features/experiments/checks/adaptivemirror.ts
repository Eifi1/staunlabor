import { exhibitChecks } from "../check-types";
import cases from "./adaptivemirror.json";

const R0 = { tex: "r_0", key: "adaptivemirror_r0", unit: "m" };
const LAMBDA = { tex: String.raw`\lambda`, key: "adaptivemirror_lambda", unit: "m" };
const D = { tex: "D", key: "adaptivemirror_D", unit: "m" };
const V = { tex: "v", key: "adaptivemirror_v", unit: "m/s" };
const TAU = { tex: String.raw`\tau`, key: "adaptivemirror_tau", unit: "s" };
const GAP = { tex: "d", key: "adaptivemirror_d", unit: "m" };
const S = { tex: "S", key: "adaptivemirror_S" };

export const CHECKS = exhibitChecks(cases, {
  calm: {
    tex: String.raw`\begin{gathered} r_0(\lambda) = r_0\left(\frac{\lambda}{0.5\ \text{µm}}\right)^{6/5} \\ r_0 = 0.2\ \text{m}, \quad \lambda = 2.2\ \text{µm} \end{gathered}`,
    symbols: [R0, LAMBDA],
  },
  fine: {
    tex: String.raw`\begin{gathered} \sigma_d^2 = 0.28\left(\frac{d}{r_0}\right)^{5/3} \\ d = \frac{D}{19}, \quad r_0 = 0.710\ \text{m} \end{gathered}`,
    symbols: [{ tex: String.raw`\sigma_d^2`, key: "adaptivemirror_sigma_d", unit: "rad²" }, GAP, R0, D],
  },
  late: {
    tex: String.raw`\begin{gathered} \sigma_\tau^2 = 28.4\,(\tau f_G)^{5/3} \\ f_G = 2.31\,\lambda^{-6/5} \bigl(J\,v^{5/3}\bigr)^{3/5} \\ J = \frac{r_0^{-5/3}}{0.423\,k^2} \end{gathered}`,
    symbols: [
      { tex: String.raw`\sigma_\tau^2`, key: "adaptivemirror_sigma_tau", unit: "rad²" },
      TAU,
      { tex: "f_G", key: "adaptivemirror_fG", unit: "Hz" },
      LAMBDA,
      { tex: "J", key: "adaptivemirror_J", unit: "m^(1/3)" },
      V,
      R0,
      { tex: "k", key: "adaptivemirror_k", unit: "1/m" },
    ],
  },
  sharp: {
    tex: String.raw`\begin{gathered} S = e^{-(\sigma_d^2 + \sigma_\tau^2)} \\ \sigma_d^2 = 0.28\left(\frac{d}{r_0}\right)^{5/3} \\ \sigma_\tau^2 = 6.88\left(\frac{v\,\tau}{r_0}\right)^{5/3} \end{gathered}`,
    symbols: [
      S,
      { tex: String.raw`\sigma_d^2`, key: "adaptivemirror_sigma_d", unit: "rad²" },
      { tex: String.raw`\sigma_\tau^2`, key: "adaptivemirror_sigma_tau", unit: "rad²" },
      GAP,
      R0,
      V,
      TAU,
    ],
  },
  limit: {
    tex: String.raw`\begin{gathered} \theta = \frac{\lambda}{D} \\ \lambda = 2.2\ \text{µm}, \quad D = 8.2\ \text{m} \end{gathered}`,
    symbols: [{ tex: String.raw`\theta`, key: "adaptivemirror_theta", unit: "rad" }, LAMBDA, D],
  },
  drawn: {
    tex: String.raw`\begin{gathered} S \approx e^{-\sigma^2} \\ \sigma^2 = \sum_{f > 1/(2d)} \Phi(f)\,\Delta f^2 \\ \Phi(f) = 0.023\;r_0^{-5/3} f^{-11/3} \end{gathered}`,
    symbols: [
      S,
      { tex: String.raw`\sigma^2`, key: "adaptivemirror_sigma", unit: "rad²" },
      { tex: "f", key: "adaptivemirror_f", unit: "1/m" },
      { tex: String.raw`\Delta f`, key: "adaptivemirror_df", unit: "1/m" },
      { tex: String.raw`\Phi`, key: "adaptivemirror_Phi", unit: "m²" },
      GAP,
      R0,
    ],
  },
});
