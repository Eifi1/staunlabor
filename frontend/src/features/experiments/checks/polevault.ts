import { exhibitChecks } from "../check-types";
import cases from "./polevault.json";

const HEIGHT = { tex: "H", key: "polevault_H", unit: "m" };
const SPEED = { tex: "v", key: "polevault_v", unit: "m/s" };
const SLOPE = { tex: "m", key: "polevault_m", unit: "s" };
const OFFSET = { tex: "c", key: "polevault_c", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  run: {
    tex: String.raw`H = \frac{v^2}{2\,g}`,
    symbols: [HEIGHT, SPEED, { tex: "g", key: "polevault_g", unit: "m/s²" }],
  },
  takeoff: {
    tex: String.raw`E_2 = m\,v + c`,
    symbols: [{ tex: "E_2", key: "polevault_E2", unit: "m" }, SLOPE, SPEED, OFFSET],
  },
  chord: {
    tex: String.raw`s = \sigma\,L`,
    symbols: [
      { tex: "s", key: "polevault_s", unit: "m" },
      { tex: String.raw`\sigma`, key: "polevault_sigma" },
      { tex: "L", key: "polevault_L", unit: "m" },
    ],
  },
  arms: {
    tex: String.raw`W - Q = m\,v + c`,
    symbols: [
      { tex: "W", key: "polevault_W", unit: "m" },
      { tex: "Q", key: "polevault_Q", unit: "m" },
      SLOPE,
      SPEED,
      OFFSET,
    ],
  },
  peak: {
    tex: String.raw`H = m\,v + c`,
    symbols: [HEIGHT, SLOPE, SPEED, OFFSET],
  },
  bent: {
    tex: String.raw`\frac{P}{P_E} = \Bigl(\frac{2\,K(k)}{\pi}\Bigr)^2`,
    symbols: [
      { tex: "P", key: "polevault_P", unit: "N" },
      { tex: "P_E", key: "polevault_PE", unit: "N" },
      { tex: "K", key: "polevault_K" },
      { tex: "k", key: "polevault_k" },
    ],
  },
});
