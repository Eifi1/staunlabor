import { exhibitChecks } from "../check-types";
import cases from "./sodium.json";

export const CHECKS = exhibitChecks(cases, {
  red_grey: {
    tex: String.raw`\begin{gathered} R(\lambda) = 0.086 \\[0.4em] {} + \frac{\lambda - 585}{5} \cdot 0.023 \end{gathered}`,
    symbols: [
      { tex: "R", key: "sodium_R" },
      { tex: String.raw`\lambda`, key: "sodium_mean", unit: "nm" },
    ],
  },
  no_colour: {
    tex: String.raw`\begin{gathered} a^* = b^* = 0 \quad \text{if} \\[0.4em] \tfrac{X}{X_n} = \tfrac{Y}{Y_n} = \tfrac{Z}{Z_n} \end{gathered}`,
    symbols: [
      { tex: "a^*", key: "sodium_a" },
      { tex: "b^*", key: "sodium_b" },
      { tex: "X, Y, Z", key: "sodium_XYZ" },
      { tex: "X_n, Y_n, Z_n", key: "sodium_XYZn" },
    ],
  },
  twin_yellow: {
    tex: String.raw`x = \frac{\bar x}{\bar x + \bar y + \bar z}`,
    symbols: [
      { tex: "x", key: "sodium_x" },
      { tex: String.raw`\bar x, \bar y, \bar z`, key: "sodium_sens" },
    ],
  },
  red_by_day: {
    tex: String.raw`L^* = 116\,\sqrt[3]{Y} - 16`,
    symbols: [
      { tex: "L^*", key: "sodium_L" },
      { tex: "Y", key: "sodium_Y" },
    ],
  },
  daylight: {
    tex: String.raw`x = \frac{X_n}{X_n + Y_n + Z_n}`,
    symbols: [
      { tex: "x", key: "sodium_x" },
      { tex: "X_n, Y_n, Z_n", key: "sodium_XYZn" },
    ],
  },
  white_led: {
    tex: String.raw`x = \frac{X_n}{X_n + Y_n + Z_n}`,
    symbols: [
      { tex: "x", key: "sodium_x" },
      { tex: "X_n, Y_n, Z_n", key: "sodium_XYZn" },
    ],
  },
});
