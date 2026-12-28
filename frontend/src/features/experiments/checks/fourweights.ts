import { exhibitChecks } from "../check-types";
import cases from "./fourweights.json";

const REACH = { tex: "R", key: "fourweights_R", unit: "kg" };
const ON_THE_RIGHT = { tex: "S", key: "fourweights_S", unit: "kg" };
const COUNT = { tex: "n", key: "fourweights_n" };

export const CHECKS = exhibitChecks(cases, {
  forty: {
    tex: String.raw`\begin{gathered}R = 1 + 3 + 9 + 27 \\ = 40\ \text{kg}\end{gathered}`,
    symbols: [REACH],
  },
  twenty: {
    tex: String.raw`\begin{gathered}20 = -1 + 3 - 9 + 27 \\ S = 3 + 27 = 30\ \text{kg}\end{gathered}`,
    symbols: [ON_THE_RIGHT],
  },
  fifteen: {
    tex: String.raw`\begin{gathered}R_1 = 1 + 2 + 4 + 8 \\ = 15\ \text{kg}\end{gathered}`,
    symbols: [{ tex: "R_1", key: "fourweights_R1", unit: "kg" }],
  },
  sixty: {
    tex: String.raw`\begin{gathered}60 = 81 - 27 + 9 - 3 \\ S = 81 + 9 = 90\ \text{kg}\end{gathered}`,
    symbols: [ON_THE_RIGHT],
  },
  five: {
    tex: String.raw`\begin{gathered}R = \frac{3^n - 1}{2} \\ = \frac{3^5 - 1}{2} = 121\ \text{kg}\end{gathered}`,
    symbols: [REACH, COUNT],
  },
  alone: {
    tex: String.raw`\begin{gathered}N_1 = 2^n - 1 \\ = 2^4 - 1 = 15\end{gathered}`,
    symbols: [{ tex: "N_1", key: "fourweights_N1" }, COUNT],
  },
});
