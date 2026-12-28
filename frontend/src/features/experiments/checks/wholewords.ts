import { exhibitChecks } from "../check-types";
import cases from "./wholewords.json";

const C = { tex: String.raw`\bar C`, key: "wholewords_mean" };
const ONE = { tex: "C", key: "wholewords_C" };
const X = { tex: "x", key: "wholewords_x" };
const A = { tex: "a", key: "wholewords_a" };
const AN = { tex: "a_n", key: "wholewords_an" };
const N = { tex: "n", key: "wholewords_n" };

/** A letter that no word helps: every cycle adds 0.07 of what is missing to 1 and takes 0.07 of what is there. */
const series = (first: string) =>
  String.raw`\begin{gathered} ${first} a_{n+1} = 0.07 + 0.86\,a_n \\ a_n = 0.5\,(1 - 0.86^n) \\ n = 15 \end{gathered}`;

export const CHECKS = exhibitChecks(cases, {
  in_words: { tex: String.raw`\bar C = x, \quad x = 0.81`, symbols: [C, X] },
  by_itself: { tex: String.raw`\bar C = x, \quad x = 0.66`, symbols: [C, X] },
  near: { tex: String.raw`C = x, \quad x = 0.78`, symbols: [ONE, X] },
  settles: { tex: String.raw`a = x, \quad x = 0.8`, symbols: [A, X] },
  by_hand: { tex: series(String.raw`a_0 = 0 \\`), symbols: [AN, N] },
  no_way_back: {
    tex: series(String.raw`\rho = 0, \quad a_0 = 0 \\`),
    symbols: [{ tex: String.raw`\rho`, key: "wholewords_rho" }, AN, N],
  },
});
