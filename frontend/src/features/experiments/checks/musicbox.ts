import { exhibitChecks } from "../check-types";
import cases from "./musicbox.json";

const TURN = { tex: "T", key: "musicbox_T", unit: "s" };
const REST = { tex: "r", key: "musicbox_r", unit: "s" };
const STEP = { tex: "s", key: "musicbox_s", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  fly: {
    tex: String.raw`\begin{gathered} n = \frac{60}{T}\cdot 5.75\cdot 6.3\cdot 24, \\[0.4em] T = \frac{60}{1.5\cdot 2.75} \end{gathered}`,
    symbols: [{ tex: "n", key: "musicbox_n", unit: "1/min" }, TURN],
  },
  high_c: {
    tex: String.raw`f = 440\cdot 2^{(k - 49)/12}`,
    symbols: [
      { tex: "f", key: "musicbox_f", unit: "Hz" },
      { tex: "k", key: "musicbox_k" },
    ],
  },
  octave: {
    tex: String.raw`\frac{L(2f)}{L(f)} = \frac{1}{\sqrt{2}}`,
    symbols: [
      { tex: "L", key: "musicbox_L", unit: "mm" },
      { tex: "f", key: "musicbox_f", unit: "Hz" },
    ],
  },
  slow: {
    tex: String.raw`s = \frac{T}{16} > r`,
    symbols: [STEP, TURN, REST],
  },
  spare: {
    tex: String.raw`s = \frac{T}{16} < r \le 2s`,
    symbols: [STEP, TURN, REST],
  },
  four: {
    tex: String.raw`\begin{gathered} 2s < r \le 3s, \\[0.4em] \left\lfloor \tfrac{16}{3} \right\rfloor = 5, \\[0.4em] \left\lceil \tfrac{16}{5} \right\rceil = 4 \end{gathered}`,
    symbols: [STEP, REST],
  },
});
