import { exhibitChecks } from "../check-types";
import cases from "./zeroknowledge.json";

const P = { tex: "p", key: "zeroknowledge_p" };
const M = { tex: "m", key: "zeroknowledge_m" };
const N = { tex: "n", key: "zeroknowledge_n" };

/** A cheat's chance to pass so many rounds. */
const passes = (borders: number, rounds: number) => ({
  tex: String.raw`\begin{gathered} p = \left(1 - \frac{1}{m}\right)^{n} \\ m = ${borders},\ n = ${rounds} \end{gathered}`,
  symbols: [P, M, N],
});

export const CHECKS = exhibitChecks(cases, {
  one: passes(20, 1),
  two: passes(30, 2),
  many: passes(10, 50),
  half: {
    tex: String.raw`p = \frac{1}{2^{n}}, \quad n = 20`,
    symbols: [P, N],
  },
  honest: {
    tex: String.raw`R = n = 400`,
    symbols: [{ tex: "R", key: "zeroknowledge_R" }, N],
  },
  enough: {
    tex: String.raw`\begin{gathered} N = \left\lceil \frac{\ln 100}{-\ln\left(1 - \frac{1}{m}\right)} \right\rceil \\ m = 20 \end{gathered}`,
    symbols: [{ tex: "N", key: "zeroknowledge_N" }, M],
  },
});
