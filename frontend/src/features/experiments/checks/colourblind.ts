import { exhibitChecks } from "../check-types";
import cases from "./colourblind.json";

const STORED = { tex: "n", key: "colourblind_n" };
const KINDS = [
  { tex: "p", key: "colourblind_p" },
  { tex: "q", key: "colourblind_q" },
];

export const CHECKS = exhibitChecks(cases, {
  red_no_l: {
    tex: String.raw`n = 255 \cdot R'^{\,1/2.2} = 96`,
    symbols: [STORED, { tex: "R'", key: "colourblind_R" }],
  },
  red_no_m: {
    tex: String.raw`n = 255 \cdot R'^{\,1/2.2} = 148`,
    symbols: [STORED, { tex: "R'", key: "colourblind_R" }],
  },
  green_no_m: {
    tex: String.raw`n = 255 \cdot R'^{\,1/2.2} = 217`,
    symbols: [STORED, { tex: "R'", key: "colourblind_R" }],
  },
  women: {
    tex: String.raw`w = p^2 + q^2`,
    symbols: [{ tex: "w", key: "colourblind_w" }, ...KINDS],
  },
  carriers: {
    tex: String.raw`t = 2\,(p + q)\,(1 - p - q)`,
    symbols: [{ tex: "t", key: "colourblind_t" }, ...KINDS],
  },
  both: {
    tex: String.raw`b = (p + q)^2`,
    symbols: [{ tex: "b", key: "colourblind_b" }, ...KINDS],
  },
});
