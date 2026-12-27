import { exhibitChecks } from "../check-types";
import cases from "./taxinumbers.json";

const GUESS = { tex: String.raw`\hat N`, key: "taxinumbers_guess" };
const TAXIS = { tex: "N", key: "taxinumbers_N" };
const LARGEST = { tex: "m", key: "taxinumbers_m" };
const SEEN = { tex: "k", key: "taxinumbers_k" };

export const CHECKS = exhibitChecks(cases, {
  four: {
    tex: String.raw`\hat N = m + \frac{m}{k} - 1`,
    symbols: [GUESS, LARGEST, SEEN],
  },
  column: {
    tex: String.raw`\hat N' = \frac{(m-1)(k+1)}{k}`,
    symbols: [{ tex: String.raw`\hat N'`, key: "taxinumbers_column" }, LARGEST, SEEN],
  },
  limit: {
    tex: String.raw`N_{\max} = \frac{m}{0.05^{1/k}}`,
    symbols: [{ tex: String.raw`N_{\max}`, key: "taxinumbers_limit" }, LARGEST, SEEN],
  },
  largest: {
    tex: String.raw`\mathrm{E}(m) = \frac{k\,(N+1)}{k+1}`,
    symbols: [{ tex: String.raw`\mathrm{E}(m)`, key: "taxinumbers_Em" }, SEEN, TAXIS],
  },
  spread: {
    tex: String.raw`\sigma = \sqrt{\frac{(N-k)(N+1)}{k\,(k+2)}}`,
    symbols: [{ tex: String.raw`\sigma`, key: "taxinumbers_sigma" }, TAXIS, SEEN],
  },
  thousand: {
    tex: String.raw`\mathrm{E}(\hat N) = N`,
    symbols: [{ tex: String.raw`\mathrm{E}(\hat N)`, key: "taxinumbers_Eguess" }, TAXIS],
  },
});
