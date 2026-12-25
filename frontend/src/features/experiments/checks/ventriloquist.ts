import { exhibitChecks } from "../check-types";
import cases from "./ventriloquist.json";

const WEIGHT = { tex: "w_V", key: "ventriloquist_wV" };
const EYE = { tex: String.raw`\sigma_V`, key: "ventriloquist_sV", unit: "°" };
const EAR = { tex: String.raw`\sigma_A`, key: "ventriloquist_sA", unit: "°" };
const BOTH = { tex: String.raw`\sigma_{AV}`, key: "ventriloquist_sAV", unit: "°" };
const APART = { tex: "d", key: "ventriloquist_d", unit: "°" };
const HEARD = { tex: String.raw`\bar s`, key: "ventriloquist_heard", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  weight: {
    tex: String.raw`\begin{aligned} w_V &= \frac{\sigma_A^2}{\sigma_A^2 + \sigma_V^2} \\[4pt] &= \frac{9.2^2}{9.2^2 + 2.14^2} \end{aligned}`,
    symbols: [WEIGHT, EAR, EYE],
  },
  spread: {
    tex: String.raw`\sigma_{AV} = \frac{\sigma_A\,\sigma_V}{\sqrt{\sigma_A^2 + \sigma_V^2}}`,
    symbols: [BOTH, EAR, EYE],
  },
  middle: {
    tex: String.raw`\sigma_V = \sigma_A \;\Rightarrow\; \bar s = \frac d2`,
    symbols: [EYE, EAR, HEARD, APART],
  },
  product: {
    tex: String.raw`\begin{gathered} \bar s = \frac{\sum_x x\,p(x)}{\sum_x p(x)} \\[4pt] p(x) = e^{-\frac{x^2}{2\sigma_A^2}}\; e^{-\frac{(x - d)^2}{2\sigma_V^2}} \end{gathered}`,
    symbols: [
      HEARD,
      { tex: "x", key: "ventriloquist_x", unit: "°" },
      { tex: "p(x)", key: "ventriloquist_p" },
      EAR,
      EYE,
      APART,
    ],
  },
  least: {
    tex: String.raw`\begin{aligned} &\sigma_{AV} = \\ &\min_w \sqrt{(1 - w)^2 \sigma_A^2 + w^2 \sigma_V^2} \end{aligned}`,
    symbols: [BOTH, { tex: "w", key: "ventriloquist_w" }, EAR, EYE],
  },
  swapped: {
    tex: String.raw`\bar s = 8 \cdot \frac{2.14^2}{2.14^2 + 9.2^2}`,
    symbols: [HEARD],
  },
});
