import { exhibitChecks } from "../check-types";
import cases from "./howmuchbet.json";

const SHARE = { tex: "f", key: "howmuchbet_f" };
const WIN = { tex: "p", key: "howmuchbet_p" };
const LOSS = { tex: "q", key: "howmuchbet_q" };

export const CHECKS = exhibitChecks(cases, {
  best: { tex: "f^* = p - q", symbols: [{ tex: "f^*", key: "howmuchbet_best" }, WIN, LOSS] },
  rate: {
    tex: String.raw`w = (1 + f)^p\, (1 - f)^q - 1`,
    symbols: [{ tex: "w", key: "howmuchbet_w" }, SHARE, WIN, LOSS],
  },
  even: {
    tex: String.raw`\begin{aligned} 0 = {}& p \ln(1 + f_0) \\ & {} + q \ln(1 - f_0) \end{aligned}`,
    symbols: [{ tex: "f_0", key: "howmuchbet_even" }, WIN, LOSS],
  },
  allin: {
    tex: "P = 1 - p^n",
    symbols: [{ tex: "P", key: "howmuchbet_P" }, WIN, { tex: "n", key: "howmuchbet_n" }],
  },
  middle: {
    tex: String.raw`M = M_0\, (1 + f)^{180}\, (1 - f)^{120}`,
    symbols: [{ tex: "M", key: "howmuchbet_M" }, { tex: "M_0", key: "howmuchbet_M0" }, SHARE],
  },
  average: {
    tex: String.raw`E = M_0\, (1 + (p - q) f)^n`,
    symbols: [
      { tex: "E", key: "howmuchbet_E" },
      { tex: "M_0", key: "howmuchbet_M0" },
      WIN,
      LOSS,
      SHARE,
      { tex: "n", key: "howmuchbet_n" },
    ],
  },
});
