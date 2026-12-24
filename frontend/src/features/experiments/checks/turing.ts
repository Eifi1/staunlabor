import { exhibitChecks } from "../check-types";
import cases from "./turing.json";

export const CHECKS = exhibitChecks(cases, {
  two: {
    tex: String.raw`S(2) = \max_{M} s(M) = 6`,
    symbols: [
      { tex: "S(n)", key: "turing_S" },
      { tex: "s(M)", key: "turing_sM" },
    ],
  },
  three: {
    tex: String.raw`S(3) = s(M) = 21`,
    symbols: [
      { tex: "S(n)", key: "turing_S" },
      { tex: "s(M)", key: "turing_sM" },
    ],
  },
  four: {
    tex: String.raw`S(4) = s(M) = 107`,
    symbols: [
      { tex: "S(n)", key: "turing_S" },
      { tex: "s(M)", key: "turing_sM" },
    ],
  },
  five: {
    tex: String.raw`\begin{aligned} S(5) &= 15 + 73 + 277 + \dots + 30\,196\,527 + 24\,576 \\ &= 47\,176\,870 \end{aligned}`,
    symbols: [{ tex: "S(n)", key: "turing_S" }],
  },
  copy: {
    tex: String.raw`11 \to 11011, \qquad s(M) = 16 - 1 = 15`,
    symbols: [{ tex: "s(M)", key: "turing_sM" }],
  },
  count: {
    tex: String.raw`(4n + 1)^{2n} = 21^{10} = 16\,679\,880\,978\,201`,
    symbols: [{ tex: "n", key: "turing_n" }],
  },
});
