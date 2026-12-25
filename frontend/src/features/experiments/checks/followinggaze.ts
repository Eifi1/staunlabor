import { exhibitChecks } from "../check-types";
import cases from "./followinggaze.json";

const THETA = { tex: String.raw`\theta`, key: "followinggaze_theta", unit: "°" };
const PAINTED = { tex: "g", key: "followinggaze_g", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  squeeze: {
    tex: String.raw`\frac{B_\theta}{B} = \cos\theta`,
    symbols: [
      { tex: String.raw`B_\theta`, key: "followinggaze_Bt", unit: "cm" },
      { tex: "B", key: "followinggaze_B", unit: "cm" },
      THETA,
    ],
  },
  follows: {
    tex: "b_1 = g",
    symbols: [{ tex: "b_1", key: "followinggaze_b1", unit: "°" }, PAINTED],
  },
  lisa: {
    tex: String.raw`\tan b_1 = \frac{s_2 - s_1}{d_2 - d_1}`,
    symbols: [
      { tex: "b_1", key: "followinggaze_b1", unit: "°" },
      { tex: "s_1, s_2", key: "followinggaze_s", unit: "cm" },
      { tex: "d_1, d_2", key: "followinggaze_d", unit: "cm" },
    ],
  },
  head: {
    tex: String.raw`b_2 = g - \theta`,
    symbols: [{ tex: "b_2", key: "followinggaze_b2", unit: "°" }, PAINTED, THETA],
  },
  reach: {
    tex: String.raw`r = D\,\sin 5^\circ`,
    symbols: [
      { tex: "r", key: "followinggaze_r", unit: "cm" },
      { tex: "D", key: "followinggaze_D", unit: "cm" },
    ],
  },
});
