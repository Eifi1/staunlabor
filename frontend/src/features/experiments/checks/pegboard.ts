import { exhibitChecks } from "../check-types";
import cases from "./pegboard.json";

const symbol = (tex: string, key: string) => ({ tex, key: `pegboard_${key}` });
const A = symbol("A", "A");
const i = symbol("i", "i");
const b = symbol("b", "b");

export const CHECKS = exhibitChecks(cases, {
  fish: { tex: String.raw`A = i + \frac{b}{2} - 1`, symbols: [A, i, b] },
  splinter: { tex: String.raw`A = \frac{1}{2}`, symbols: [A] },
  star: { tex: String.raw`T = 2\,A`, symbols: [symbol("T", "T"), A] },
  frame: { tex: String.raw`A = i + \frac{b}{2} - 1 + h`, symbols: [A, i, b, symbol("h", "h")] },
  round: { tex: String.raw`A = i + \frac{n - 2}{2}`, symbols: [A, i, symbol("n", "n")] },
  hole: {
    tex: String.raw`\begin{aligned} A = i &+ \Bigl(\frac{b_1}{2} - 1\Bigr) \\ &+ \Bigl(\frac{b_2}{2} + 1\Bigr) \end{aligned}`,
    symbols: [A, i, symbol("b_1", "b1"), symbol("b_2", "b2")],
  },
});
