import { exhibitChecks } from "../check-types";
import cases from "./twentytests.json";

const P = { tex: "P", key: "twentytests_P" };
const ALPHA = { tex: String.raw`\alpha`, key: "twentytests_alpha" };
const M = { tex: "m", key: "twentytests_m" };
const LINE = { tex: "L", key: "twentytests_L" };
const ERROR = { tex: "s", key: "twentytests_s" };
const ANY = { tex: String.raw`P = 1 - (1 - \alpha)^m`, symbols: [P, ALPHA, M] };

export const CHECKS = exhibitChecks(cases, {
  hundred: ANY,
  strict: {
    tex: String.raw`\alpha' = \frac{\alpha}{m} = \frac{5\,\%}{20}`,
    symbols: [{ tex: String.raw`\alpha'`, key: "twentytests_strict" }, ALPHA, M],
  },
  twenty: ANY,
  line: {
    tex: String.raw`\begin{gathered} L = 1.96\,s \\ s = \sigma\,\sqrt{\frac{2}{n}} \end{gathered}`,
    symbols: [LINE, ERROR, { tex: String.raw`\sigma`, key: "twentytests_sigma" }, { tex: "n", key: "twentytests_n" }],
  },
  found: {
    tex: String.raw`Q = 1 - \Phi\!\left(\frac{L - d}{s}\right)`,
    symbols: [
      { tex: "Q", key: "twentytests_Q" },
      { tex: String.raw`\Phi`, key: "twentytests_Phi" },
      LINE,
      { tex: "d", key: "twentytests_d" },
      ERROR,
    ],
  },
  lot: {
    tex: String.raw`\begin{gathered} N = 100\,P \\ P = 1 - (1 - \alpha)^m \end{gathered}`,
    symbols: [{ tex: "N", key: "twentytests_N" }, P, ALPHA, M],
  },
});
