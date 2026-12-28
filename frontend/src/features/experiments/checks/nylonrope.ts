import { exhibitChecks } from "../check-types";
import cases from "./nylonrope.json";

const sigma = { tex: String.raw`\sigma`, key: "nylonrope_sigma", unit: "MPa" };
const lambda = { tex: String.raw`\lambda`, key: "nylonrope_lambda" };
const links = { tex: "n", key: "nylonrope_n", unit: "mol" };
const strength = { tex: String.raw`\sigma = 28.9 + 39.7\,(\lambda - 1)`, symbols: [sigma, lambda] };

export const CHECKS = exhibitChecks(cases, {
  spun: {
    tex: String.raw`\begin{gathered} n = \frac{m_S}{M_S} \\ L = \frac{n\,M}{\tau} \end{gathered}`,
    symbols: [
      { tex: "L", key: "nylonrope_L", unit: "m" },
      links,
      { tex: "m_S", key: "nylonrope_mS", unit: "g" },
      { tex: "M_S", key: "nylonrope_MS", unit: "g/mol" },
      { tex: "M", key: "nylonrope_M", unit: "g/mol" },
      { tex: String.raw`\tau`, key: "nylonrope_tau", unit: "g/m" },
    ],
  },
  undrawn: strength,
  drawn: strength,
  weighed: {
    tex: String.raw`m_H = 2\,n\,M_H`,
    symbols: [
      { tex: "m_H", key: "nylonrope_mH", unit: "g" },
      links,
      { tex: "M_H", key: "nylonrope_MH", unit: "g/mol" },
    ],
  },
  turned: {
    tex: String.raw`\begin{gathered} \overline{\cos^2\theta} = \frac{\lambda^3}{k^2}\left(1 - \frac{\arctan k}{k}\right) \\ k = \sqrt{\lambda^3 - 1} \\ f = \tfrac{1}{2}\left(3\,\overline{\cos^2\theta} - 1\right) \end{gathered}`,
    symbols: [
      { tex: "f", key: "nylonrope_f" },
      { tex: String.raw`\theta`, key: "nylonrope_theta", unit: "°" },
      lambda,
      { tex: "k", key: "nylonrope_k" },
    ],
  },
  carries: {
    tex: String.raw`\begin{gathered} A = \frac{\tau}{\rho\,\lambda} \\ m = \frac{\sigma\,A}{g} \end{gathered}`,
    symbols: [
      { tex: "m", key: "nylonrope_m", unit: "kg" },
      { tex: String.raw`\sigma`, key: "nylonrope_sigma_pa", unit: "Pa" },
      { tex: "A", key: "nylonrope_A", unit: "m²" },
      { tex: String.raw`\tau`, key: "nylonrope_tau_kg", unit: "kg/m" },
      { tex: String.raw`\rho`, key: "nylonrope_rho", unit: "kg/m³" },
      lambda,
      { tex: "g", key: "nylonrope_g", unit: "m/s²" },
    ],
  },
});
