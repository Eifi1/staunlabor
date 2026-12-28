import { exhibitChecks } from "../check-types";
import cases from "./exitcrowd.json";

const FORCE = { tex: "F", key: "exitcrowd_F", unit: "N" };
const MASS = { tex: "m", key: "exitcrowd_m", unit: "kg" };
const PACE = { tex: "v_0", key: "exitcrowd_v0", unit: "m/s" };
const TAU = { tex: String.raw`\tau`, key: "exitcrowd_tau", unit: "s" };
const PUSH = { tex: "A", key: "exitcrowd_A", unit: "N" };
const REACH = { tex: "B", key: "exitcrowd_B", unit: "m" };
const EACH = { tex: "t_p", key: "exitcrowd_tp", unit: "s" };

export const CHECKS = exhibitChecks(cases, {
  drive: {
    tex: String.raw`F = \frac{m\,v_0}{\tau} = \frac{80\cdot 1.5}{0.5}`,
    symbols: [FORCE, MASS, PACE, TAU],
  },
  space: {
    tex: String.raw`s = B\,\ln\frac{A\,\tau}{m\,v_0}`,
    symbols: [{ tex: "s", key: "exitcrowd_s", unit: "m" }, REACH, PUSH, TAU, MASS, PACE],
  },
  row: {
    tex: String.raw`n \ge \frac{A\,\tau}{m\,v_0} = \frac{2000}{640}`,
    symbols: [{ tex: "n", key: "exitcrowd_n" }, PUSH, TAU, MASS, PACE],
  },
  push: {
    tex: String.raw`f_n = A\,e^{u/B} + k\,u`,
    symbols: [
      { tex: "f_n", key: "exitcrowd_fn", unit: "N" },
      PUSH,
      REACH,
      { tex: "k", key: "exitcrowd_k", unit: "N/m" },
      { tex: "u", key: "exitcrowd_u", unit: "m" },
    ],
  },
  pushing: {
    tex: String.raw`T = N\,t_p = 85\cdot 0.38\ \text{s}`,
    symbols: [{ tex: "T", key: "exitcrowd_T", unit: "s" }, { tex: "N", key: "exitcrowd_N" }, EACH],
  },
  more: {
    tex: String.raw`\frac{t_p}{t_c} - 1 = \frac{0.38}{0.32} - 1`,
    symbols: [EACH, { tex: "t_c", key: "exitcrowd_tc", unit: "s" }],
  },
});
