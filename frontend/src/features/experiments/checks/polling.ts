import { exhibitChecks } from "../check-types";
import cases from "./polling.json";

const MARGIN = { tex: "M", key: "polling_M" };

export const CHECKS = exhibitChecks(cases, {
  thousand: {
    tex: String.raw`M = 1.96\,\sqrt{\frac{0.25}{1013}} = \frac{0.98}{\sqrt{1013}}`,
    symbols: [MARGIN],
  },
  ten_thousand: {
    tex: String.raw`M \approx \frac{1}{\sqrt{n}} = \frac{1}{\sqrt{10\,000}}`,
    symbols: [MARGIN, { tex: "n", key: "polling_n" }],
  },
  quarter: {
    tex: String.raw`M = \frac{0.98}{\sqrt{72\,000}}\,\sqrt{\frac{228\,000}{299\,999}}`,
    symbols: [MARGIN],
  },
  town: {
    tex: String.raw`\frac{M_\text{S}}{M_\text{L}} = \sqrt{\frac{20\,000-1000}{20\,000-1}}`,
    symbols: [
      { tex: String.raw`M_\text{S}`, key: "polling_MS" },
      { tex: String.raw`M_\text{L}`, key: "polling_ML" },
    ],
  },
  cover: {
    tex: String.raw`P\bigl(|q - p| \le M\bigr) \approx 95\,\%`,
    symbols: [{ tex: "P", key: "polling_P" }, { tex: "q", key: "polling_q" }, { tex: "p", key: "polling_p" }, MARGIN],
  },
  digest: {
    tex: String.raw`m = \frac{0.6246 \cdot 0.3754}{(0.6246 - 0.4292)^2}`,
    symbols: [{ tex: "m", key: "polling_m" }],
  },
});
