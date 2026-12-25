import { exhibitChecks } from "../check-types";
import cases from "./ruin.json";

const WIN = { tex: "p", key: "ruin_p" };
const LOSE = { tex: "q", key: "ruin_q" };
const PENNIES = { tex: "n_1, n_2", key: "ruin_n12" };

export const CHECKS = exhibitChecks(cases, {
  pennies: {
    tex: String.raw`\begin{gathered} P_1 = \frac{n_2}{n_1 + n_2} \\ {} = \frac{5}{8 + 5} = 0.3846 \end{gathered}`,
    symbols: [{ tex: "P_1", key: "ruin_P1" }, PENNIES],
  },
  long: {
    tex: String.raw`\begin{gathered} g(x) = x\,(a - x), \quad p = \tfrac{1}{2} \\ g(50) = 2500 \end{gathered}`,
    symbols: [{ tex: "g(x)", key: "ruin_g" }, { tex: "x", key: "ruin_x" }, { tex: "a", key: "ruin_a" }, WIN],
  },
  zero: {
    tex: String.raw`\begin{aligned} 1 - q_z &= \frac{(q/p)^z - 1}{(q/p)^M - 1} \\ \frac{q}{p} &= \frac{19}{18} \\ z &= 10, \quad M = 40 \end{aligned}`,
    symbols: [{ tex: "q_z", key: "ruin_qz" }, { tex: "z", key: "ruin_x" }, { tex: "M", key: "ruin_a" }, WIN, LOSE],
  },
  finer: {
    tex: String.raw`f(2x, 2a) = f(x, a)\,\frac{(q/p)^x + 1}{(q/p)^a + 1}`,
    symbols: [{ tex: "f(x, a)", key: "ruin_f" }, { tex: "x", key: "ruin_x" }, { tex: "a", key: "ruin_a" }, WIN, LOSE],
  },
  bold: {
    tex: String.raw`F_p\left(\tfrac{1}{8}\right) = p^3 = \left(\tfrac{18}{37}\right)^3 = 0.1151`,
    symbols: [{ tex: "F_p", key: "ruin_F" }, WIN],
  },
  drawn: {
    tex: String.raw`\begin{gathered} P_2 = \frac{n_1}{n_1 + n_2} \\ {} = \frac{5}{5 + 15} = 0.25 \end{gathered}`,
    symbols: [{ tex: "P_2", key: "ruin_P2" }, PENNIES],
  },
});
