import { exhibitChecks } from "../check-types";
import cases from "./tanker.json";

const BEAT = {
  tex: String.raw`f = \frac{\sqrt{g\,h}}{2\,l}`,
  symbols: [
    { tex: "f", key: "tanker_f", unit: "Hz" },
    { tex: "g", key: "tanker_g", unit: "m/s²" },
    { tex: "h", key: "tanker_h", unit: "m" },
    { tex: "l", key: "tanker_l", unit: "m" },
  ],
};
const MOVED = { tex: "B", key: "tanker_B", unit: "t·m" };

export const CHECKS = exhibitChecks(cases, {
  low: BEAT,
  middle: BEAT,
  high: BEAT,
  full: {
    tex: String.raw`B = 0`,
    symbols: [MOVED],
  },
  balance: {
    tex: String.raw`F = m\,a`,
    symbols: [
      { tex: "F", key: "tanker_F", unit: "kN" },
      { tex: "m", key: "tanker_m", unit: "t" },
      { tex: "a", key: "tanker_a", unit: "m/s²" },
    ],
  },
  swap: {
    tex: String.raw`B_{30} = B_{70}`,
    symbols: [
      { ...MOVED, tex: "B_{30}", key: "tanker_B30" },
      { ...MOVED, tex: "B_{70}", key: "tanker_B70" },
    ],
  },
});
