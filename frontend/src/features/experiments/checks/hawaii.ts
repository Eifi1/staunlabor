import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./hawaii.json";

/** The line of age over distance through a chain's volcanoes. */
const HAWAII_SLOPE = String.raw`v = \frac{\sum (d_i - \bar d)^2}{\sum (d_i - \bar d)(a_i - \bar a)}`;
const HAWAII_LINE: CheckSymbol[] = [
  { tex: "v", key: "hawaii_v", unit: "mm/a" },
  { tex: "d_i", key: "hawaii_di", unit: "km" },
  { tex: "a_i", key: "hawaii_ai", unit: "Ma" },
  { tex: String.raw`\bar d,\, \bar a`, key: "hawaii_mean" },
];

export const CHECKS = exhibitChecks(cases, {
  chain: { tex: HAWAII_SLOPE, symbols: HAWAII_LINE },
  through: {
    tex: String.raw`v = \frac{\sum d_i^2}{\sum d_i\,a_i}`,
    symbols: HAWAII_LINE.filter(({ key }) => !key.endsWith("mean")),
  },
  whole: { tex: HAWAII_SLOPE, symbols: HAWAII_LINE },
  emperor: { tex: HAWAII_SLOPE, symbols: HAWAII_LINE },
  satellite: {
    tex: String.raw`v = \sqrt{v_E^2 + v_N^2}`,
    symbols: [
      { tex: "v", key: "hawaii_v", unit: "mm/a" },
      { tex: "v_E", key: "hawaii_vE", unit: "mm/a" },
      { tex: "v_N", key: "hawaii_vN", unit: "mm/a" },
    ],
  },
  midway: {
    tex: String.raw`\begin{aligned} &\cos\frac{d}{R} = \sin\varphi_1 \sin\varphi_2 \\ &\quad + \cos\varphi_1 \cos\varphi_2 \cos\Delta\lambda \end{aligned}`,
    symbols: [
      { tex: "d", key: "hawaii_d", unit: "km" },
      { tex: "R", key: "hawaii_R", unit: "km" },
      { tex: String.raw`\varphi_1,\, \varphi_2`, key: "hawaii_phi", unit: "°" },
      { tex: String.raw`\Delta\lambda`, key: "hawaii_lambda", unit: "°" },
    ],
  },
});
