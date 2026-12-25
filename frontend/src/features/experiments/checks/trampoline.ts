import { exhibitChecks } from "../check-types";
import cases from "./trampoline.json";

const K = { tex: "k", key: "trampoline_k", unit: "N/m" };
const M = { tex: "m", key: "trampoline_m", unit: "kg" };
const G = { tex: "g", key: "trampoline_g", unit: "m/s²" };
const N = { tex: "N", key: "trampoline_N" };
const OMEGA = { tex: String.raw`\omega`, key: "trampoline_omega", unit: "rad/s" };
const H = { tex: "h", key: "trampoline_h", unit: "m" };
const S = { tex: "s", key: "trampoline_s", unit: "m" };
const LAMBDA = { tex: String.raw`\lambda`, key: "trampoline_lambda" };

export const CHECKS = exhibitChecks(cases, {
  contact: {
    tex: String.raw`\begin{gathered} T = \frac{2}{\omega}\,\arccos\frac{-1}{N - 1} \\ \omega = \sqrt{\frac{k}{m}}, \quad N = 7 \\ k = 5690\ \text{N/m} \\ m = 60\ \text{kg} \end{gathered}`,
    symbols: [{ tex: "T", key: "trampoline_T", unit: "s" }, OMEGA, N, K, M],
  },
  flight: {
    tex: String.raw`\begin{gathered} t = \frac{2}{\omega}\,\sqrt{N^2 - 2N} \\ \omega = \sqrt{\frac{k}{m}}, \quad N = 7 \\ k = 5690\ \text{N/m} \\ m = 60\ \text{kg} \end{gathered}`,
    symbols: [{ tex: "t", key: "trampoline_t", unit: "s" }, OMEGA, N, K, M],
  },
  deepest: {
    tex: String.raw`\begin{gathered} t_d = \frac{1}{\omega}\left(\frac{\pi}{2} + \arctan\frac{g}{\omega\,v}\right) \\ \omega = \sqrt{\frac{k}{m}}, \quad v = 9\ \text{m/s} \\ m = 60.1\ \text{kg} \end{gathered}`,
    symbols: [
      { tex: "t_d", key: "trampoline_td", unit: "s" },
      OMEGA,
      { tex: "v", key: "trampoline_v", unit: "m/s" },
      K,
      M,
      G,
    ],
  },
  depth: {
    tex: String.raw`\begin{gathered} \tfrac12\,k\,z^2 = m\,g\,(h + z) \\ h = 2\ \text{m}, \quad m = 60\ \text{kg} \end{gathered}`,
    symbols: [{ tex: "z", key: "trampoline_z", unit: "m" }, K, M, G, H],
  },
  stretch: {
    tex: String.raw`\begin{gathered} \ddot z = g - \frac{k}{m}\,z \\ h' = (1 - \lambda)\,\frac{v^2}{2 g} \\ h = 2\ \text{m}, \quad s = 0.07\ \text{m} \\ \lambda = 0.15 \end{gathered}`,
    symbols: [
      { tex: "z", key: "trampoline_z", unit: "m" },
      { tex: String.raw`\ddot z`, key: "trampoline_zdd", unit: "m/s²" },
      { tex: "h'", key: "trampoline_h2", unit: "m" },
      { tex: "v", key: "trampoline_v2", unit: "m/s" },
      H,
      S,
      LAMBDA,
      K,
      M,
      G,
    ],
  },
  level: {
    tex: String.raw`\begin{gathered} \lambda\,(h + \Delta h) = \Delta h \\ \Delta h = \frac{k\,s}{m\,g}\left(z + \frac{s}{2}\right) \\ \tfrac12\,k\,z^2 = m\,g\,(h + s + z) \\ s = 0.07\ \text{m}, \quad \lambda = 0.15 \end{gathered}`,
    symbols: [
      H,
      { tex: String.raw`\Delta h`, key: "trampoline_dh", unit: "m" },
      LAMBDA,
      S,
      { tex: "z", key: "trampoline_z", unit: "m" },
      K,
      M,
      G,
    ],
  },
});
