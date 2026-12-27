import { exhibitChecks } from "../check-types";
import cases from "./hammernail.json";

const DEPTH = { tex: "x", key: "hammernail_x", unit: "mm" };
const FORCE = { tex: "R", key: "hammernail_R", unit: "N" };
const PUSH = { tex: "F", key: "hammernail_F", unit: "N" };
const PATH = { tex: "s", key: "hammernail_s", unit: "m" };
const HAMMER = { tex: "M", key: "hammernail_M", unit: "kg" };
const NAIL = { tex: "m", key: "hammernail_m", unit: "kg" };
const WORK = { tex: "W", key: "hammernail_W", unit: "J" };
const SHARE = { tex: String.raw`\eta`, key: "hammernail_eta" };

export const CHECKS = exhibitChecks(cases, {
  curve: {
    tex: String.raw`\begin{gathered} R = 590 + 43\,(x - 10) \\ x = 25.5 \end{gathered}`,
    symbols: [FORCE, DEPTH],
  },
  textbook: {
    tex: String.raw`W(x_2) - W(x_1) = \eta\,F\,s`,
    symbols: [WORK, { tex: String.raw`x_1,\ x_2`, key: "hammernail_x12", unit: "mm" }, SHARE, PUSH, PATH],
  },
  blows: {
    tex: String.raw`n = \left\lceil \frac{W(50)}{\eta\,F\,s} \right\rceil`,
    symbols: [{ tex: "n", key: "hammernail_n" }, WORK, SHARE, PUSH, PATH],
  },
  leaned: {
    tex: String.raw`x = 10 + \frac{K\,g - 590}{43}`,
    symbols: [DEPTH, { tex: "K", key: "hammernail_K", unit: "kg" }, { tex: "g", key: "hammernail_g", unit: "m/s²" }],
  },
  share: {
    tex: String.raw`\eta = \frac{M}{M + m}`,
    symbols: [SHARE, HAMMER, NAIL],
  },
  time: {
    tex: String.raw`(M + m)\,\frac{\mathrm{d}v}{\mathrm{d}t} = -R(x)`,
    symbols: [
      HAMMER,
      NAIL,
      { tex: "v", key: "hammernail_v", unit: "m/s" },
      { tex: "t", key: "hammernail_t", unit: "s" },
      FORCE,
      DEPTH,
    ],
  },
});
