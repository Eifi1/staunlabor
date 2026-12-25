import { exhibitChecks } from "../check-types";
import cases from "./pi.json";

export const CHECKS = exhibitChecks(cases, {
  feynman: {
    tex: String.raw`s_{999999} = 762`,
    symbols: [{ tex: "s", key: "pi_place" }],
  },
  counts: {
    tex: String.raw`\#\{\, d \in \{0, \dots, 9\} : O_d = O_d^{\ast} \,\} = 10`,
    symbols: [
      { tex: "O_d", key: "pi_count" },
      { tex: String.raw`O_d^{\ast}`, key: "pi_published" },
    ],
  },
  million: {
    tex: String.raw`P = 1 - \left(1 - 0.1^{d}\right)^{N}, \qquad d = 6,\ N = 10^6`,
    symbols: [
      { tex: "P", key: "pi_chance" },
      { tex: "d", key: "pi_digits" },
      { tex: "N", key: "pi_decimals" },
    ],
  },
  station: {
    tex: String.raw`P = 1 - \left(1 - 0.1^{d}\right)^{N}, \qquad d = 6,\ N = 10^7`,
    symbols: [
      { tex: "P", key: "pi_chance" },
      { tex: "d", key: "pi_digits" },
      { tex: "N", key: "pi_decimals" },
    ],
  },
  share: {
    tex: String.raw`\hat p = \frac{f}{M}, \quad \sigma_{\hat p} = \sqrt{\frac{p\,(1-p)}{M}}, \quad \lvert \hat p - p \rvert \le 3\,\sigma_{\hat p}`,
    symbols: [
      { tex: String.raw`\hat p`, key: "pi_share" },
      { tex: "f", key: "pi_found" },
      { tex: "M", key: "pi_strings" },
      { tex: "p", key: "pi_p" },
      { tex: String.raw`\sigma_{\hat p}`, key: "pi_error" },
    ],
  },
  wait: {
    tex: String.raw`\operatorname{E}[T] = 10^6 + 10^5 + 10^4 + 10^3 + 10^2 + 10 = 1\,111\,110`,
    symbols: [{ tex: String.raw`\operatorname{E}[T]`, key: "pi_wait" }],
  },
});
