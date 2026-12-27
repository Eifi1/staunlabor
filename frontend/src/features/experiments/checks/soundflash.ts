import { exhibitChecks } from "../check-types";
import cases from "./soundflash.json";

const EYE = { tex: String.raw`\sigma_V`, key: "soundflash_eye" };
const EAR = { tex: String.raw`\sigma_A`, key: "soundflash_ear" };
const SPREAD = { tex: String.raw`\sigma_\mu`, key: "soundflash_spread" };
const EXPECTED = { tex: String.raw`\mu`, key: "soundflash_mu" };
const SHARE = { tex: "A", key: "soundflash_A" };
const ONE_EVENT = { tex: "n_1", key: "soundflash_n1" };
const BELOW = { tex: String.raw`\Phi`, key: "soundflash_Phi" };

export const CHECKS = exhibitChecks(cases, {
  fused: {
    tex: String.raw`\begin{gathered} n_1 = \frac{w_V\cdot 1 + w_A\cdot 2 + w_\mu\,\mu}{w_V + w_A + w_\mu} \\ w_V = \tfrac{1}{\sigma_V^2}, \quad w_A = \tfrac{1}{\sigma_A^2} \\ w_\mu = \tfrac{1}{\sigma_\mu^2} \end{gathered}`,
    symbols: [ONE_EVENT, { tex: String.raw`w_V, w_A, w_\mu`, key: "soundflash_w" }, EXPECTED, EYE, EAR, SPREAD],
  },
  never: {
    tex: String.raw`\begin{gathered} A = 1 - \Phi\!\left(\frac{x^* - 1}{\sigma_V}\right) \\ x^* = 1.5 + (1.5 - \mu)\,\frac{\sigma_V^2}{\sigma_\mu^2} \end{gathered}`,
    symbols: [SHARE, BELOW, { tex: "x^*", key: "soundflash_x" }, EXPECTED, EYE, SPREAD],
  },
  certain: {
    tex: String.raw`\begin{gathered} A = 1 - \Phi\!\left(\frac{1.5 - n_1}{s}\right) \\ s = \frac{\sqrt{w_V + w_A}}{w_V + w_A + w_\mu} \end{gathered}`,
    symbols: [
      SHARE,
      BELOW,
      ONE_EVENT,
      { tex: "s", key: "soundflash_s" },
      { tex: String.raw`w_V, w_A, w_\mu`, key: "soundflash_w" },
    ],
  },
  together: {
    tex: String.raw`A = 1 - 0.43`,
    symbols: [SHARE],
  },
  apart: {
    tex: String.raw`A = 1 - 0.78`,
    symbols: [SHARE],
  },
});
