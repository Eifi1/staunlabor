import { exhibitChecks } from "../check-types";
import cases from "./polereversal.json";

const d = { tex: "d", key: "polereversal_d", unit: "km" };
const v = { tex: "v", key: "polereversal_v", unit: "km/Myr" };
const p = { tex: "p", key: "polereversal_p" };
const k = { tex: "k", key: "polereversal_k" };
const age = { tex: String.raw`T = \frac{d}{v/2}`, symbols: [{ tex: "T", key: "polereversal_T", unit: "Ma" }, d, v] };

export const CHECKS = exhibitChecks(cases, {
  atlantic: age,
  juan: age,
  centre: {
    tex: String.raw`b = v\,T_1`,
    symbols: [{ tex: "b", key: "polereversal_b", unit: "km" }, v, { tex: "T_1", key: "polereversal_T1", unit: "Ma" }],
  },
  still: { tex: String.raw`k^2 = \frac{p + \sqrt{p^2 + 4}}{2}`, symbols: [k, p] },
  alike: { tex: String.raw`p = 0 \;\Rightarrow\; k = 1`, symbols: [p, k] },
  mirror: {
    tex: String.raw`(x, y, z) \mapsto (-x, -y, z)`,
    symbols: [
      { tex: "x,\\, y", key: "polereversal_xy" },
      { tex: "z", key: "polereversal_z" },
    ],
  },
});
