import { exhibitChecks } from "../check-types";
import cases from "./tyrepressure.json";

const PATCH = [
  { tex: "A", key: "tyrepressure_A", unit: "m²" },
  { tex: "m", key: "tyrepressure_m", unit: "kg" },
  { tex: "g", key: "tyrepressure_g", unit: "m/s²" },
];
const PRESSURE = { tex: "p", key: "tyrepressure_p", unit: "Pa" };

export const CHECKS = exhibitChecks(cases, {
  inch: {
    tex: String.raw`A = \frac{F}{p}`,
    symbols: [PATCH[0], { tex: "F", key: "tyrepressure_F", unit: "N" }, PRESSURE],
  },
  light: { tex: String.raw`A = \frac{m\,g}{2\,p}`, symbols: [...PATCH, PRESSURE] },
  print: { tex: String.raw`A = \frac{m\,g}{2\,p}`, symbols: [...PATCH, PRESSURE] },
  summer: { tex: String.raw`A = \frac{m\,g}{4\,p}`, symbols: [...PATCH, PRESSURE] },
  postcard: {
    tex: String.raw`m = \frac{4\,p\,a\,b}{g}`,
    symbols: [
      PATCH[1],
      PRESSURE,
      { tex: "a", key: "tyrepressure_a", unit: "m" },
      { tex: "b", key: "tyrepressure_b", unit: "m" },
      PATCH[2],
    ],
  },
});
