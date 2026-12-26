import { exhibitChecks } from "../check-types";
import cases from "./wordvectors.json";

const ALIKE = { tex: "w", key: "wordvectors_w" };
const COSINE = {
  tex: String.raw`w = \frac{\vec u\cdot\vec z}{|\vec u|\,|\vec z|}`,
  symbols: [
    ALIKE,
    { tex: String.raw`\vec u`, key: "wordvectors_u" },
    { tex: String.raw`\vec z`, key: "wordvectors_z" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  royal: COSINE,
  nothing: COSINE,
  chess: COSINE,
  queen: COSINE,
  flip: {
    tex: String.raw`w = \frac{28}{\sqrt{(36+3n^2)\cdot 28}}`,
    symbols: [ALIKE, { tex: "n", key: "wordvectors_n" }],
  },
  sheet: {
    tex: String.raw`d = \sqrt{\textstyle\sum (a_i-b_i)^2}`,
    symbols: [
      { tex: "d", key: "wordvectors_d" },
      { tex: "a_i", key: "wordvectors_a" },
      { tex: "b_i", key: "wordvectors_b" },
    ],
  },
});
