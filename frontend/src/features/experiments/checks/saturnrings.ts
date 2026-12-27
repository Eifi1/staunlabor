import { exhibitChecks } from "../check-types";
import cases from "./saturnrings.json";

const V = { tex: "v", key: "saturnrings_v", unit: "km/s" };
const GM = { tex: "GM", key: "saturnrings_gm", unit: "km³/s²" };
const R = { tex: "r", key: "saturnrings_r", unit: "km" };
const H = { tex: "H", key: "saturnrings_thick", unit: "m" };
const OUT = { tex: String.raw`r_\mathrm{a}`, key: "saturnrings_out", unit: "km" };
const SPEED = { tex: String.raw`v = \sqrt{\frac{GM}{r}}`, symbols: [V, GM, R] };

export const CHECKS = exhibitChecks(cases, {
  measured: SPEED,
  inner: SPEED,
  daphnis: {
    tex: String.raw`T = 2\pi\sqrt{\frac{r^3}{GM}}`,
    symbols: [{ tex: "T", key: "saturnrings_round", unit: "s" }, R, GM],
  },
  disc: {
    tex: String.raw`v_\mathrm{a} = \sqrt{\frac{GM}{r_\mathrm{m}}}\;\frac{r_\mathrm{a}}{r_\mathrm{m}}`,
    symbols: [
      { tex: String.raw`v_\mathrm{a}`, key: "saturnrings_edge", unit: "km/s" },
      GM,
      { tex: String.raw`r_\mathrm{m}`, key: "saturnrings_middle", unit: "km" },
      OUT,
    ],
  },
  bob: {
    tex: String.raw`w = v\,\frac{H/2}{r}`,
    symbols: [{ tex: "w", key: "saturnrings_w", unit: "mm/s" }, V, H, R],
  },
  paper: {
    tex: String.raw`W = 2\,r_\mathrm{a}\,\frac{p}{H}`,
    symbols: [
      { tex: "W", key: "saturnrings_wide", unit: "km" },
      OUT,
      { tex: "p", key: "saturnrings_sheet", unit: "mm" },
      H,
    ],
  },
});
