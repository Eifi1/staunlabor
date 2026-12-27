import { exhibitChecks } from "../check-types";
import cases from "./staircaseswitch.json";

export const CHECKS = exhibitChecks(cases, {
  two: {
    tex: "H = 2^{n-1}",
    symbols: [
      { tex: "H", key: "staircaseswitch_H" },
      { tex: "n", key: "staircaseswitch_n" },
    ],
  },
  three: {
    tex: "H = 1 + 3",
    symbols: [{ tex: "H", key: "staircaseswitch_H" }],
  },
  parity: {
    tex: String.raw`\begin{aligned} L &= 1 \oplus s_1 \oplus s_2 \\ &\quad \oplus s_3 \oplus s_4 \oplus s_5 \end{aligned}`,
    symbols: [
      { tex: "L", key: "staircaseswitch_L" },
      { tex: String.raw`s_1, \ldots, s_5`, key: "staircaseswitch_s" },
      { tex: String.raw`\oplus`, key: "staircaseswitch_xor" },
    ],
  },
  any: {
    tex: String.raw`L' = L \oplus 1`,
    symbols: [
      { tex: "L", key: "staircaseswitch_L" },
      { tex: "L'", key: "staircaseswitch_after" },
      { tex: String.raw`\oplus`, key: "staircaseswitch_xor" },
    ],
  },
  contacts: {
    tex: "K = 4\\,(n - 1)",
    symbols: [
      { tex: "K", key: "staircaseswitch_K" },
      { tex: "n", key: "staircaseswitch_n" },
    ],
  },
  series: {
    tex: String.raw`w = \frac{1}{2^{n-1}}`,
    symbols: [
      { tex: "w", key: "staircaseswitch_w" },
      { tex: "n", key: "staircaseswitch_n" },
    ],
  },
});
