import { exhibitChecks } from "../check-types";
import cases from "./qrcode.json";

export const CHECKS = exhibitChecks(cases, {
  low: {
    tex: String.raw`t = \frac{d - p}{2} = \frac{10 - 2}{2} = 4`,
    symbols: [
      { tex: "t", key: "qrcode_t" },
      { tex: "d", key: "qrcode_d" },
      { tex: "p", key: "qrcode_p" },
    ],
  },
  quarter: {
    tex: String.raw`\frac{t}{n} = \frac{50}{200} = \frac{11}{44} = 25\,\%`,
    symbols: [
      { tex: "t", key: "qrcode_t" },
      { tex: "n", key: "qrcode_n" },
    ],
  },
  modules: {
    tex: String.raw`\begin{aligned} D &= A^2 - B - C \\ &= 25^2 - 235 - 31 = 359 \end{aligned}`,
    symbols: [
      { tex: "A", key: "qrcode_A" },
      { tex: "B", key: "qrcode_B" },
      { tex: "C", key: "qrcode_C" },
      { tex: "D", key: "qrcode_D" },
    ],
  },
  thirty: {
    tex: String.raw`\frac{t}{n} = \frac{14}{44} = 31.8\,\% \approx 30\,\%`,
    symbols: [
      { tex: "t", key: "qrcode_t" },
      { tex: "n", key: "qrcode_n" },
    ],
  },
  told: {
    tex: String.raw`\frac{e}{n} = \frac{d - p}{n} = \frac{28 - 3}{44} = 56.8\,\%`,
    symbols: [
      { tex: "e", key: "qrcode_e" },
      { tex: "d", key: "qrcode_d" },
      { tex: "p", key: "qrcode_p" },
      { tex: "n", key: "qrcode_n" },
    ],
  },
  two_points: {
    tex: String.raw`b = \frac{y_5 - y_2}{5 - 2} = \frac{24 - 12}{3} = 4`,
    symbols: [
      { tex: "b", key: "qrcode_b" },
      { tex: "y_x", key: "qrcode_yx" },
    ],
  },
});
