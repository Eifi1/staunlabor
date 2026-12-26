import { exhibitChecks } from "../check-types";
import cases from "./noglare.json";

const SHARE = { tex: "R", key: "noglare_R" };
const LEFT = { tex: String.raw`R_{1/4}`, key: "noglare_Rq" };
const GLASS = { tex: String.raw`n_\text{g}`, key: "noglare_ng" };
const LAYER = { tex: "n", key: "noglare_n" };
const QUARTER = {
  tex: String.raw`R_{1/4} = \left(\frac{n_\text{g} - n^2}{n_\text{g} + n^2}\right)^2`,
  symbols: [LEFT, GLASS, LAYER],
};
const BARE = { tex: String.raw`R = \left(\frac{1 - n_\text{g}}{1 + n_\text{g}}\right)^2`, symbols: [SHARE, GLASS] };

export const CHECKS = exhibitChecks(cases, {
  bare: BARE,
  coated: QUARTER,
  average: {
    tex: String.raw`\bar R = \frac{1}{N}\sum_{\lambda = 400\,\text{nm}}^{700\,\text{nm}} R(\lambda)`,
    symbols: [
      { tex: String.raw`\bar R`, key: "noglare_Rmean" },
      { tex: "N", key: "noglare_N" },
      { tex: String.raw`R(\lambda)`, key: "noglare_Rl" },
      { tex: String.raw`\lambda`, key: "noglare_lambda", unit: "nm" },
    ],
  },
  ideal: { tex: String.raw`n = \sqrt{n_\text{g}} \ \Rightarrow\ R_{1/4} = 0`, symbols: [LAYER, GLASS, LEFT] },
  half: {
    tex: String.raw`\begin{gathered} 2\,n\,d = \lambda \\[4pt] R = \left(\frac{1 - n_\text{g}}{1 + n_\text{g}}\right)^2 \end{gathered}`,
    symbols: [
      LAYER,
      { tex: "d", key: "noglare_d", unit: "nm" },
      { tex: String.raw`\lambda`, key: "noglare_lambda", unit: "nm" },
      SHARE,
      GLASS,
    ],
  },
  mirror: QUARTER,
});
