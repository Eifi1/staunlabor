import { exhibitChecks } from "../check-types";
import cases from "./flush.json";

export const CHECKS = exhibitChecks(cases, {
  valve: {
    tex: String.raw`\max_t\, y(t; D) = d`,
    symbols: [
      { tex: "y", key: "flush_y", unit: "m" },
      { tex: "t", key: "flush_t", unit: "s" },
      { tex: "D", key: "flush_D", unit: "m" },
      { tex: "d", key: "flush_d", unit: "m" },
    ],
  },
  rule: {
    tex: String.raw`q_r = r\,\frac{\pi d^2}{4}`,
    symbols: [
      { tex: "q_r", key: "flush_qr", unit: "l/s" },
      { tex: "r", key: "flush_r", unit: "l/(s·cm²)" },
      { tex: "d", key: "flush_d", unit: "cm" },
    ],
  },
  peak: {
    tex: String.raw`a = \frac{\pi d^2}{4}\,\sqrt{\frac{2\,g\,(y + H)}{\zeta}}`,
    symbols: [
      { tex: "a", key: "flush_a", unit: "m³/s" },
      { tex: "d", key: "flush_d", unit: "m" },
      { tex: "g", key: "flush_g", unit: "m/s²" },
      { tex: "y", key: "flush_y", unit: "m" },
      { tex: "H", key: "flush_H", unit: "m" },
      { tex: String.raw`\zeta`, key: "flush_zeta" },
    ],
  },
  spill: {
    tex: String.raw`y = \frac{3}{2}\left(\frac{a}{\sqrt{g}\;d}\right)^{2/3}`,
    symbols: [
      { tex: "y", key: "flush_y", unit: "m" },
      { tex: "a", key: "flush_a", unit: "m³/s" },
      { tex: "g", key: "flush_g", unit: "m/s²" },
      { tex: "d", key: "flush_d", unit: "m" },
    ],
  },
  closing: {
    tex: String.raw`t = \frac{b\,A}{(1 - s)\,w_0}\,\ln\frac{b}{m}`,
    symbols: [
      { tex: "t", key: "flush_t_last", unit: "s" },
      { tex: "b", key: "flush_b", unit: "m" },
      { tex: "A", key: "flush_A", unit: "m²" },
      { tex: "s", key: "flush_s" },
      { tex: "w_0", key: "flush_w0", unit: "m³/s" },
      { tex: "m", key: "flush_m", unit: "m" },
    ],
  },
});
