import { exhibitChecks } from "../check-types";
import cases from "./rollers.json";

export const CHECKS = exhibitChecks(cases, {
  perimeter: {
    tex: String.raw`U = \pi\,w`,
    symbols: [
      { tex: "U", key: "rollers_U", unit: "m" },
      { tex: "w", key: "rollers_w", unit: "m" },
    ],
  },
  area: {
    tex: String.raw`A = \tfrac12\,\bigl(\pi - \sqrt3\bigr)\,w^2`,
    symbols: [
      { tex: "A", key: "rollers_A", unit: "m²" },
      { tex: "w", key: "rollers_w", unit: "m" },
    ],
  },
  level: {
    tex: String.raw`b = h(\theta) + h(\theta + 180^\circ) = w`,
    symbols: [
      { tex: "b", key: "rollers_b", unit: "m" },
      { tex: "h", key: "rollers_h", unit: "m" },
      { tex: String.raw`\theta`, key: "rollers_theta", unit: "°" },
      { tex: "w", key: "rollers_w", unit: "m" },
    ],
  },
  turn: {
    tex: String.raw`x_M(X = 2\pi w) - x_M(0) = U = \pi\,w`,
    symbols: [
      { tex: "x_M", key: "rollers_xM", unit: "m" },
      { tex: "X", key: "rollers_X", unit: "m" },
      { tex: "U", key: "rollers_U", unit: "m" },
      { tex: "w", key: "rollers_w", unit: "m" },
    ],
  },
  centre: {
    tex: String.raw`\Delta y_M = \frac{w}{w_1}\Bigl(\max_\theta r(\theta) - \min_\theta r(\theta)\Bigr), \quad r(\theta) = \sqrt{w_1^2 - \sin^2\delta} - \cos\delta, \quad w_1 = 2\cos\frac{180^\circ}{2n}`,
    symbols: [
      { tex: String.raw`\Delta y_M`, key: "rollers_bob", unit: "m" },
      { tex: "r", key: "rollers_r" },
      { tex: String.raw`\delta`, key: "rollers_delta", unit: "°" },
      { tex: "w_1", key: "rollers_w1" },
      { tex: "n", key: "rollers_n" },
      { tex: "w", key: "rollers_w", unit: "m" },
    ],
  },
  pentagon: {
    tex: String.raw`\Delta y_M = \frac{w}{w_1}\Bigl(\max_\theta r(\theta) - \min_\theta r(\theta)\Bigr), \quad w_1 = 2\cos 18^\circ`,
    symbols: [
      { tex: String.raw`\Delta y_M`, key: "rollers_bob", unit: "m" },
      { tex: "r", key: "rollers_r" },
      { tex: "w_1", key: "rollers_w1" },
      { tex: "w", key: "rollers_w", unit: "m" },
    ],
  },
});
