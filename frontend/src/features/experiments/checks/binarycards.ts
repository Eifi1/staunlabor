import { exhibitChecks } from "../check-types";
import cases from "./binarycards.json";

const NUMBER = { tex: "n", key: "binarycards_n" };
const FOUND = { tex: "n'", key: "binarycards_found" };

export const CHECKS = exhibitChecks(cases, {
  places: {
    tex: String.raw`\begin{aligned} n &= 1 \cdot 32 + 0 \cdot 16 + 0 \cdot 8 \\ &\quad + 1 \cdot 4 + 0 \cdot 2 + 1 \cdot 1 \end{aligned}`,
    symbols: [NUMBER],
  },
  leibniz: { tex: "n = 8 + 4 + 1", symbols: [NUMBER] },
  largest: {
    tex: String.raw`\begin{aligned} N &= 1 + 2 + 4 + 8 + 16 \\ &= 2 \cdot 16 - 1 \end{aligned}`,
    symbols: [{ tex: "N", key: "binarycards_N" }],
  },
  half: { tex: String.raw`E = \frac{64}{2}`, symbols: [{ tex: "E", key: "binarycards_E" }] },
  slip: { tex: "n' = n - 4", symbols: [FOUND, NUMBER] },
  alike: {
    tex: String.raw`A = \frac{6 \cdot 5 \cdot 4}{3 \cdot 2 \cdot 1}`,
    symbols: [{ tex: "A", key: "binarycards_A" }],
  },
});
