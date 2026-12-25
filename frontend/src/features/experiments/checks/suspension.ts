import { exhibitChecks } from "../check-types";
import cases from "./suspension.json";

export const CHECKS = exhibitChecks(cases, {
  length: {
    tex: String.raw`s = 2a\,\sinh\frac{L}{2a}`,
    symbols: [
      { tex: "s", key: "suspension_s", unit: "m" },
      { tex: "a", key: "suspension_a", unit: "m" },
      { tex: "L", key: "suspension_L", unit: "m" },
    ],
  },
  hook: {
    tex: String.raw`T = q\,a\,\cosh\frac{L}{2a}`,
    symbols: [
      { tex: "T", key: "suspension_T", unit: "N" },
      { tex: "q", key: "suspension_q_rope", unit: "N/m" },
      { tex: "a", key: "suspension_a", unit: "m" },
      { tex: "L", key: "suspension_L", unit: "m" },
    ],
  },
  halfway: {
    tex: String.raw`\frac{y(L/4)}{f} = \left(\frac{1}{2}\right)^2`,
    symbols: [
      { tex: "y(L/4)", key: "suspension_y_half", unit: "m" },
      { tex: "f", key: "suspension_f", unit: "m" },
      { tex: "L", key: "suspension_L", unit: "m" },
    ],
  },
  gate: {
    tex: String.raw`H = \frac{p\,L^2}{8f}`,
    symbols: [
      { tex: "H", key: "suspension_H", unit: "MN" },
      { tex: "p", key: "suspension_p", unit: "MN/m" },
      { tex: "L", key: "suspension_L", unit: "m" },
      { tex: "f", key: "suspension_f", unit: "m" },
    ],
  },
  heavy: {
    tex: String.raw`H\,y'' = g_\text{s}\,\sqrt{1 + y'^2} + p`,
    symbols: [
      { tex: "H", key: "suspension_H", unit: "MN" },
      { tex: "y'", key: "suspension_slope" },
      { tex: "y''", key: "suspension_bend", unit: "1/m" },
      { tex: String.raw`g_\text{s}`, key: "suspension_rope", unit: "MN/m" },
      { tex: "p", key: "suspension_p", unit: "MN/m" },
    ],
  },
  flat: {
    tex: String.raw`\frac{T}{W} = \sqrt{\left(\frac{L}{8f}\right)^2 + \frac{1}{4}}`,
    symbols: [
      { tex: "T", key: "suspension_T", unit: "N" },
      { tex: "W", key: "suspension_W", unit: "N" },
      { tex: "L", key: "suspension_L", unit: "m" },
      { tex: "f", key: "suspension_f", unit: "m" },
    ],
  },
});
