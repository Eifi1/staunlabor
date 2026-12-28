import { exhibitChecks } from "../check-types";
import cases from "./adder.json";

export const CHECKS = exhibitChecks(cases, {
  leibniz: {
    tex: String.raw`101_2 + 1011_2 = 10000_2 = 2^4`,
    symbols: [{ tex: String.raw`\ldots_2`, key: "adder_two" }],
  },
  shannon: {
    tex: String.raw`s = a \oplus b \oplus c, \qquad c' = \begin{cases} 1 & a + b + c \ge 2 \\ 0 & a + b + c \le 1 \end{cases}`,
    symbols: [
      { tex: "a, b, c", key: "adder_abc" },
      { tex: "s", key: "adder_s" },
      { tex: "c'", key: "adder_c1" },
    ],
  },
  nine_nand: {
    tex: String.raw`a \mathbin{\overline{\wedge}} b = 1 - a\,b, \qquad 4 + 4 + 1 = 9`,
    symbols: [
      { tex: "a, b", key: "adder_wires" },
      { tex: String.raw`\overline{\wedge}`, key: "adder_nand" },
    ],
  },
  sixty_five: {
    tex: String.raw`T_n = 3 + 2\,(n - 1), \qquad T_{32} = 3 + 31 \cdot 2 = 65`,
    symbols: [
      { tex: "T_n", key: "adder_T" },
      { tex: "n", key: "adder_n" },
    ],
  },
  minus_one: {
    tex: String.raw`1111_2 = -2^3 + 2^2 + 2^1 + 2^0 = -1, \qquad -1 + 3 = 2`,
    symbols: [{ tex: String.raw`\ldots_2`, key: "adder_two" }],
  },
  average: {
    tex: String.raw`a_n = \sum_{v=1}^{n} p_n(v), \qquad p_n(v) = p_{n-1}(v) + \frac{1 - p_{n-v}(v)}{2^{v+1}}, \qquad a_{40} = 4.62`,
    symbols: [
      { tex: "a_n", key: "adder_an" },
      { tex: "p_n(v)", key: "adder_pn" },
      { tex: "n", key: "adder_n" },
    ],
  },
});
