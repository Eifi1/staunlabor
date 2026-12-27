import { exhibitChecks } from "../check-types";
import cases from "./edgedetect.json";

const N = { tex: "n", key: "edgedetect_n" };
const G = { tex: "g", key: "edgedetect_g" };
const MEAN_G = { tex: String.raw`\bar g`, key: "edgedetect_mean_g" };
const MEAN_F = { tex: String.raw`\bar f`, key: "edgedetect_mean_f" };
const H = { tex: "h", key: "edgedetect_h" };
const GX = { tex: "G_x", key: "edgedetect_Gx" };
const BOTH = { tex: "G", key: "edgedetect_G" };
const R = { tex: "r", key: "edgedetect_r" };

export const CHECKS = exhibitChecks(cases, {
  place: { tex: String.raw`n = \frac{4 + 5}{2}`, symbols: [N] },
  even: { tex: "g = 0", symbols: [G] },
  average: { tex: String.raw`\bar g = \bar f`, symbols: [MEAN_G, MEAN_F] },
  step: { tex: String.raw`G_x = \frac{(1 + 2 + 1)\, h}{4} = h`, symbols: [GX, H] },
  slant: { tex: String.raw`G = \sqrt{2} \cdot \frac{3h}{4}`, symbols: [BOTH, H] },
  noise: { tex: String.raw`r = \frac{1}{\sqrt{9}}`, symbols: [R] },
});
