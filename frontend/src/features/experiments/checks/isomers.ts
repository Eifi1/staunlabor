import { exhibitChecks } from "../check-types";
import cases from "./isomers.json";

export const CHECKS = exhibitChecks(cases, {
  octanes: { tex: "a = 18", symbols: [{ tex: "a", key: "isomers_a" }] },
  thirty: { tex: String.raw`a = 4\,111\,846\,763`, symbols: [{ tex: "a", key: "isomers_a" }] },
  isobutane: { tex: String.raw`w = 3 \cdot 1 + 3 \cdot 2 = 9`, symbols: [{ tex: "w", key: "isomers_w" }] },
  pairs: { tex: "p = 6", symbols: [{ tex: "p", key: "isomers_p" }] },
  neopentane: {
    tex: String.raw`\begin{gathered} t = 36.1 - \tfrac{98}{25}\,(20 - 16) \\ {} - 5.5\,(2 - 0) = 9.42 \end{gathered}`,
    symbols: [{ tex: "t", key: "isomers_t", unit: "°C" }],
  },
  dimethylbutane: {
    tex: String.raw`\begin{gathered} t = 68.7 - \tfrac{98}{36}\,(35 - 29) \\ {} - 5.5\,(3 - 4) = 57.87 \end{gathered}`,
    symbols: [{ tex: "t", key: "isomers_t", unit: "°C" }],
  },
});
