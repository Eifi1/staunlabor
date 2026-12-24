import { exhibitChecks } from "../check-types";
import cases from "./bandit.json";

export const CHECKS = exhibitChecks(cases, {
  pick: {
    tex: String.raw`\begin{aligned} P_m &= \sum_{k=m}^{2m-1} \binom{2m-1}{k} \\ &\quad \cdot q^k\,(1-q)^{2m-1-k} \end{aligned}`,
    symbols: [
      { tex: "P_m", key: "bandit_Pm" },
      { tex: "m", key: "bandit_m" },
      { tex: "k", key: "bandit_k" },
      { tex: "q", key: "bandit_q" },
    ],
  },
  ends: {
    tex: String.raw`V = \frac{\Delta\,N}{2}`,
    symbols: [
      { tex: "V", key: "bandit_V" },
      { tex: String.raw`\Delta`, key: "bandit_gap" },
      { tex: "N", key: "bandit_N" },
    ],
  },
  best: {
    tex: String.raw`\begin{gathered} V(m) = \Delta\,m + \Delta\,(N - 2m)\,P_m \\ V(m) \to \min \end{gathered}`,
    symbols: [
      { tex: "V", key: "bandit_V" },
      { tex: String.raw`\Delta`, key: "bandit_gap" },
      { tex: "m", key: "bandit_m" },
      { tex: "N", key: "bandit_N" },
      { tex: "P_m", key: "bandit_Pm" },
    ],
  },
  bound: {
    tex: String.raw`V \le \frac{8 \ln n}{\Delta} + \Big(1 + \frac{\pi^2}{3}\Big)\Delta`,
    symbols: [
      { tex: "V", key: "bandit_V" },
      { tex: "n", key: "bandit_n" },
      { tex: String.raw`\Delta`, key: "bandit_gap" },
    ],
  },
  floor: {
    tex: String.raw`\begin{aligned} V &\gtrsim \frac{\Delta \ln n}{D} \\ D &= p_2 \ln\frac{p_2}{p_1} + (1 - p_2) \ln\frac{1 - p_2}{1 - p_1} \end{aligned}`,
    symbols: [
      { tex: "V", key: "bandit_V" },
      { tex: String.raw`\Delta`, key: "bandit_gap" },
      { tex: "n", key: "bandit_n" },
      { tex: "D", key: "bandit_D" },
      { tex: "p_1", key: "bandit_pbest" },
      { tex: "p_2", key: "bandit_pworse" },
    ],
  },
  explorer: {
    tex: String.raw`V \ge \frac{\varepsilon}{2}\,\Delta\,n`,
    symbols: [
      { tex: "V", key: "bandit_V" },
      { tex: String.raw`\varepsilon`, key: "bandit_eps" },
      { tex: String.raw`\Delta`, key: "bandit_gap" },
      { tex: "n", key: "bandit_n" },
    ],
  },
});
