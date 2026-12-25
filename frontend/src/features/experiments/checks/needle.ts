import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./needle.json";

/** Buffon's needle's: the chance of a crossing, the needle, the lines' spacing, the needles. */
const NEEDLE_P: CheckSymbol = { tex: "p", key: "needle_p" };
const NEEDLE_L: CheckSymbol = { tex: "l", key: "needle_l", unit: "m" };
const NEEDLE_D: CheckSymbol = { tex: "d", key: "needle_d", unit: "m" };
const NEEDLE_N: CheckSymbol = { tex: "N", key: "needle_N" };

export const CHECKS = exhibitChecks(cases, {
  buffon: {
    tex: String.raw`p = \frac{2}{\pi}\cdot\frac{l}{d}, \qquad \sigma_p = \sqrt{\frac{p\,(1-p)}{N}}`,
    symbols: [NEEDLE_P, NEEDLE_L, NEEDLE_D, NEEDLE_N, { tex: String.raw`\sigma_p`, key: "needle_sigma_p" }],
  },
  long: {
    tex: String.raw`P = \frac{2}{\pi}\arccos\frac{d}{l} + \frac{2}{\pi}\cdot\frac{l}{d}\left(1 - \sqrt{1 - \left(\frac{d}{l}\right)^2}\,\right)`,
    symbols: [{ tex: "P", key: "needle_P" }, NEEDLE_L, NEEDLE_D],
  },
  noodle: {
    tex: String.raw`\mu = \frac{2\,l}{\pi\,d}, \qquad \sigma_\mu \le \frac{\sqrt{2\mu - \mu^2}}{\sqrt{N}}`,
    symbols: [
      { tex: String.raw`\mu`, key: "needle_mu" },
      NEEDLE_L,
      NEEDLE_D,
      NEEDLE_N,
      { tex: String.raw`\sigma_\mu`, key: "needle_sigma_mu" },
    ],
  },
  lazzarini: {
    tex: String.raw`\pi \approx \frac{5}{3}\cdot\frac{n}{x}, \qquad x = \frac{113\,n}{213}`,
    symbols: [
      { tex: "n", key: "needle_n" },
      { tex: "x", key: "needle_x" },
    ],
  },
  spread: {
    tex: String.raw`\operatorname{Var}\!\left(\frac{N_n}{2Ln}\right) = \frac{\pi - 2L}{2Ln\pi^2}, \qquad \sigma_\pi = \pi^2\,\sigma_{1/\pi}`,
    symbols: [
      { tex: "N_n", key: "needle_Nn" },
      { tex: "L", key: "needle_L" },
      { tex: "n", key: "needle_n" },
      { tex: String.raw`\sigma_\pi`, key: "needle_sigma_pi" },
      { tex: String.raw`\sigma_{1/\pi}`, key: "needle_sigma_inv" },
    ],
  },
  scatter: {
    tex: String.raw`\sigma^2 = n\,p\,q, \qquad \operatorname{Var}[S^2] = \frac{\sigma^4}{M}\left(\kappa - 1 + \frac{2}{M-1}\right), \qquad \kappa = 3 + \frac{1 - 6pq}{npq}`,
    symbols: [
      { tex: String.raw`\sigma^2`, key: "needle_sigma2" },
      { tex: "n", key: "needle_run" },
      NEEDLE_P,
      { tex: "q", key: "needle_q" },
      { tex: "S^2", key: "needle_S2" },
      { tex: "M", key: "needle_M" },
      { tex: String.raw`\kappa`, key: "needle_kappa" },
    ],
  },
});
