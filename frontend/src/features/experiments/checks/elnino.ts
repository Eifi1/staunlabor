import { exhibitChecks } from "../check-types";
import cases from "./elnino.json";

const K = { tex: "k", key: "elnino_k", unit: "1/a" };
const B = { tex: "b", key: "elnino_b", unit: "1/(°C²·a)" };
const ALPHA = { tex: String.raw`\alpha`, key: "elnino_alpha" };
const DELTA = { tex: String.raw`\Delta`, key: "elnino_delta", unit: "d" };
const T_MAX = { tex: String.raw`T_{\max}`, key: "elnino_tmax", unit: "°C" };

export const CHECKS = exhibitChecks(cases, {
  delay: {
    tex: String.raw`\begin{aligned} \Delta &= \frac{L}{c_R} + \frac{L}{c_K} \\ &= 262\ \text{d} + 87\ \text{d} \end{aligned}`,
    symbols: [
      DELTA,
      { tex: "L", key: "elnino_l", unit: "m" },
      { tex: "c_R", key: "elnino_cr", unit: "m/s" },
      { tex: "c_K", key: "elnino_ck", unit: "m/s" },
    ],
  },
  period: {
    tex: String.raw`P = \frac{\tau'}{k} = \frac{11.1}{3.14}`,
    symbols: [{ tex: "P", key: "elnino_p", unit: "a" }, { tex: String.raw`\tau'`, key: "elnino_tau" }, K],
  },
  height: {
    tex: String.raw`T_{\max} = 2\ \text{°C}`,
    symbols: [T_MAX],
  },
  rests: {
    tex: String.raw`\bar T = \sqrt{(1 - \alpha)\,\frac{k}{b}}, \quad \alpha = 0.3`,
    symbols: [{ tex: String.raw`\bar T`, key: "elnino_tbar", unit: "°C" }, ALPHA, K, B],
  },
  stepped: {
    tex: String.raw`\begin{aligned} \frac{dT'}{dt'} &= T' - T'^3 \\ &\quad - \alpha\,T'(t' - \delta) \\ T_{\max} &= T'_{\max}\sqrt{k/b} \end{aligned}`,
    symbols: [
      { tex: "T'", key: "elnino_tprime" },
      { tex: "t'", key: "elnino_time" },
      { tex: String.raw`\delta`, key: "elnino_small_delta" },
      ALPHA,
      T_MAX,
      K,
      B,
    ],
  },
  observed: {
    tex: String.raw`\bar P = 3.7\ \text{a}`,
    symbols: [{ tex: String.raw`\bar P`, key: "elnino_pbar", unit: "a" }],
  },
});
