import { exhibitChecks } from "../check-types";
import cases from "./drake.json";

const N = { tex: "N", key: "drake_N" };
const RATE = { tex: "r", key: "drake_r" };
const PROBABILITY = { tex: "P", key: "drake_P" };

export const CHECKS = exhibitChecks(cases, {
  low: {
    tex: String.raw`\begin{gathered} N = R_*\, f_\mathrm{p}\, n_\mathrm{e}\, f_\mathrm{l}\, f_\mathrm{i}\, f_\mathrm{c}\, L \\ = 1 \cdot 0.2 \cdot 1 \cdot 1 \cdot 1 \cdot 0.1 \cdot 10^3 \end{gathered}`,
    symbols: [N, { tex: String.raw`R_*, \dots, L`, key: "drake_factors" }],
  },
  high: {
    tex: String.raw`N = 1 \cdot 0.5 \cdot 5 \cdot 1 \cdot 1 \cdot 0.2 \cdot 10^8`,
    symbols: [N],
  },
  alone: {
    tex: String.raw`P(N < 1) = 0.52`,
    symbols: [PROBABILITY, N],
  },
  median: {
    tex: String.raw`P(N < 0.32) = \tfrac12`,
    symbols: [PROBABILITY, N],
  },
  mean: {
    tex: String.raw`\overline{N} = 27 \cdot 10^6`,
    symbols: [{ tex: String.raw`\overline{N}`, key: "drake_mean" }],
  },
  known_life: {
    tex: String.raw`\begin{gathered} P = \tfrac12 + \tfrac1\pi \\ {} \cdot \int_0^\infty \frac{\sin(u x)}{u}\, S(u)\, \mathrm{d}u \\ S(u) = \prod_{k=1}^{6} \frac{\sin(w_k u/2)}{w_k u/2} \\ x = -\lg\!\left(1 - \mathrm{e}^{-r}\right) - 3.5 \\ r = 1 \end{gathered}`,
    symbols: [
      PROBABILITY,
      { tex: "w_k", key: "drake_w" },
      { tex: "S", key: "drake_S" },
      { tex: "u", key: "drake_u" },
      { tex: "x", key: "drake_x" },
      RATE,
    ],
  },
});
