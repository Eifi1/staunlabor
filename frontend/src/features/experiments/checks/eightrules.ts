import { exhibitChecks } from "../check-types";
import cases from "./eightrules.json";

const COUNT = { tex: "B(n)", key: "eightrules_B" };
const STEPS = { tex: "n", key: "eightrules_n" };
const MIDDLE = { tex: "M(c)", key: "eightrules_M" };
const CELLS = { tex: "c", key: "eightrules_c" };

export const CHECKS = exhibitChecks(cases, {
  thousand: { tex: "M(1000) = 481", symbols: [MIDDLE, CELLS] },
  ten_thousand: { tex: String.raw`M(10\,000) = 5032`, symbols: [MIDDLE, CELLS] },
  grown: { tex: "B(17) = 19", symbols: [COUNT, STEPS] },
  powers: {
    tex: String.raw`\begin{gathered} B(63) = 2^{6} = 64 \\ 63 = 111111_2 \end{gathered}`,
    symbols: [COUNT, STEPS],
  },
  universal: {
    tex: String.raw`\begin{gathered} Z(9) = 396\,800 \\ = 1100000111000000000_2 \end{gathered}`,
    symbols: [{ tex: "Z(n)", key: "eightrules_Z" }, STEPS],
  },
  lace: {
    tex: String.raw`\begin{aligned} \sum_{n=0}^{63} B(n) &= (1 + 2)^6 \\ &= 729 \end{aligned}`,
    symbols: [COUNT, STEPS],
  },
});
