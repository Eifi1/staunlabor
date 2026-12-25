import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./afterimage.json";

const AFTERIMAGE_HUE: CheckSymbol[] = [
  { tex: "h", key: "afterimage_h", unit: "°" },
  { tex: "a_L, a_M, a_S", key: "afterimage_a" },
];

export const CHECKS = exhibitChecks(cases, {
  orange: {
    tex: String.raw`h = h(a_L, a_M, a_S) \approx 240.3^\circ \pm 2\,\%`,
    symbols: AFTERIMAGE_HUE,
  },
  blue: {
    tex: String.raw`h = h(a_L, a_M, a_S) \approx 48.6^\circ \pm 10\,\%`,
    symbols: AFTERIMAGE_HUE,
  },
  all_hues: {
    tex: String.raw`r = \frac{\sum_k (x_k - \bar{x})(y_k - \bar{y})}{\sqrt{\sum_k (x_k - \bar{x})^2 \sum_k (y_k - \bar{y})^2}}`,
    symbols: [
      { tex: "r", key: "afterimage_r" },
      { tex: "x_k", key: "afterimage_x", unit: "°" },
      { tex: "y_k", key: "afterimage_y", unit: "°" },
    ],
  },
  blue_cones: {
    tex: String.raw`a_S = \frac{1}{1 + \frac{30}{71}\left(1 - e^{-t/\tau}\right)(i_S - 1)}`,
    symbols: [
      { tex: "a_S", key: "afterimage_aS" },
      { tex: "i_S", key: "afterimage_i" },
      { tex: "t", key: "afterimage_t", unit: "s" },
      { tex: String.raw`\tau`, key: "afterimage_tau", unit: "s" },
    ],
  },
  build_up: {
    tex: String.raw`1 - e^{-t/\tau} = 1 - e^{-20/6} = 96.4\,\%`,
    symbols: [
      { tex: "t", key: "afterimage_t", unit: "s" },
      { tex: String.raw`\tau`, key: "afterimage_tau", unit: "s" },
    ],
  },
  wall: {
    tex: String.raw`\frac{B}{b} = \frac{D}{d} = \frac{2\ \text{m}}{0.5\ \text{m}} = 4`,
    symbols: [
      { tex: "B", key: "afterimage_B", unit: "m" },
      { tex: "b", key: "afterimage_b", unit: "m" },
      { tex: "D", key: "afterimage_D", unit: "m" },
      { tex: "d", key: "afterimage_d", unit: "m" },
    ],
  },
});
