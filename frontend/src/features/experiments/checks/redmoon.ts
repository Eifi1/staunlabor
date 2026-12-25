import { exhibitChecks } from "../check-types";
import cases from "./redmoon.json";

export const CHECKS = exhibitChecks(cases, {
  bend: {
    tex: String.raw`\begin{aligned} \delta &= (n_0 - 1)\sqrt{\frac{2\pi R}{H}} \\ &= 2.8\cdot10^{-4}\sqrt{\frac{2\pi\cdot 6377}{8}} \end{aligned}`,
    symbols: [
      { tex: String.raw`\delta`, key: "redmoon_delta", unit: "°" },
      { tex: "n_0", key: "redmoon_n0" },
      { tex: "R", key: "redmoon_R", unit: "km" },
      { tex: "H", key: "redmoon_H", unit: "km" },
    ],
  },
  horizon: {
    tex: String.raw`m = 2 \cdot 38`,
    symbols: [{ tex: "m", key: "redmoon_m" }],
  },
  height: {
    tex: String.raw`a(h) = e - s, \qquad e = 0.5^\circ`,
    symbols: [
      { tex: "a(h)", key: "redmoon_a", unit: "°" },
      { tex: "h", key: "redmoon_h", unit: "km" },
      { tex: "e", key: "redmoon_e", unit: "°" },
      { tex: "s", key: "redmoon_s", unit: "°" },
    ],
  },
  red: {
    tex: String.raw`M = -2.5\,\log_{10}\frac{E}{E_0}`,
    symbols: [
      { tex: "M", key: "redmoon_M", unit: "mag" },
      { tex: "E", key: "redmoon_E" },
      { tex: "E_0", key: "redmoon_E0" },
    ],
  },
  airless: {
    tex: String.raw`\frac{E}{E_0} = 0`,
    symbols: [
      { tex: "E", key: "redmoon_E" },
      { tex: "E_0", key: "redmoon_E0" },
    ],
  },
  deep: {
    tex: String.raw`\begin{aligned} \delta &= \frac{R}{D} + \frac{R}{D_s} = 0.016617 \\ m &= \frac{\delta}{n_0 - 1} = \frac{0.016617}{2.8\cdot10^{-4}} \end{aligned}`,
    symbols: [
      { tex: "m", key: "redmoon_m" },
      { tex: String.raw`\delta`, key: "redmoon_delta", unit: "rad" },
      { tex: "n_0", key: "redmoon_n0" },
      { tex: "R", key: "redmoon_R", unit: "km" },
      { tex: "D", key: "redmoon_D", unit: "km" },
      { tex: "D_s", key: "redmoon_Ds", unit: "km" },
    ],
  },
});
