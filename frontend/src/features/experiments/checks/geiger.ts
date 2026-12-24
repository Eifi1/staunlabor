import { exhibitChecks } from "../check-types";
import cases from "./geiger.json";

export const CHECKS = exhibitChecks(cases, {
  none: {
    tex: String.raw`K_0 = 2608 \cdot e^{-3.87}`,
    symbols: [{ tex: "K_0", key: "geiger_K0" }],
  },
  scatter: {
    tex: String.raw`F = \frac{\sigma^2}{x} = 1`,
    symbols: [
      { tex: "F", key: "geiger_F" },
      { tex: String.raw`\sigma^2`, key: "geiger_sigma2" },
      { tex: "x", key: "geiger_x" },
    ],
  },
  short: {
    tex: String.raw`A = 1 - e^{-1/2}`,
    symbols: [{ tex: "A", key: "geiger_A" }],
  },
  minute: {
    tex: String.raw`\sigma = \sqrt{120}`,
    symbols: [{ tex: String.raw`\sigma`, key: "geiger_sigma" }],
  },
  dead: {
    tex: String.raw`T = \frac{1}{r} + \tau`,
    symbols: [
      { tex: "T", key: "geiger_T", unit: "s" },
      { tex: "r", key: "geiger_r", unit: "1/s" },
      { tex: String.raw`\tau`, key: "geiger_tau", unit: "s" },
    ],
  },
  percent: {
    tex: String.raw`t = \frac{1}{0.01^2\,r}`,
    symbols: [
      { tex: "t", key: "geiger_tN", unit: "s" },
      { tex: "r", key: "geiger_r", unit: "1/s" },
    ],
  },
});
