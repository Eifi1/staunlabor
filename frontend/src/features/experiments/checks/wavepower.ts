import { exhibitChecks } from "../check-types";
import cases from "./wavepower.json";

const J = { tex: "J", key: "wavepower_J", unit: "W/m" };
const RHO = { tex: String.raw`\rho`, key: "wavepower_rho", unit: "kg/m³" };
const G = { tex: "g", key: "wavepower_g", unit: "m/s²" };
const H = { tex: "H", key: "wavepower_H", unit: "m" };
const T = { tex: "T", key: "wavepower_T", unit: "s" };
const LAMBDA = { tex: String.raw`\lambda`, key: "wavepower_lambda", unit: "m" };
const D = { tex: "d", key: "wavepower_d", unit: "m" };
const A = { tex: "a", key: "wavepower_a", unit: "m" };
const W = { tex: "w", key: "wavepower_w", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  flux: {
    tex: String.raw`J = \frac{\rho\,g^2 H^2\,T}{32\,\pi}`,
    symbols: [J, RHO, G, H, T],
  },
  sea: {
    tex: String.raw`\begin{gathered} J \approx 0.5\,H_s^2\,T, \\[0.4em] H = \frac{H_s}{\sqrt{2}} \end{gathered}`,
    symbols: [{ tex: "J", key: "wavepower_J_kw", unit: "kW/m" }, { tex: "H_s", key: "wavepower_Hs", unit: "m" }, T, H],
  },
  length: {
    tex: String.raw`\lambda = \frac{g\,T^2}{2\,\pi}`,
    symbols: [LAMBDA, G, T],
  },
  own: {
    tex: String.raw`\begin{gathered} T_0 = 2\pi\sqrt{\frac{d + d_w}{g}}, \\[0.4em] d_w = \frac{4\,a}{3\,\pi} \end{gathered}`,
    symbols: [{ tex: "T_0", key: "wavepower_T0", unit: "s" }, D, { tex: "d_w", key: "wavepower_dw", unit: "m" }, A, G],
  },
  widest: {
    tex: String.raw`w_{\max} = \frac{\lambda}{2\,\pi}`,
    symbols: [{ tex: String.raw`w_{\max}`, key: "wavepower_wmax", unit: "m" }, LAMBDA],
  },
  short: {
    tex: String.raw`\begin{gathered} w = \frac{2k\,V}{H}\left(2 - \frac{2k^2\,V}{H}\right), \\[0.4em] V = \pi a^2\,s\;e^{-k\,d}, \\[0.2em] k = \frac{2\,\pi}{\lambda} \end{gathered}`,
    symbols: [
      W,
      { tex: "k", key: "wavepower_k", unit: "1/m" },
      { tex: "V", key: "wavepower_V", unit: "m³" },
      H,
      A,
      { tex: "s", key: "wavepower_s", unit: "m" },
      D,
      LAMBDA,
    ],
  },
});
