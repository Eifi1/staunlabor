import { exhibitChecks } from "../check-types";
import cases from "./attentionblink.json";

const P = { tex: "P", key: "attentionblink_P" };
const P0 = { tex: "P_0", key: "attentionblink_P0" };
const S = { tex: "S", key: "attentionblink_S" };
const R = { tex: "R", key: "attentionblink_R" };
const T = { tex: "t", key: "attentionblink_t", unit: "ms" };
const X = { tex: "x", key: "attentionblink_x" };
const N = { tex: "n", key: "attentionblink_n" };
const PN = { tex: "P_n", key: "attentionblink_Pn" };

/** The measured share `x` people found `n` signs after the first target. */
const measured = (n: number, x: string) => String.raw`P_n = x, \quad n = ${n}, \quad x = ${x}`;

export const CHECKS = exhibitChecks(cases, {
  direct: { tex: measured(1, "0.51"), symbols: [PN, N, X] },
  deep: { tex: measured(3, "0.33"), symbols: [PN, N, X] },
  back: { tex: measured(6, "0.66"), symbols: [PN, N, X] },
  second_lab: { tex: measured(3, "0.30"), symbols: [PN, N, X] },
  control: {
    tex: String.raw`P_0 = x, \quad n = 5, \quad x = 0.75`,
    symbols: [P0, N, X],
  },
  by_hand: {
    tex: String.raw`\begin{gathered} P = P_0\,\bigl(S + (1 - S)\,R\bigr) \\ P_0 = 0.745, \quad t = 300\ \text{ms} \\ S = e^{-(300/120)^2} \\ R = e^{-(600 - 300)/420} \end{gathered}`,
    symbols: [P, P0, S, R, T],
  },
});
