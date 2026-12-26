import { exhibitChecks } from "../check-types";
import cases from "./fingerprint.json";

const EQUATION_19 = String.raw`\begin{gathered} P(q) = \sum_{\rho \ge q} \frac{\binom{m}{\rho}\binom{M-m}{n-\rho}}{\binom{M}{n}} \\ \times \binom{\rho}{q}\,l^{\,q}\,(1-l)^{\rho-q} \\`;

const CHANCE = [
  { tex: "P(q)", key: "fingerprint_P" },
  { tex: "q", key: "fingerprint_q" },
  { tex: String.raw`\rho`, key: "fingerprint_rho" },
  { tex: "M", key: "fingerprint_M" },
  { tex: "m, n", key: "fingerprint_mn" },
  { tex: "l", key: "fingerprint_l" },
];

export const CHECKS = exhibitChecks(cases, {
  shared: {
    tex: `${EQUATION_19} ${String.raw`M = 176,\ q = 12 \\ m = n = 36 \end{gathered}`}`,
    symbols: CHANCE,
  },
  guideline: {
    tex: `${EQUATION_19} ${String.raw`M = 70,\ m = n = q = 12 \end{gathered}`}`,
    symbols: CHANCE,
  },
  cells: {
    tex: String.raw`M = \frac{A}{w \cdot 2 r_0}`,
    symbols: [
      { tex: "M", key: "fingerprint_M" },
      { tex: "A", key: "fingerprint_area", unit: "mm²" },
      { tex: "w", key: "fingerprint_w", unit: "mm" },
      { tex: "r_0", key: "fingerprint_r0", unit: "mm" },
    ],
  },
  density: {
    tex: String.raw`\begin{gathered} D = \frac{36}{\pi\,a\,b} \\ a = 6.1, \quad b = 7.65 \end{gathered}`,
    symbols: [
      { tex: "D", key: "fingerprint_D", unit: "1/mm²" },
      { tex: "a, b", key: "fingerprint_ab", unit: "mm" },
    ],
  },
  by_chance: {
    tex: String.raw`\begin{gathered} \bar q = \frac{m\,n\,l}{M} \\ m = 36,\ n = 29,\ M = 208 \end{gathered}`,
    symbols: [
      { tex: String.raw`\bar q`, key: "fingerprint_mean" },
      { tex: "m, n", key: "fingerprint_mn" },
      { tex: "l", key: "fingerprint_l" },
      { tex: "M", key: "fingerprint_M" },
    ],
  },
  one_line: {
    tex: String.raw`\frac{1}{2\pi}\oint \mathrm{d}\psi = p_n`,
    symbols: [
      { tex: String.raw`\psi`, key: "fingerprint_psi", unit: "rad" },
      { tex: "p_n", key: "fingerprint_pn" },
    ],
  },
});
