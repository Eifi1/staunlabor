import { exhibitChecks } from "../check-types";
import cases from "./mercury.json";

export const CHECKS = exhibitChecks(cases, {
  day: {
    tex: String.raw`D = \frac{T}{|n - 1|} = \frac{87.969\ \text{d}}{1.5 - 1}`,
    symbols: [
      { tex: "D", key: "mercury_D", unit: "d" },
      { tex: "T", key: "mercury_T", unit: "d" },
      { tex: "n", key: "mercury_n" },
    ],
  },
  venus: {
    tex: String.raw`D = \frac{T}{|n - 1|} = \frac{224.701\ \text{d}}{0.9246 + 1}`,
    symbols: [
      { tex: "D", key: "mercury_D", unit: "d" },
      { tex: "T", key: "mercury_T", unit: "d" },
      { tex: "n", key: "mercury_n" },
    ],
  },
  still: {
    tex: String.raw`r = \sqrt{\frac{a\,b}{n}}\,, \qquad b = a\,\sqrt{1 - e^2}`,
    symbols: [
      { tex: "r", key: "mercury_r", unit: "km" },
      { tex: "a", key: "mercury_a", unit: "km" },
      { tex: "b", key: "mercury_b", unit: "km" },
      { tex: "n", key: "mercury_n" },
      { tex: "e", key: "mercury_e" },
    ],
  },
  width: {
    tex: String.raw`\delta = 2\arcsin\frac{R}{a\,(1 - e)}`,
    symbols: [
      { tex: String.raw`\delta`, key: "mercury_delta", unit: "°" },
      { tex: "R", key: "mercury_R", unit: "km" },
      { tex: "a", key: "mercury_a", unit: "km" },
      { tex: "e", key: "mercury_e" },
    ],
  },
  swing: {
    tex: String.raw`\alpha = \max\left(\nu - 360^\circ\,\frac{t}{T}\right)`,
    symbols: [
      { tex: String.raw`\alpha`, key: "mercury_alpha", unit: "°" },
      { tex: String.raw`\nu`, key: "mercury_nu", unit: "°" },
      { tex: "t", key: "mercury_t", unit: "d" },
      { tex: "T", key: "mercury_T", unit: "d" },
    ],
  },
  back: {
    tex: String.raw`\beta = 2\left(\nu_s - 360^\circ \cdot n\,\frac{t_s}{T}\right)`,
    symbols: [
      { tex: String.raw`\beta`, key: "mercury_beta", unit: "°" },
      { tex: String.raw`\nu_s`, key: "mercury_nus", unit: "°" },
      { tex: "n", key: "mercury_n" },
      { tex: "t_s", key: "mercury_ts", unit: "d" },
      { tex: "T", key: "mercury_T", unit: "d" },
    ],
  },
});
