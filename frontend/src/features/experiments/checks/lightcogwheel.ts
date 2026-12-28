import { exhibitChecks } from "../check-types";
import cases from "./lightcogwheel.json";

const LIGHT = { tex: "c", key: "lightcogwheel_c", unit: "km/s" };
const WAY = { tex: "d", key: "lightcogwheel_d", unit: "km" };
const TEETH = { tex: "N", key: "lightcogwheel_N" };
const TURNS = { tex: "f", key: "lightcogwheel_f", unit: "1/s" };
const FIRST = { tex: String.raw`f = \frac{c}{4\,N\,d}`, symbols: [TURNS, LIGHT, TEETH, WAY] };

export const CHECKS = exhibitChecks(cases, {
  product: { tex: String.raw`c = 4\,N\,d\,f`, symbols: [LIGHT, TEETH, WAY, TURNS] },
  error: {
    tex: String.raw`e = \frac{4\,N\,d\,f}{c} - 1`,
    symbols: [{ tex: "e", key: "lightcogwheel_e" }, TEETH, WAY, TURNS, LIGHT],
  },
  first: FIRST,
  marseille: FIRST,
  travel: {
    tex: String.raw`t = \frac{2\,d}{c}`,
    symbols: [{ tex: "t", key: "lightcogwheel_t", unit: "s" }, WAY, LIGHT],
  },
  counted: {
    tex: String.raw`B = \bigl|\,1 - (w \bmod 2)\,\bigr|`,
    symbols: [
      { tex: "B", key: "lightcogwheel_B" },
      { tex: "w", key: "lightcogwheel_w" },
    ],
  },
});
