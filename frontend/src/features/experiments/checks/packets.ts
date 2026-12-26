import { exhibitChecks } from "../check-types";
import cases from "./packets.json";

const PIECES = { tex: "N", key: "packets_N" };
const LOSS = { tex: "p", key: "packets_p" };
const WINDOW = { tex: "W", key: "packets_W" };

export const CHECKS = exhibitChecks(cases, {
  one_by_one: {
    tex: String.raw`t = (N - 1)\,T + h`,
    symbols: [
      { tex: "t", key: "packets_t", unit: "ms" },
      PIECES,
      { tex: "T", key: "packets_T", unit: "ms" },
      { tex: "h", key: "packets_h", unit: "ms" },
    ],
  },
  doubling: {
    tex: String.raw`W = 1 + 1 + 2 + 4 + 8 = 2^4`,
    symbols: [WINDOW],
  },
  halving: {
    tex: String.raw`W = \max\left(\frac{F}{2},\, 2\right)`,
    symbols: [WINDOW, { tex: "F", key: "packets_F" }],
  },
  backoff: {
    tex: String.raw`t = (1 + 2 + 4)\,T_0`,
    symbols: [
      { tex: "t", key: "packets_t", unit: "ms" },
      { tex: "T_0", key: "packets_T0", unit: "ms" },
    ],
  },
  in_pieces: {
    tex: String.raw`A = N \sum_{k=1}^{\infty} k\,p^{k-1}(1 - p)`,
    symbols: [{ tex: "A", key: "packets_A" }, PIECES, LOSS, { tex: "k", key: "packets_k" }],
  },
  whole: {
    tex: String.raw`\begin{gathered} q = (1 - p)^N \\ B = N \sum_{k=1}^{\infty} k\,(1 - q)^{k-1} q \end{gathered}`,
    symbols: [
      { tex: "q", key: "packets_q" },
      LOSS,
      PIECES,
      { tex: "B", key: "packets_B" },
      { tex: "k", key: "packets_k" },
    ],
  },
});
