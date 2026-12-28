import { exhibitChecks } from "../check-types";
import cases from "./standbypower.json";

const ENERGY = { tex: "E", key: "standbypower_E", unit: "J" };
const DRAWN = [
  ENERGY,
  { tex: "n", key: "standbypower_n" },
  { tex: "P", key: "standbypower_P", unit: "W" },
  { tex: "t", key: "standbypower_t", unit: "s" },
];
const KEPT_UP = { tex: String.raw`E = n\,P\,t`, symbols: DRAWN };
const WATER = [
  { tex: "m", key: "standbypower_m", unit: "kg" },
  { tex: "c", key: "standbypower_c", unit: "J/(kg·K)" },
  { tex: String.raw`\Delta T`, key: "standbypower_dT", unit: "K" },
];

export const CHECKS = exhibitChecks(cases, {
  watt: KEPT_UP,
  recorder: KEPT_UP,
  california: KEPT_UP,
  litre: { tex: String.raw`E = m\,c\,\Delta T`, symbols: [ENERGY, ...WATER] },
  shower: { tex: String.raw`E = m\,c\,\Delta T`, symbols: [ENERGY, ...WATER] },
  cup: { tex: String.raw`m = \frac{P\,t}{c\,\Delta T}`, symbols: [...WATER, ...DRAWN.slice(2)] },
});
