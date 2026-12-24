import { exhibitChecks } from "../check-types";
import cases from "./decay.json";

export const CHECKS = exhibitChecks(cases, {
  half_life: {
    tex: String.raw`\left(\tfrac{5}{6}\right)^{\tau} N_0 = \tfrac{1}{2} N_0, \quad \tau = \frac{\ln 2}{\ln(6/5)}`,
    symbols: [
      { tex: String.raw`\tau`, key: "decay_tau" },
      { tex: "N_0", key: "decay_n0" },
    ],
  },
  four_throws: {
    tex: String.raw`N = \left(\tfrac{5}{6}\right)^{t} N_0, \quad \left(\tfrac{5}{6}\right)^{4} \cdot 100 = 48.2`,
    symbols: [
      { tex: "N", key: "decay_left" },
      { tex: "t", key: "decay_throws" },
      { tex: "N_0", key: "decay_n0" },
    ],
  },
  three_half_lives: {
    tex: String.raw`N(t) = N_0\,2^{-t/t_{1/2}}, \qquad N(3\,t_{1/2}) = \frac{N_0}{8}`,
    symbols: [
      { tex: "N(t)", key: "decay_curve" },
      { tex: "t_{1/2}", key: "decay_half" },
      { tex: "t", key: "decay_throws" },
      { tex: "N_0", key: "decay_n0" },
    ],
  },
  spread: {
    tex: String.raw`\begin{aligned} \sigma_k^2 &= N_0\,q^k\,(1-q^k) \\ &= q^2\,\sigma_{k-1}^2 + p\,q\,N_0\,q^{k-1} \end{aligned}`,
    symbols: [
      { tex: String.raw`\sigma_k`, key: "decay_spread" },
      { tex: "N_0", key: "decay_n0" },
      { tex: "k", key: "decay_k" },
      { tex: "p", key: "decay_p" },
      { tex: "q", key: "decay_q" },
    ],
  },
  stay: {
    tex: String.raw`\operatorname{E}(X) = \frac{1}{p} = 6, \quad \sigma_{\bar X} = \frac{\sqrt{1-p}\,/\,p}{\sqrt{N}}`,
    symbols: [
      { tex: "X", key: "decay_life" },
      { tex: String.raw`\bar X`, key: "decay_stay" },
      { tex: "N", key: "decay_dice" },
      { tex: String.raw`\sigma_{\bar X}`, key: "decay_standard_error" },
      { tex: "p", key: "decay_p" },
    ],
  },
  six_or_one: {
    tex: String.raw`p = \tfrac{2}{6}, \quad \left(\tfrac{2}{3}\right)^{\tau} = \tfrac{1}{2}, \quad \tau = \frac{\ln 2}{\ln(3/2)}`,
    symbols: [
      { tex: "p", key: "decay_p" },
      { tex: String.raw`\tau`, key: "decay_tau" },
    ],
  },
});
