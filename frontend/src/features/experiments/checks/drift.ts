import { exhibitChecks } from "../check-types";
import cases from "./drift.json";

export const CHECKS = exhibitChecks(cases, {
  four: {
    tex: String.raw`b_1 = 1 - \frac{2}{16} = \frac{14}{16}`,
    symbols: [{ tex: "b_1", key: "drift_b1", unit: "%" }],
  },
  spread: {
    tex: String.raw`\sigma^2 = x_0\,(1 - x_0)\left[1 - \left(1 - \frac{1}{2N}\right)^{g}\right]`,
    symbols: [
      { tex: String.raw`\sigma^2`, key: "drift_sigma2" },
      { tex: "x_0", key: "drift_x0" },
      { tex: "N", key: "drift_N" },
      { tex: "g", key: "drift_g" },
    ],
  },
  buri: {
    tex: String.raw`B_{19} = 107 - 30 - 28 \approx 107\,b_{19}`,
    symbols: [
      { tex: "B_{19}", key: "drift_B19" },
      { tex: "b_{19}", key: "drift_b19" },
    ],
  },
  fifth: {
    tex: String.raw`P = x_0 = \frac{4}{20}`,
    symbols: [
      { tex: "P", key: "drift_P", unit: "%" },
      { tex: "x_0", key: "drift_x0" },
    ],
  },
  newcomer: {
    tex: String.raw`T = 4N = 4 \cdot 50`,
    symbols: [
      { tex: "T", key: "drift_T" },
      { tex: "N", key: "drift_N" },
    ],
  },
  half: {
    tex: String.raw`T = -\frac{4N\,(1 - x_0)\,\ln(1 - x_0)}{x_0} = 64\,\ln 2`,
    symbols: [
      { tex: "T", key: "drift_T" },
      { tex: "N", key: "drift_N" },
      { tex: "x_0", key: "drift_x0" },
    ],
  },
});
