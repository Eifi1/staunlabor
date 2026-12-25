import { exhibitChecks } from "../check-types";
import cases from "./pulleys.json";

export const CHECKS = exhibitChecks(cases, {
  golden_rule: {
    tex: String.raw`E = \frac{m\,g}{n} \cdot n\,h = m\,g\,h`,
    symbols: [
      { tex: "E", key: "pulleys_E", unit: "J" },
      { tex: "m", key: "pulleys_m", unit: "kg" },
      { tex: "g", key: "pulleys_g", unit: "m/s²" },
      { tex: "n", key: "pulleys_n" },
      { tex: "h", key: "pulleys_h", unit: "m" },
    ],
  },
  six_hundred: {
    tex: String.raw`T = \frac{W}{n} = \frac{600\ \text{lbf}}{6}`,
    symbols: [
      { tex: "T", key: "pulleys_T", unit: "N" },
      { tex: "W", key: "pulleys_W", unit: "N" },
      { tex: "n", key: "pulleys_n" },
    ],
  },
  hook: {
    tex: String.raw`F_D = W + T = W + \frac{W}{4}`,
    symbols: [
      { tex: "F_D", key: "pulleys_FD", unit: "N" },
      { tex: "W", key: "pulleys_W", unit: "N" },
      { tex: "T", key: "pulleys_T", unit: "N" },
    ],
  },
  plain: {
    tex: String.raw`\eta = \frac{K^n - 1}{K^n\,n\,(K - 1)}, \qquad n = 6`,
    symbols: [
      { tex: String.raw`\eta`, key: "pulleys_eta" },
      { tex: "K", key: "pulleys_K" },
      { tex: "n", key: "pulleys_n" },
    ],
  },
  lifting: {
    tex: String.raw`\frac{W}{T} = \frac{1}{K} + \frac{1}{K^2} + \dots + \frac{1}{K^{10}}`,
    symbols: [
      { tex: "W", key: "pulleys_W", unit: "N" },
      { tex: "T", key: "pulleys_T", unit: "N" },
      { tex: "K", key: "pulleys_K" },
    ],
  },
  lowering: {
    tex: String.raw`\frac{W}{T_\downarrow} = K + K^2 + \dots + K^{10}`,
    symbols: [
      { tex: "W", key: "pulleys_W", unit: "N" },
      { tex: String.raw`T_\downarrow`, key: "pulleys_Tdown", unit: "N" },
      { tex: "K", key: "pulleys_K" },
    ],
  },
});
