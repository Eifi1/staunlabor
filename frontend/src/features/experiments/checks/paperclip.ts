import { exhibitChecks } from "../check-types";
import cases from "./paperclip.json";

const eps = { tex: String.raw`\varepsilon`, key: "paperclip_eps" };
const n = { tex: "n", key: "paperclip_n" };
const d = { tex: "d", key: "paperclip_d", unit: "mm" };
const L = { tex: "L", key: "paperclip_L", unit: "mm" };
const life = {
  tex: String.raw`\begin{gathered} \varepsilon = 0.00428\,n^{-0.1235} \\ {}+ 0.729\,n^{-0.5814} \end{gathered}`,
  symbols: [eps, n],
};

export const CHECKS = exhibitChecks(cases, {
  twenty: life,
  long: life,
  scatter: {
    tex: String.raw`\frac{1}{2} \le \frac{n}{n_\mathrm{bar}} \le 2`,
    symbols: [n, { tex: String.raw`n_\mathrm{bar}`, key: "paperclip_nbar" }],
  },
  strain: {
    tex: String.raw`\varepsilon = \frac{d}{2\,R}, \qquad R = \frac{L}{\pi/2}`,
    symbols: [eps, d, { tex: "R", key: "paperclip_R", unit: "mm" }, L],
  },
  sum: {
    tex: String.raw`D = \frac{1}{n_1} + \frac{9}{n_2}`,
    symbols: [
      { tex: "D", key: "paperclip_D" },
      { tex: "n_1", key: "paperclip_n1" },
      { tex: "n_2", key: "paperclip_n2" },
    ],
  },
  one_side: {
    tex: String.raw`\begin{gathered} \varepsilon = \frac{d}{4\,L}\cdot\frac{\pi}{2} \\ \varepsilon = 0.00428\,n^{-0.1235} \\ {}+ 0.729\,n^{-0.5814} \end{gathered}`,
    symbols: [eps, d, L, n],
  },
});
