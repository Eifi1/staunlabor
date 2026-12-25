import { exhibitChecks } from "../check-types";
import cases from "./regression.json";

export const CHECKS = exhibitChecks(cases, {
  tenth_back: {
    tex: String.raw`E = m + r\,(x - m) = 80 + 0.9 \cdot (100 - 80)`,
    symbols: [
      { tex: "E", key: "regression_E" },
      { tex: "m", key: "regression_m" },
      { tex: "r", key: "regression_r" },
      { tex: "x", key: "regression_x" },
    ],
  },
  guessing: {
    tex: String.raw`E = m + 0 \cdot (x - m) = m = 50`,
    symbols: [
      { tex: "E", key: "regression_E" },
      { tex: "m", key: "regression_m" },
      { tex: "x", key: "regression_x" },
    ],
  },
  best_tenth: {
    tex: String.raw`M = m + \sigma\,\frac{\varphi(\alpha)}{p} = 50 + 10 \cdot \frac{\varphi(1.2816)}{0.1}`,
    symbols: [
      { tex: "M", key: "regression_M" },
      { tex: "m", key: "regression_m" },
      { tex: String.raw`\sigma`, key: "regression_sigma" },
      { tex: String.raw`\varphi`, key: "regression_phi" },
      { tex: String.raw`\alpha`, key: "regression_alpha" },
      { tex: "p", key: "regression_p" },
    ],
  },
  fifty: {
    tex: String.raw`\Delta = (1 - r)\,\sigma\,\frac{\varphi(\alpha)}{p} = 0.5 \cdot 10 \cdot \frac{\varphi(1.6449)}{0.05}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "regression_delta" },
      { tex: "r", key: "regression_r" },
      { tex: String.raw`\sigma`, key: "regression_sigma" },
      { tex: String.raw`\varphi`, key: "regression_phi" },
      { tex: String.raw`\alpha`, key: "regression_alpha" },
      { tex: "p", key: "regression_p" },
    ],
  },
  children: {
    tex: String.raw`b = \frac{\sum n\,(e - \bar e)(k - \bar k)}{\sum n\,(e - \bar e)^2}`,
    symbols: [
      { tex: "b", key: "regression_b", unit: "cm/cm" },
      { tex: "n", key: "regression_n" },
      { tex: "e", key: "regression_e", unit: "cm" },
      { tex: "k", key: "regression_k", unit: "cm" },
      { tex: String.raw`\bar e, \bar k`, key: "regression_bar", unit: "cm" },
    ],
  },
  parents: {
    tex: String.raw`b' = \frac{\sum n\,(e - \bar e)(k - \bar k)}{\sum n\,(k - \bar k)^2}`,
    symbols: [
      { tex: "b'", key: "regression_bp", unit: "cm/cm" },
      { tex: "n", key: "regression_n" },
      { tex: "e", key: "regression_e", unit: "cm" },
      { tex: "k", key: "regression_k", unit: "cm" },
      { tex: String.raw`\bar e, \bar k`, key: "regression_bar", unit: "cm" },
    ],
  },
});
