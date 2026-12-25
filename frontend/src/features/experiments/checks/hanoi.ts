import { exhibitChecks } from "../check-types";
import cases from "./hanoi.json";

export const CHECKS = exhibitChecks(cases, {
  five: {
    tex: String.raw`T(n) = 2\,T(n-1) + 1, \quad T(1) = 1 \ \Rightarrow\ T(5) = 2^5 - 1 = 31`,
    symbols: [
      { tex: "T(n)", key: "hanoi_T" },
      { tex: "n", key: "hanoi_n" },
    ],
  },
  four_discs: {
    tex: String.raw`k(m) = 1 + \nu_2(m), \qquad m = 1, 2, \dots, 2^4 - 1 = 15`,
    symbols: [
      { tex: "k(m)", key: "hanoi_k" },
      { tex: "m", key: "hanoi_m" },
      { tex: String.raw`\nu_2(m)`, key: "hanoi_nu" },
    ],
  },
  move_216: {
    tex: String.raw`m = 216 = 11011000_2, \qquad k(216) = 1 + \nu_2(216) = 4`,
    symbols: [
      { tex: "m", key: "hanoi_m" },
      { tex: "k(m)", key: "hanoi_k" },
      { tex: String.raw`\nu_2(m)`, key: "hanoi_nu" },
    ],
  },
  lucas_eight: {
    tex: String.raw`t = (2^n - 1)\cdot 1\ \text{s}, \quad n = 8: \quad t = 255\ \text{s} = 4.25\ \text{min}`,
    symbols: [
      { tex: "t", key: "hanoi_t", unit: "s" },
      { tex: "n", key: "hanoi_n" },
    ],
  },
  brahma: {
    tex: String.raw`t = \frac{(2^{64} - 1)\ \text{s}}{365.25 \cdot 86\,400\ \text{s/a}} = 584.5 \cdot 10^9\ \text{a}`,
    symbols: [
      { tex: "t", key: "hanoi_t", unit: "a" },
      { tex: "a", key: "hanoi_a", unit: "s" },
    ],
  },
  anywhere: {
    tex: String.raw`L_k(z) = \begin{cases} L_{k-1}(z) & p_k = z \\ L_{k-1}(3 - p_k - z) + 2^{k-1} & p_k \ne z \end{cases}, \qquad L_0 = 0`,
    symbols: [
      { tex: "L_k(z)", key: "hanoi_L" },
      { tex: "p_k", key: "hanoi_pk" },
      { tex: "z", key: "hanoi_z" },
    ],
  },
});
