import { exhibitChecks } from "../check-types";
import cases from "./airbag.json";

export const CHECKS = exhibitChecks(cases, {
  foot: {
    tex: String.raw`a = \frac{v^2}{2\,s}`,
    symbols: [
      { tex: "a", key: "airbag_a", unit: "m/s²" },
      { tex: "v", key: "airbag_v", unit: "m/s" },
      { tex: "s", key: "airbag_s", unit: "m" },
    ],
  },
  stretch: {
    tex: String.raw`a_p = \frac{v^2}{2\,(s + p)}`,
    symbols: [
      { tex: "a_p", key: "airbag_ap", unit: "m/s²" },
      { tex: "v", key: "airbag_v", unit: "m/s" },
      { tex: "s", key: "airbag_s", unit: "m" },
      { tex: "p", key: "airbag_p", unit: "m" },
    ],
  },
  unbelted: {
    tex: String.raw`a_p = \frac{v^2}{2\,p}`,
    symbols: [
      { tex: "a_p", key: "airbag_ap", unit: "m/s²" },
      { tex: "v", key: "airbag_v", unit: "m/s" },
      { tex: "p", key: "airbag_p", unit: "m" },
    ],
  },
  fall: {
    tex: String.raw`h = \frac{v^2}{2\,g}`,
    symbols: [
      { tex: "h", key: "airbag_h", unit: "m" },
      { tex: "v", key: "airbag_v", unit: "m/s" },
      { tex: "g", key: "airbag_g", unit: "m/s²" },
    ],
  },
  slack: {
    tex: String.raw`w = s + d + p - 2\sqrt{d\,s}`,
    symbols: [
      { tex: "w", key: "airbag_w", unit: "m" },
      { tex: "s", key: "airbag_s", unit: "m" },
      { tex: "d", key: "airbag_d", unit: "m" },
      { tex: "p", key: "airbag_p", unit: "m" },
    ],
  },
  early: {
    tex: String.raw`a_p = \frac{u^2}{2\,p} + a, \qquad u = v\,\sqrt{\frac{d}{s}}`,
    symbols: [
      { tex: "a_p", key: "airbag_ap", unit: "m/s²" },
      { tex: "u", key: "airbag_u", unit: "m/s" },
      { tex: "p", key: "airbag_p", unit: "m" },
      { tex: "a", key: "airbag_a", unit: "m/s²" },
      { tex: "v", key: "airbag_v", unit: "m/s" },
      { tex: "d", key: "airbag_d", unit: "m" },
      { tex: "s", key: "airbag_s", unit: "m" },
    ],
  },
});
