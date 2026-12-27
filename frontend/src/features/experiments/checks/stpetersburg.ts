import { exhibitChecks } from "../check-types";
import cases from "./stpetersburg.json";

const WEALTH = { tex: "w", key: "stpetersburg_w" };
const PRICE = { tex: "c", key: "stpetersburg_c" };
const TOSSES = { tex: "n", key: "stpetersburg_n" };
const LOGARITHM = {
  tex: String.raw`\sum_{n=1}^{\infty} \frac{1}{2^n} \ln\frac{w + 2^n - c}{w} = 0`,
  symbols: [WEALTH, PRICE, TOSSES],
};

export const CHECKS = exhibitChecks(cases, {
  thousand: LOGARITHM,
  million: LOGARITHM,
  bank: {
    tex: String.raw`E = L + \frac{W}{2^L}`,
    symbols: [
      { tex: "E", key: "stpetersburg_E" },
      { tex: "L", key: "stpetersburg_L" },
      { tex: "W", key: "stpetersburg_W" },
    ],
  },
  covered: {
    tex: String.raw`P = 1 - \tfrac{1}{2} - \tfrac{1}{4}`,
    symbols: [{ tex: "P", key: "stpetersburg_P" }],
  },
  first: {
    tex: String.raw`e_1 = \tfrac{1}{2} \cdot 2`,
    symbols: [{ tex: "e_1", key: "stpetersburg_e1" }],
  },
  buffon: {
    tex: String.raw`\bar x = \frac{1}{2048} \sum_{n=1}^{9} a_n\, 2^{n-1}`,
    symbols: [{ tex: String.raw`\bar x`, key: "stpetersburg_mean" }, { tex: "a_n", key: "stpetersburg_a" }, TOSSES],
  },
});
