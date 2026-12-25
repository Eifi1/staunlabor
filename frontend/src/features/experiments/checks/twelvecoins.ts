import { exhibitChecks } from "../check-types";
import cases from "./twelvecoins.json";

const W = { tex: "w", key: "twelvecoins_w" };
const C = { tex: "c", key: "twelvecoins_c" };
const N = { tex: "N", key: "twelvecoins_N" };

const enough = (coins: number) => ({
  tex: String.raw`w = \left\lceil \log_3 (2c + 3) \right\rceil, \quad c = ${coins}`,
  symbols: [W, C, { tex: String.raw`\lceil\ \rceil`, key: "twelvecoins_ceil" }],
});

export const CHECKS = exhibitChecks(cases, {
  twelve: enough(12),
  thirteen: enough(13),
  reference: {
    tex: String.raw`2c \le 3^w - 1, \quad c = 13`,
    symbols: [C, W],
  },
  eights: {
    tex: String.raw`N = \frac{2c}{3}, \quad c = 12`,
    symbols: [N, C],
  },
  half: {
    tex: String.raw`N = \frac{2c}{2}, \quad c = 12`,
    symbols: [N, C],
  },
  second: {
    tex: String.raw`\begin{aligned} H &= 2 \cdot \tfrac{3}{8} \log_2 \tfrac{8}{3} \\ &\quad + \tfrac{2}{8} \log_2 \tfrac{8}{2} \end{aligned}`,
    symbols: [{ tex: "H", key: "twelvecoins_H", unit: "bit" }],
  },
});
