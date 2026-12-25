import { exhibitChecks } from "../check-types";
import cases from "./precedence.json";

const CRITICAL = { tex: "t_k", key: "precedence_tk", unit: "ms" };
const DELAY = { tex: "t", key: "precedence_t", unit: "s" };
const DETOUR = { tex: "s", key: "precedence_s", unit: "m" };
const SPEED = { tex: "c", key: "precedence_c", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  critical: {
    tex: String.raw`p(t_k) = 50\,\%`,
    symbols: [CRITICAL, { tex: "p", key: "precedence_p", unit: "%" }],
  },
  double: {
    tex: String.raw`t_k(-5\ \mathrm{dB}) \approx 2 \cdot 68\ \mathrm{ms}`,
    symbols: [CRITICAL],
  },
  detour: {
    tex: String.raw`s = c\, t`,
    symbols: [DETOUR, SPEED, DELAY],
  },
  louder: {
    tex: String.raw`\Delta L = 10 \lg(1 + 1)`,
    symbols: [
      { tex: String.raw`\Delta L`, key: "precedence_dL", unit: "dB" },
      { tex: String.raw`\lg`, key: "precedence_lg" },
    ],
  },
  crowd: {
    tex: String.raw`80\,\% < p(90\ \mathrm{ms}) < 90\,\%`,
    symbols: [{ tex: "p", key: "precedence_p", unit: "%" }],
  },
  wall: {
    tex: String.raw`\begin{aligned} s &= 2\sqrt{\left(\tfrac a2\right)^2 + b^2} - a \\ &= 2\sqrt{1.5^2 + 2^2} - 3 \end{aligned}`,
    symbols: [DETOUR, { tex: "a", key: "precedence_a", unit: "m" }, { tex: "b", key: "precedence_b", unit: "m" }],
  },
});
