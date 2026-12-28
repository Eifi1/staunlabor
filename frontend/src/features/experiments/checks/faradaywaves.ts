import { exhibitChecks } from "../check-types";
import cases from "./faradaywaves.json";

const WAVE = { tex: String.raw`\lambda`, key: "faradaywaves_lambda", unit: "m" };
const K = { tex: "k", key: "faradaywaves_k", unit: "1/m" };
const DEPTH = { tex: "h", key: "faradaywaves_h", unit: "m" };
const GRAVITY = { tex: "g", key: "faradaywaves_g", unit: "m/s²" };
const TENSION = { tex: "T", key: "faradaywaves_T", unit: "N/m" };
const DENSITY = { tex: String.raw`\rho`, key: "faradaywaves_rho", unit: "kg/m³" };
const DAMPING = { tex: String.raw`\sigma`, key: "faradaywaves_sigma", unit: "1/s" };
const SWING = { tex: String.raw`\omega`, key: "faradaywaves_omega", unit: "rad/s" };
const SHAKING = { tex: "a", key: "faradaywaves_a", unit: "m/s²" };

export const CHECKS = exhibitChecks(cases, {
  half: {
    tex: String.raw`f = \frac{f_0}{2}, \qquad f_0 = 31\ \text{Hz}`,
    symbols: [
      { tex: "f", key: "faradaywaves_f", unit: "Hz" },
      { tex: "f_0", key: "faradaywaves_f0", unit: "Hz" },
    ],
  },
  reckoned: {
    tex: String.raw`\begin{gathered} (2\pi f)^2 = \\ \Bigl(g\,k + \frac{T}{\rho}\,k^3\Bigr)\tanh kh \\[4pt] k = \frac{2\pi}{\lambda} \end{gathered}`,
    symbols: [{ tex: "f", key: "faradaywaves_f", unit: "Hz" }, GRAVITY, K, TENSION, DENSITY, DEPTH, WAVE],
  },
  slowest: {
    tex: String.raw`\lambda_m = 1.7\ \text{cm}, \qquad f_0 = \frac{2\,c_m}{\lambda_m}`,
    symbols: [
      { tex: String.raw`\lambda_m`, key: "faradaywaves_lambdam", unit: "m" },
      { tex: "f_0", key: "faradaywaves_f0", unit: "Hz" },
      { tex: "c_m", key: "faradaywaves_cm", unit: "m/s" },
    ],
  },
  oil: {
    tex: String.raw`a_c = \frac{4\,\sigma\,\omega}{k\tanh kh}`,
    symbols: [{ tex: "a_c", key: "faradaywaves_ac", unit: "m/s²" }, DAMPING, SWING, K, DEPTH],
  },
  growth: {
    tex: String.raw`r = \frac{a\,k\tanh kh}{4\,\omega} - \sigma`,
    symbols: [{ tex: "r", key: "faradaywaves_r", unit: "1/s" }, SHAKING, K, DEPTH, SWING, DAMPING],
  },
  fed: {
    tex: String.raw`\overline{\cos\Omega t\,\sin(\Omega t + 90^\circ)} = \tfrac{1}{2}`,
    symbols: [
      { tex: String.raw`\Omega`, key: "faradaywaves_Omega", unit: "rad/s" },
      { tex: "t", key: "faradaywaves_t", unit: "s" },
    ],
  },
});
