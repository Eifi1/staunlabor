import { exhibitChecks } from "../check-types";
import cases from "./smallvillages.json";

const CHANCE = { tex: "p", key: "smallvillages_p" };
const PUPILS = { tex: "n", key: "smallvillages_n" };
const COUNT = { tex: "k", key: "smallvillages_k" };
const DAYS = { tex: "T", key: "smallvillages_T" };
const SPREAD = { tex: String.raw`\sigma`, key: "smallvillages_sigma" };

export const CHECKS = exhibitChecks(cases, {
  coin: {
    tex: String.raw`P(4) = \binom{6}{4}\, 0.3^4 \cdot 0.7^2`,
    symbols: [{ tex: "P(4)", key: "smallvillages_P4" }],
  },
  spread: {
    tex: String.raw`\sigma = \sqrt{\frac{p\,(1-p)}{n}} = \sqrt{\frac{0.5 \cdot 0.5}{100}}`,
    symbols: [SPREAD, CHANCE, PUPILS],
  },
  small: {
    tex: String.raw`T = 365 \cdot \sum_{k=10}^{15} \binom{15}{k}\, \frac{1}{2^{15}}`,
    symbols: [DAYS, COUNT],
  },
  large: {
    tex: String.raw`T = 365 \cdot \sum_{k=28}^{45} \binom{45}{k}\, \frac{1}{2^{45}}`,
    symbols: [DAYS, COUNT],
  },
  funnel: {
    tex: String.raw`P\!\left( \left| \tfrac{k}{n} - p \right| \le 3\sigma \right) \approx 99.73\,\%`,
    symbols: [{ tex: "P", key: "smallvillages_P" }, COUNT, PUPILS, CHANCE, SPREAD],
  },
  equal: {
    tex: String.raw`A = \frac{20}{100}`,
    symbols: [{ tex: "A", key: "smallvillages_A" }],
  },
});
