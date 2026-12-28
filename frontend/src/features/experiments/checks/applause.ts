import { exhibitChecks } from "../check-types";
import cases from "./applause.json";

const LIMIT = { tex: String.raw`k_{\mathrm{c}}`, key: "applause_kc" };
const ORDER = { tex: "r", key: "applause_r" };
const HEED = { tex: "k", key: "applause_k" };
const BELL = { tex: "g", key: "applause_g" };
const ANGLE = { tex: String.raw`\theta`, key: "applause_theta" };

export const CHECKS = exhibitChecks(cases, {
  limit: {
    tex: String.raw`k_{\mathrm{c}} = \frac{2}{\pi\,g(0)}`,
    symbols: [LIMIT, { tex: "g(0)", key: "applause_g0" }],
  },
  paper: {
    tex: String.raw`k_{\mathrm{c}} = \sqrt{\frac{2}{\pi^3}}\;D`,
    symbols: [LIMIT, { tex: "D", key: "applause_D" }],
  },
  settled: {
    tex: String.raw`\begin{gathered}1 = k \int_{-\pi/2}^{\pi/2} \cos^2\theta \\ {} \cdot g(k r \sin\theta)\, d\theta\end{gathered}`,
    symbols: [HEED, ANGLE, BELL, ORDER],
  },
  near: {
    tex: String.raw`r \approx \sqrt{\frac{16}{\pi k_{\mathrm{c}}^3}}\,\sqrt{\frac{\mu}{-g''(0)}}`,
    symbols: [ORDER, LIMIT, { tex: String.raw`\mu`, key: "applause_mu" }, { tex: "g''(0)", key: "applause_g2" }],
  },
  crowd: {
    tex: String.raw`\bar{r} = \frac{1}{3} \sum_{i=1}^{3} r_i`,
    symbols: [
      { tex: String.raw`\bar{r}`, key: "applause_rbar" },
      { tex: "r_i", key: "applause_ri" },
      { tex: "i", key: "applause_i" },
    ],
  },
  quieter: {
    tex: String.raw`n = s\,f`,
    symbols: [
      { tex: "n", key: "applause_n" },
      { tex: "s", key: "applause_s" },
      { tex: "f", key: "applause_f" },
    ],
  },
});
