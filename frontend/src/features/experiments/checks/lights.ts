import { exhibitChecks } from "../check-types";
import cases from "./lights.json";

export const CHECKS = exhibitChecks(cases, {
  quarter: {
    tex: String.raw`\frac{2^{r}}{2^{N}} = \frac{2^{23}}{2^{25}} = \frac{1}{4}`,
    symbols: [
      { tex: "r", key: "lights_r" },
      { tex: "N", key: "lights_N" },
    ],
  },
  four_ways: {
    tex: String.raw`x \in \{Rf,\ Rf + n_1,\ Rf + n_2,\ Rf + n_1 + n_2\}: \quad |x| = 6,\ 14,\ 12,\ 12`,
    symbols: [
      { tex: "x", key: "lights_x" },
      { tex: "Rf", key: "lights_Rf" },
      { tex: "n_1, n_2", key: "lights_n12" },
      { tex: "|x|", key: "lights_count" },
    ],
  },
  ring_seven: {
    tex: String.raw`n \not\equiv 0 \pmod 3 \ \Rightarrow\ 2^{n} = 2^{7} = 128`,
    symbols: [{ tex: "n", key: "lights_n" }],
  },
  ring_six: {
    tex: String.raw`v = (1, 1, 0, 1, 1, 0) \text{ turned}: \ 2^{\delta} = 4, \qquad 2^{\,n - \delta} = 2^{6-2} = 16`,
    symbols: [
      { tex: "v", key: "lights_v" },
      { tex: String.raw`\delta`, key: "lights_delta" },
      { tex: "n", key: "lights_n" },
    ],
  },
  nine: {
    tex: String.raw`2^{\dim \mathrm{Null}(A_9)} = 2^{8} = 256`,
    symbols: [{ tex: String.raw`\mathrm{Null}(A_9)`, key: "lights_null" }],
  },
  fifteen: {
    tex: String.raw`a(5) = 15`,
    symbols: [{ tex: "a(n)", key: "lights_a" }],
  },
});
