import { exhibitChecks, type CheckFormula } from "../check-types";
import cases from "./impossible.json";

/** Two lines of sight cut with the picture's plane: the gap ten degrees off and from near by. */
const IMPOSSIBLE_RAYS: CheckFormula = {
  tex: String.raw`\begin{gathered} g = |S_Q - S_P|, \quad S = E + k\,(X - E) \\ (S - M)\cdot(E - M) = 0 \end{gathered}`,
  symbols: [
    { tex: "g", key: "impossible_g", unit: "cm" },
    { tex: "S", key: "impossible_S" },
    { tex: "E", key: "impossible_E" },
    { tex: "X", key: "impossible_X" },
    { tex: "M", key: "impossible_M" },
    { tex: "k", key: "impossible_k" },
  ],
};

export const CHECKS = exhibitChecks(cases, {
  diagonal: {
    tex: String.raw`|PQ| = \sqrt{3}\,L = \sqrt{3} \cdot 100\ \text{cm}`,
    symbols: [
      { tex: "P, Q", key: "impossible_PQ" },
      { tex: "L", key: "impossible_L", unit: "cm" },
    ],
  },
  corner: {
    tex: String.raw`\varphi = 180^\circ - 120^\circ`,
    symbols: [{ tex: String.raw`\varphi`, key: "impossible_phi", unit: "°" }],
  },
  behind: {
    tex: String.raw`g = 2h\,\sin 180^\circ = 0`,
    symbols: [
      { tex: "g", key: "impossible_g", unit: "cm" },
      { tex: "h", key: "impossible_h", unit: "cm" },
    ],
  },
  ten: IMPOSSIBLE_RAYS,
  near: IMPOSSIBLE_RAYS,
  thicker: {
    tex: String.raw`\begin{gathered} \frac{D + h}{D - h} - 1 \\ = \frac{4.866}{3.134} - 1 \end{gathered}`,
    symbols: [
      { tex: "D", key: "impossible_D", unit: "m" },
      { tex: "h", key: "impossible_h", unit: "m" },
    ],
  },
});
