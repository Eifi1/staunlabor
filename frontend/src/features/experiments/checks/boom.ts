import { exhibitChecks } from "../check-types";
import cases from "./boom.json";

export const CHECKS = exhibitChecks(cases, {
  angle: {
    tex: String.raw`\mu = \arcsin\frac{1}{M} = \arcsin\frac{1}{2.92}`,
    symbols: [
      { tex: String.raw`\mu`, key: "boom_mu", unit: "°" },
      { tex: "M", key: "boom_M" },
    ],
  },
  cutoff: {
    tex: String.raw`M_c = \frac{c(0)}{c(H)} = \sqrt{\frac{288.15}{216.65}}`,
    symbols: [
      { tex: "M_c", key: "boom_Mc" },
      { tex: "c(0)", key: "boom_c0", unit: "m/s" },
      { tex: "c(H)", key: "boom_cH", unit: "m/s" },
    ],
  },
  carpet: {
    tex: String.raw`W = 2q \int_0^H \frac{\mathrm{d}z}{\sqrt{\dfrac{1}{c(z)^2} - \dfrac{1}{c(0)^2}}}`,
    symbols: [
      { tex: "W", key: "boom_W", unit: "m" },
      { tex: "q", key: "boom_q", unit: "s/m" },
      { tex: "c(z)", key: "boom_c", unit: "m/s" },
      { tex: "c(0)", key: "boom_c0", unit: "m/s" },
      { tex: "z", key: "boom_z", unit: "m" },
      { tex: "H", key: "boom_H", unit: "m" },
    ],
  },
  rule: {
    tex: String.raw`W = \frac{1.609\ \text{km}}{304.8\ \text{m}}\,H`,
    symbols: [
      { tex: "W", key: "boom_W", unit: "km" },
      { tex: "H", key: "boom_H", unit: "m" },
    ],
  },
  even: {
    tex: String.raw`t = \frac{H \sqrt{M^2 - 1}}{M\,c}`,
    symbols: [
      { tex: "t", key: "boom_t", unit: "s" },
      { tex: "H", key: "boom_H", unit: "m" },
      { tex: "M", key: "boom_M" },
      { tex: "c", key: "boom_c", unit: "m/s" },
    ],
  },
  standard: {
    tex: String.raw`t = \int_0^H \sqrt{\frac{1}{c(z)^2} - \frac{1}{v^2}}\;\mathrm{d}z`,
    symbols: [
      { tex: "t", key: "boom_t", unit: "s" },
      { tex: "H", key: "boom_H", unit: "m" },
      { tex: "c(z)", key: "boom_c", unit: "m/s" },
      { tex: "v", key: "boom_v", unit: "m/s" },
      { tex: "z", key: "boom_z", unit: "m" },
    ],
  },
});
