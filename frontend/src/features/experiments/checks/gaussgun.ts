import { exhibitChecks } from "../check-types";
import cases from "./gaussgun.json";

const PUSH = { tex: "K_0", key: "gaussgun_K0", unit: "J" };
const WELL = { tex: "U_0", key: "gaussgun_U0", unit: "J" };
const FAR = { tex: "U_2", key: "gaussgun_U2", unit: "J" };
const MASS = { tex: "M", key: "gaussgun_M", unit: "kg" };
const SHARE = { tex: String.raw`\eta`, key: "gaussgun_eta" };

export const CHECKS = exhibitChecks(cases, {
  impact: {
    tex: String.raw`\begin{aligned} v_1 &= \sqrt{\frac{2\,(K_0 + U_0)}{M}} \\ &= \sqrt{\frac{2 \cdot 0.07214}{0.028}} \end{aligned}`,
    symbols: [{ tex: "v_1", key: "gaussgun_v1", unit: "m/s" }, PUSH, WELL, MASS],
  },
  pull: {
    tex: String.raw`F = \frac{6\,U_0}{2R} = \frac{6 \cdot 0.072}{0.019}`,
    symbols: [{ tex: "F", key: "gaussgun_F", unit: "N" }, WELL, { tex: "R", key: "gaussgun_R", unit: "m" }],
  },
  seven: {
    tex: String.raw`\begin{aligned} \eta &= 0.61 - 0.024\,(n + m + 1) \\ &= 0.61 - 0.024 \cdot 7 \end{aligned}`,
    symbols: [SHARE, { tex: "n", key: "gaussgun_n" }, { tex: "m", key: "gaussgun_m" }],
  },
  out: {
    tex: String.raw`\begin{aligned} K &= \eta\,(K_0 + U_0) - U_2 \\ &= 0.514 \cdot 72.14 - 1.4 \end{aligned}`,
    symbols: [
      { tex: "K", key: "gaussgun_K", unit: "mJ" },
      SHARE,
      { ...PUSH, unit: "mJ" },
      { ...WELL, unit: "mJ" },
      { ...FAR, unit: "mJ" },
    ],
  },
  many: {
    tex: String.raw`\begin{aligned} K_\infty &= \frac{\eta\,U_0 - U_2}{1 - \eta} \\ v_\infty &= \sqrt{\frac{2\,K_\infty}{M}} \end{aligned}`,
    symbols: [
      { tex: String.raw`v_\infty`, key: "gaussgun_vinf", unit: "m/s" },
      { tex: String.raw`K_\infty`, key: "gaussgun_Kinf", unit: "J" },
      SHARE,
      WELL,
      FAR,
      MASS,
    ],
  },
  hand: {
    tex: String.raw`W = U_0 - U_2 = 72 - 1.4`,
    symbols: [
      { tex: "W", key: "gaussgun_W", unit: "mJ" },
      { ...WELL, unit: "mJ" },
      { ...FAR, unit: "mJ" },
    ],
  },
});
