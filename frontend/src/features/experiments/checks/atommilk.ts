import { exhibitChecks } from "../check-types";
import cases from "./atommilk.json";

const T1 = { tex: "T_1", key: "atommilk_T1", unit: "h" };
const T2 = { tex: "T_2", key: "atommilk_T2", unit: "h" };
const A2 = { tex: "A_2(w)", key: "atommilk_A2", unit: "GBq" };
const W = { tex: "w", key: "atommilk_w", unit: "h" };

export const CHECKS = exhibitChecks(cases, {
  fullest: {
    tex: String.raw`w^{*} = \frac{T_1 T_2}{T_1 - T_2}\cdot\frac{\ln(T_1/T_2)}{\ln 2}`,
    symbols: [{ tex: "w^{*}", key: "atommilk_best", unit: "h" }, T1, T2],
  },
  balance: {
    tex: String.raw`\frac{A_2}{A_1} = p\,\frac{T_1}{T_1 - T_2}`,
    symbols: [
      { tex: String.raw`A_1,\ A_2`, key: "atommilk_pair", unit: "GBq" },
      { tex: "p", key: "atommilk_p" },
      T1,
      T2,
    ],
  },
  half_full: {
    tex: String.raw`\frac{A_2(4.5\,\mathrm{h})}{A_2(w^{*})}`,
    symbols: [A2, { tex: "w^{*}", key: "atommilk_best", unit: "h" }],
  },
  three_more: {
    tex: String.raw`\frac{A_2(13\,\mathrm{h})}{A_2(10\,\mathrm{h})} - 1`,
    symbols: [A2],
  },
  a_day: {
    tex: String.raw`1 - 2^{-24\,\mathrm{h}/T_2}`,
    symbols: [T2],
  },
  twice: {
    tex: String.raw`\begin{gathered} \frac{g(12)\,\bigl(1 + 2^{-12/T_1}\bigr)}{g(24)} \\[4pt] g(w) = 2^{-w/T_1} - 2^{-w/T_2} \end{gathered}`,
    symbols: [{ tex: "g(w)", key: "atommilk_g" }, W, T1, T2],
  },
});
