import { exhibitChecks } from "../check-types";
import cases from "./blinkers.json";

const A = { tex: "a", key: "blinkers_a", unit: "s" };
const B = { tex: "b", key: "blinkers_b", unit: "s" };
const T = { tex: "T", key: "blinkers_T", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  beat: {
    tex: String.raw`\frac{1}{T} = \frac{1}{a} - \frac{1}{b}`,
    symbols: [T, A, B],
  },
  ten: {
    tex: String.raw`\begin{aligned} a &= \tfrac{9}{10}\,b \\ 10\,a &= 9\,b \end{aligned}`,
    symbols: [A, B],
  },
  half: {
    tex: String.raw`d\!\left(\tfrac{1}{2}\,T\right) = \tfrac{1}{2}`,
    symbols: [{ tex: "d", key: "blinkers_d" }, T],
  },
  ends: {
    tex: String.raw`T = \frac{60\ \text{s}}{f_a - f_b}`,
    symbols: [T, { tex: "f_a", key: "blinkers_fa", unit: "1/min" }, { tex: "f_b", key: "blinkers_fb", unit: "1/min" }],
  },
  late: {
    tex: String.raw`\begin{aligned} n &= 10 - \frac{s}{b - a} \\ t &= n\,a \end{aligned}`,
    symbols: [
      { tex: "t", key: "blinkers_t", unit: "s" },
      { tex: "n", key: "blinkers_n" },
      { tex: "s", key: "blinkers_s", unit: "s" },
      A,
      B,
    ],
  },
});
