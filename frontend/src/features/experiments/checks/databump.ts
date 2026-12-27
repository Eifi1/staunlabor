import { exhibitChecks } from "../check-types";
import cases from "./databump.json";

const TAIL = [
  { tex: "p", key: "databump_p" },
  { tex: "x", key: "databump_x", unit: "σ" },
];

export const CHECKS = exhibitChecks(cases, {
  five: {
    tex: String.raw`p = \frac{1}{\sqrt{2\pi}} \int_5^\infty e^{-x^2/2}\,\mathrm{d}x`,
    symbols: TAIL,
  },
  higgs: {
    tex: String.raw`p = \frac{1}{\sqrt{2\pi}} \int_{5.1}^\infty e^{-x^2/2}\,\mathrm{d}x`,
    symbols: TAIL,
  },
  strongest: {
    tex: String.raw`\begin{gathered} Z = \sqrt{2\,\Big(n\,\ln\frac{n}{b} + b - n\Big)} \\ n = 2687, \quad b = 2556.4 \end{gathered}`,
    symbols: [
      { tex: "Z", key: "databump_Z", unit: "σ" },
      { tex: "n", key: "databump_n" },
      { tex: "b", key: "databump_b" },
    ],
  },
  expected: {
    tex: String.raw`\begin{gathered} Z^2 = 2\,(s + b)\,\ln\Big(1 + \frac{s}{b}\Big) \\ {} - 2s \\ s = 149.9, \quad b = 3930.8 \end{gathered}`,
    symbols: [
      { tex: "Z", key: "databump_Z", unit: "σ" },
      { tex: "s", key: "databump_s" },
      { tex: "b", key: "databump_b" },
    ],
  },
  needed: {
    tex: String.raw`\begin{gathered} D = \frac{5^2}{Z_1^2} \\ Z_1^2 = 2\,(s + b)\,\ln\Big(1 + \frac{s}{b}\Big) \\ {} - 2s \end{gathered}`,
    symbols: [
      { tex: "D", key: "databump_D" },
      { tex: "Z_1", key: "databump_Z1", unit: "σ" },
      { tex: "s", key: "databump_s" },
      { tex: "b", key: "databump_b" },
    ],
  },
  anywhere: {
    tex: String.raw`\begin{gathered} k = \frac{p(2.1)}{p(3.9)} \\ p(Z) = \frac{1}{\sqrt{2\pi}} \int_Z^\infty e^{-x^2/2}\,\mathrm{d}x \end{gathered}`,
    symbols: [
      { tex: "k", key: "databump_k" },
      { tex: "p", key: "databump_p" },
      { tex: "Z", key: "databump_Z", unit: "σ" },
      { tex: "x", key: "databump_x", unit: "σ" },
    ],
  },
});
