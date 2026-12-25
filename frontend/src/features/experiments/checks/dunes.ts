import { exhibitChecks } from "../check-types";
import cases from "./dunes.json";

const C = { tex: "c", key: "dunes_c", unit: "m/a" };
const Q = { tex: "Q", key: "dunes_Q", unit: "m²/a" };
const H0 = { tex: "H_0", key: "dunes_H0", unit: "m" };
const H = { tex: "H", key: "dunes_H", unit: "m" };
const L = { tex: "L", key: "dunes_L", unit: "m" };
const SPEED = { tex: String.raw`c = \frac{Q}{H_0 + H}`, symbols: [C, Q, H0, H] };

export const CHECKS = exhibitChecks(cases, {
  finkel: SPEED,
  hastenrath: SPEED,
  face: {
    tex: String.raw`\tan\alpha = \frac{H}{B}`,
    symbols: [{ tex: String.raw`\alpha`, key: "dunes_alpha", unit: "°" }, H, { tex: "B", key: "dunes_B", unit: "m" }],
  },
  turnover: {
    tex: String.raw`T = \frac{L}{c} = \frac{L\,(H_0 + H)}{Q}`,
    symbols: [{ tex: "T", key: "dunes_T", unit: "a" }, L, C, H0, H, Q],
  },
  catch: {
    tex: String.raw`t = \frac{A}{c_1 - c_2}`,
    symbols: [
      { tex: "t", key: "dunes_t", unit: "a" },
      { tex: "A", key: "dunes_A", unit: "m" },
      { tex: "c_1", key: "dunes_c1", unit: "m/a" },
      { tex: "c_2", key: "dunes_c2", unit: "m/a" },
    ],
  },
  volumes: {
    tex: String.raw`r = \left(\frac{W_1}{W_2}\right)^3`,
    symbols: [
      { tex: "r", key: "dunes_r" },
      { tex: "W_1", key: "dunes_W1", unit: "m" },
      { tex: "W_2", key: "dunes_W2", unit: "m" },
    ],
  },
});
