import { exhibitChecks } from "../check-types";
import cases from "./forgetting.json";

const SAVED = [
  { tex: "Q", key: "forgetting_Q" },
  { tex: "t", key: "forgetting_t", unit: "min" },
];
const RATE = { tex: "R", key: "forgetting_R" };
const FRESH = { tex: "A", key: "forgetting_A" };
const GAP = { tex: "g", key: "forgetting_g", unit: "d" };
const DELAY = { tex: "T", key: "forgetting_T", unit: "d" };

export const CHECKS = exhibitChecks(cases, {
  hour: {
    tex: String.raw`\begin{gathered} Q = \frac{1.84}{(\log_{10} t)^{1.25} + 1.84} \\ t = 64\ \text{min} \end{gathered}`,
    symbols: SAVED,
  },
  month: {
    tex: String.raw`\begin{gathered} Q = \frac{1.84}{(\log_{10} t)^{1.25} + 1.84} \\ t = 31 \cdot 1440\ \text{min} \end{gathered}`,
    symbols: SAVED,
  },
  ridge: {
    tex: String.raw`P(g^*, T) \ge P(g, T)`,
    symbols: [{ tex: "g^*", key: "forgetting_gbest", unit: "d" }, { tex: "P", key: "forgetting_P" }, GAP, DELAY],
  },
  by_hand: {
    tex: String.raw`\begin{gathered} P = A\,(0.011\,T + 1)^{-R} \\ A = 0.76 + 0.24\,e^{-0.017\,g} \\ \begin{aligned} R &= 1 + 0.092 \\ &\quad \cdot [\ln(g + 1) - 3.453]^2 \end{aligned} \end{gathered}`,
    symbols: [{ tex: "P", key: "forgetting_P" }, FRESH, RATE, GAP, DELAY],
  },
  crossing: {
    tex: String.raw`\begin{aligned} &A\,(0.011\,T + 1)^{-R} \\ &\quad = (0.011\,T + 1)^{-R_0} \end{aligned}`,
    symbols: [DELAY, FRESH, RATE, { tex: "R_0", key: "forgetting_R0" }],
  },
  half_gone: {
    tex: String.raw`(0.011\,T + 1)^{-R_0} = \tfrac12`,
    symbols: [DELAY, { tex: "R_0", key: "forgetting_R0" }],
  },
});
