import { exhibitChecks } from "../check-types";
import cases from "./longjump.json";

const d = (name: string) => String.raw`d_\mathrm{${name}}`;
const THETA = { tex: String.raw`\theta`, key: "longjump_theta", unit: "°" };
const D = { tex: "d", key: "longjump_d", unit: "m" };
const V = { tex: "v", key: "longjump_v", unit: "m/s" };
const PARTS = [
  { tex: d("a"), key: "longjump_da", unit: "m" },
  { tex: d("f"), key: "longjump_df", unit: "m" },
  { tex: d("l"), key: "longjump_dl", unit: "m" },
];
const HIS = {
  tex: String.raw`\max_{\theta}\; d\bigl(\theta,\, v(\theta)\bigr)`,
  symbols: [D, THETA, V],
};

export const CHECKS = exhibitChecks(cases, {
  best1: HIS,
  best2: HIS,
  best3: HIS,
  held: {
    tex: String.raw`\max_{\theta}\; d(\theta, v), \quad v = \text{const.}`,
    symbols: [D, THETA, V],
  },
  usual: {
    tex: `d = ${d("a")} + ${d("f")} + ${d("l")}`,
    symbols: [D, ...PARTS],
  },
  flight: {
    tex: String.raw`\begin{gathered} ${d("f")} = \frac{v^2 \sin 2\theta}{2\,g}\,\bigl(1 + w\bigr) \\ w = \sqrt{1 + \frac{2\,g\,h}{v^2 \sin^2\theta}} \end{gathered}`,
    symbols: [
      PARTS[1],
      V,
      THETA,
      { tex: "h", key: "longjump_h", unit: "m" },
      { tex: "g", key: "longjump_g", unit: "m/s²" },
      { tex: "w", key: "longjump_w" },
    ],
  },
});
