import { exhibitChecks } from "../check-types";
import cases from "./editdistance.json";

const DISTANCE = [
  { tex: "D", key: "editdistance_D" },
  { tex: "n_c", key: "editdistance_nc" },
  { tex: "n_d", key: "editdistance_nd" },
  { tex: "n_a", key: "editdistance_na" },
];

export const CHECKS = exhibitChecks(cases, {
  kitten: { tex: "D = n_c + n_d + n_a = 2 + 0 + 1", symbols: DISTANCE },
  flaw: { tex: "D = n_c + n_d + n_a = 0 + 1 + 1", symbols: DISTANCE },
  execution: { tex: "D = n_c + n_d + n_a = 3 + 1 + 1", symbols: DISTANCE },
  gene: { tex: "D = n_c + n_d + n_a = 0 + 3 + 0", symbols: DISTANCE },
  ways: {
    tex: String.raw`\begin{gathered} W(6,7) = \\ W(5,6) + W(5,7) + W(6,6) \\ = 3653 + 7183 + 8989 \end{gathered}`,
    symbols: [{ tex: "W", key: "editdistance_W" }],
  },
  neighbour: {
    tex: String.raw`D = w(\mathrm{G}, \mathrm{H}) = \tfrac{1}{2}`,
    symbols: [
      { tex: "D", key: "editdistance_D" },
      { tex: "w", key: "editdistance_w" },
    ],
  },
});
