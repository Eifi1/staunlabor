import { exhibitChecks } from "../check-types";
import cases from "./numberlock.json";

const SETTINGS = { tex: "K", key: "numberlock_K" };
const POSITIONS = { tex: "M", key: "numberlock_M" };
const WHEELS = { tex: "N", key: "numberlock_N" };
const SMALLEST = { tex: "a", key: "numberlock_a" };
const LARGEST = { tex: "b", key: "numberlock_b" };

export const CHECKS = exhibitChecks(cases, {
  million: { tex: "K = 100^3", symbols: [SETTINGS] },
  coarse: { tex: "K = 40^3", symbols: [SETTINGS] },
  told: {
    tex: String.raw`\begin{gathered} n_\mathrm{s} = M N + N\,(N - 1) - 1 \\ M = 66, \quad N = 3 \end{gathered}`,
    symbols: [{ tex: String.raw`n_\mathrm{s}`, key: "numberlock_ns" }, POSITIONS, WHEELS],
  },
  bits: {
    tex: String.raw`H = \log_2 10^4 = 4\,\log_2 10`,
    symbols: [{ tex: "H", key: "numberlock_H", unit: "bit" }],
  },
  mean_whole: {
    tex: String.raw`\bar n = \frac{a + b}{2}, \quad a = 1, \ b = 10^4`,
    symbols: [{ tex: String.raw`\bar n`, key: "numberlock_mean" }, SMALLEST, LARGEST],
  },
  mean_wheels: {
    tex: String.raw`\bar n_\mathrm{r} = 4 \cdot \frac{a + b}{2}, \quad a = 1, \ b = 10`,
    symbols: [{ tex: String.raw`\bar n_\mathrm{r}`, key: "numberlock_told" }, SMALLEST, LARGEST],
  },
});
