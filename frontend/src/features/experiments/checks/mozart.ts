import { exhibitChecks } from "../check-types";
import cases from "./mozart.json";

export const CHECKS = exhibitChecks(cases, {
  seven: {
    tex: String.raw`P(S) = \frac{\min(S - 1,\, 13 - S)}{36}, \qquad P(7) = \tfrac{6}{36} = \tfrac{1}{6}`,
    symbols: [
      { tex: "P(S)", key: "mozart_p" },
      { tex: "S", key: "mozart_s" },
    ],
  },
  table_size: {
    tex: String.raw`R \cdot C = 11 \cdot 16 = 176`,
    symbols: [
      { tex: "R", key: "mozart_rows" },
      { tex: "C", key: "mozart_columns" },
    ],
  },
  different_waltzes: {
    tex: String.raw`N = \prod_{k=1}^{16} n_k = 11^{14} \cdot 1 \cdot 2 = 759\,499\,667\,166\,482`,
    symbols: [
      { tex: "N", key: "mozart_n" },
      { tex: "n_k", key: "mozart_nk" },
    ],
  },
  likeliest: {
    tex: String.raw`P_{\max} = P(7)^{14} \cdot 1 \cdot \bigl(1 - P(11)\bigr) = \left(\tfrac{6}{36}\right)^{14} \cdot \tfrac{34}{36}`,
    symbols: [
      { tex: String.raw`P_{\max}`, key: "mozart_pmax" },
      { tex: "P(S)", key: "mozart_p" },
    ],
  },
  same_waltz: {
    tex: String.raw`P_{=} = \Bigl(\sum_{S=2}^{12} P(S)^2\Bigr)^{14} \cdot 1 \cdot \Bigl(\bigl(1 - P(11)\bigr)^2 + P(11)^2\Bigr)`,
    symbols: [
      { tex: "P_{=}", key: "mozart_psame" },
      { tex: "P(S)", key: "mozart_p" },
    ],
  },
  seeded_tally: {
    tex: String.raw`\hat p = \frac{w}{N}, \quad \sigma_{\hat p} = \sqrt{\frac{p\,(1-p)}{N}}, \quad \lvert \hat p - p \rvert \le 3\,\sigma_{\hat p}`,
    symbols: [
      { tex: String.raw`\hat p`, key: "mozart_share" },
      { tex: "w", key: "mozart_sevens" },
      { tex: "N", key: "mozart_throws" },
      { tex: "p", key: "mozart_p7" },
      { tex: String.raw`\sigma_{\hat p}`, key: "mozart_error" },
    ],
  },
});
