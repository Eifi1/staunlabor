import { exhibitChecks } from "../check-types";
import cases from "./doors.json";

export const CHECKS = exhibitChecks(cases, {
  three_doors: {
    tex: String.raw`P_\text{stay} = \tfrac{1}{3}, \quad P_\text{switch} = 1 - P_\text{stay} = \tfrac{2}{3}`,
    symbols: [
      { tex: String.raw`P_\text{stay}`, key: "doors_stay" },
      { tex: String.raw`P_\text{switch}`, key: "doors_switch" },
    ],
  },
  ten_one: {
    tex: String.raw`P_\text{switch} = \frac{1}{N} \cdot \frac{N-1}{N-p-1} = \frac{1}{10} \cdot \frac{9}{8} = \frac{9}{80}`,
    symbols: [
      { tex: String.raw`P_\text{switch}`, key: "doors_switch" },
      { tex: "N", key: "doors_N" },
      { tex: "p", key: "doors_p" },
    ],
  },
  ten_all_but_one: {
    tex: String.raw`p = N - 2: \quad P_\text{switch} = \frac{N-1}{N} = \frac{9}{10}`,
    symbols: [
      { tex: String.raw`P_\text{switch}`, key: "doors_switch" },
      { tex: "N", key: "doors_N" },
      { tex: "p", key: "doors_p" },
    ],
  },
  monty_fall: {
    tex: String.raw`P(A_d \mid B) \propto P(B \mid A_d) = 1 : 1 : 0 \;\Rightarrow\; P_\text{switch} = \tfrac{1}{2}`,
    symbols: [
      { tex: "A_d", key: "doors_a_d" },
      { tex: "B", key: "doors_b" },
      { tex: String.raw`P_\text{switch}`, key: "doors_switch" },
    ],
  },
  seeded_run: {
    tex: String.raw`\hat p = \frac{w}{N}, \quad \sigma_{\hat p} = \sqrt{\frac{p\,(1-p)}{N}}, \quad \lvert \hat p - p \rvert \le 3\,\sigma_{\hat p}`,
    symbols: [
      { tex: String.raw`\hat p`, key: "doors_share" },
      { tex: "w", key: "doors_wins" },
      { tex: "N", key: "doors_games" },
      { tex: "p", key: "doors_chance" },
      { tex: String.raw`\sigma_{\hat p}`, key: "doors_error" },
    ],
  },
});
