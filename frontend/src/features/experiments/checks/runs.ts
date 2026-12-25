import { exhibitChecks } from "../check-types";
import cases from "./runs.json";

export const CHECKS = exhibitChecks(cases, {
  eight: {
    tex: String.raw`F'_9(4) = F_8(3) = \frac{A_8(3)}{2^8} = \frac{208}{256} = 0.8125, \qquad A_n(3) = A_{n-1}(3) + A_{n-2}(3) + A_{n-3}(3) + A_{n-4}(3)`,
    symbols: [
      { tex: "F'_n(x)", key: "runs_Fprime" },
      { tex: "F_n(x)", key: "runs_F" },
      { tex: "A_n(x)", key: "runs_A" },
    ],
  },
  no_six: {
    tex: String.raw`P(L_{100} \le 5) = F_{99}(4) = \frac{A_{99}(4)}{2^{99}} = 0.193179`,
    symbols: [
      { tex: "L_n", key: "runs_L" },
      { tex: "F_n(x)", key: "runs_F" },
      { tex: "A_n(x)", key: "runs_A" },
    ],
  },
  typical: {
    tex: String.raw`\mathrm{E}\,L_{200} = \mathrm{E}\,R_{199} + 1 \approx \log_2\frac{199}{2} + \frac{\gamma}{\ln 2} - \frac{1}{2} + 1 = 7.969`,
    symbols: [
      { tex: String.raw`\mathrm{E}\,L_n`, key: "runs_EL" },
      { tex: String.raw`\mathrm{E}\,R_n`, key: "runs_ER" },
      { tex: String.raw`\gamma`, key: "runs_gamma" },
    ],
  },
  schilling: {
    tex: String.raw`L(\#1) = 8, \qquad L(\#2) = 5`,
    symbols: [
      { tex: String.raw`L(\#1)`, key: "runs_L1" },
      { tex: String.raw`L(\#2)`, key: "runs_L2" },
    ],
  },
  person: {
    tex: String.raw`P(L_{100} \ge 6) = 1 - \sum_{r=1}^{5} \pi_{99}(r), \qquad \pi_{i+1}(1) = a \sum_{r} \pi_i(r), \quad \pi_{i+1}(r+1) = (1-a)\,\pi_i(r), \quad a = \tfrac{3}{5}`,
    symbols: [
      { tex: String.raw`\pi_i(r)`, key: "runs_pi" },
      { tex: "r", key: "runs_r" },
      { tex: "a", key: "runs_a" },
    ],
  },
  thousand: {
    tex: String.raw`\hat P = \frac{N_{\ge 6}}{1000} \approx 1 - \frac{A_{99}(4)}{2^{99}} = 0.80682`,
    symbols: [
      { tex: String.raw`\hat P`, key: "runs_Phat" },
      { tex: String.raw`N_{\ge 6}`, key: "runs_N6" },
    ],
  },
});
