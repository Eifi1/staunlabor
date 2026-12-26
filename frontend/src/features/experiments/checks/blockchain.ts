import { exhibitChecks } from "../check-types";
import cases from "./blockchain.json";

const CHANCE = { tex: "P(z)", key: "blockchain_P" };
const SHARE = { tex: "q", key: "blockchain_q" };
const REST = { tex: "p", key: "blockchain_p" };
const BLOCKS = { tex: "z", key: "blockchain_z" };
const RACE = String.raw`P(z) = 1 - \sum_{k=0}^{z-1} \binom{k+z-1}{k} \\ \cdot \left(p^z q^k - q^z p^k\right)`;

export const CHECKS = exhibitChecks(cases, {
  abc: {
    tex: String.raw`\begin{gathered} H(\texttt{abc}) = \\ \texttt{ba7816bf}\,\texttt{8f01cfea}\ldots \end{gathered}`,
    symbols: [{ tex: "H", key: "blockchain_H" }],
  },
  half: {
    tex: String.raw`\bar n = \tfrac{1}{2} \cdot 256`,
    symbols: [{ tex: String.raw`\bar n`, key: "blockchain_n", unit: "bit" }],
  },
  ten: {
    tex: String.raw`\begin{gathered} ${RACE} \\ q = 0.1, \quad p = 0.9, \quad z = 6 \end{gathered}`,
    symbols: [CHANCE, SHARE, REST, BLOCKS, { tex: "k", key: "blockchain_k" }],
  },
  thirty: {
    tex: String.raw`\begin{gathered} ${RACE} \\ q = 0.3, \quad p = 0.7, \quad z = 10 \end{gathered}`,
    symbols: [CHANCE, SHARE, REST, BLOCKS, { tex: "k", key: "blockchain_k" }],
  },
  wait: {
    tex: String.raw`P(z) < 0.001, \quad q = 0.4`,
    symbols: [CHANCE, SHARE, BLOCKS],
  },
  tries: {
    tex: String.raw`\begin{gathered} \bar N = \sum_{j=1}^{\infty} j\,w\,(1-w)^{j-1} \\ w = 2^{-8} \end{gathered}`,
    symbols: [
      { tex: String.raw`\bar N`, key: "blockchain_N" },
      { tex: "j", key: "blockchain_j" },
      { tex: "w", key: "blockchain_w" },
    ],
  },
});
