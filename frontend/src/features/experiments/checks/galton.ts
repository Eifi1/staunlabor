import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./galton.json";

/** The Galton board's: a bin's share, the rows, the bin, the share to the right, the middle. */
const GALTON_SHARE: CheckSymbol = { tex: "P(k)", key: "galton_share" };
const GALTON_ROWS: CheckSymbol = { tex: "n", key: "galton_rows" };
const GALTON_BIN: CheckSymbol = { tex: "k", key: "galton_bin" };
const GALTON_P: CheckSymbol = { tex: "p", key: "galton_p" };
const GALTON_MEAN: CheckSymbol = { tex: String.raw`\mu`, key: "galton_mean" };

export const CHECKS = exhibitChecks(cases, {
  eight_rows: {
    tex: String.raw`P(k) = \binom{n}{k}\,p^k\,(1-p)^{n-k}, \qquad P(4) = \binom{8}{4}\,\frac{1}{2^8} = \frac{70}{256}`,
    symbols: [GALTON_SHARE, GALTON_ROWS, GALTON_BIN, GALTON_P],
  },
  paths: {
    tex: String.raw`\binom{n}{k} = \frac{n!}{k!\,(n-k)!}, \qquad \binom{12}{6} = 924`,
    symbols: [{ tex: String.raw`\binom{n}{k}`, key: "galton_paths" }, GALTON_ROWS, GALTON_BIN],
  },
  tilted_mean: {
    tex: String.raw`\mu = \sum_{k=0}^{n} k\,P(k) = n\,p`,
    symbols: [GALTON_MEAN, GALTON_BIN, GALTON_SHARE, GALTON_ROWS, GALTON_P],
  },
  tilted_spread: {
    tex: String.raw`\sigma^2 = \sum_{k=0}^{n} (k-\mu)^2\,P(k) = n\,p\,(1-p)`,
    symbols: [
      { tex: String.raw`\sigma^2`, key: "galton_variance" },
      GALTON_MEAN,
      GALTON_BIN,
      GALTON_SHARE,
      GALTON_ROWS,
      GALTON_P,
    ],
  },
  seeded_run: {
    tex: String.raw`\bar k = \frac{1}{N}\sum_{i=1}^{N} k_i \approx n\,p, \qquad \sigma_{\bar k} = \frac{\sqrt{n\,p\,(1-p)}}{\sqrt{N}}`,
    symbols: [
      { tex: String.raw`\bar k`, key: "galton_run_mean" },
      { tex: "N", key: "galton_balls" },
      { tex: "k_i", key: "galton_ball_bin" },
      { tex: String.raw`\sigma_{\bar k}`, key: "galton_standard_error" },
      GALTON_ROWS,
      GALTON_P,
    ],
  },
  de_moivre: {
    tex: String.raw`\binom{n}{k}\,p^k q^{n-k} \simeq \frac{1}{\sqrt{2\pi\,n p q}}\,e^{-\frac{(k-np)^2}{2npq}}, \qquad \frac{1}{4^m}\binom{2m}{m} = \frac{1}{\sqrt{\pi m}}\left(1 - \frac{1}{8m} + \frac{1}{128m^2} + \dots\right)`,
    symbols: [GALTON_ROWS, GALTON_BIN, GALTON_P, { tex: "q", key: "galton_q" }, { tex: "m", key: "galton_half" }],
  },
});
