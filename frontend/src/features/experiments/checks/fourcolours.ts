import { exhibitChecks } from "../check-types";
import cases from "./fourcolours.json";

export const CHECKS = exhibitChecks(cases, {
  ring: {
    tex: String.raw`P(4) = 4\left((4-2)^5 - (4-2)\right) = 120`,
    symbols: [{ tex: "P(k)", key: "fourcolours_P" }],
  },
  twelve: {
    tex: String.raw`P(4) = 240`,
    symbols: [
      { tex: "P(k)", key: "fourcolours_P" },
      { tex: "k", key: "fourcolours_k" },
    ],
  },
  edges: {
    tex: String.raw`e = 3n - 6 = 3 \cdot 12 - 6 = 30`,
    symbols: [
      { tex: "e", key: "fourcolours_e" },
      { tex: "n", key: "fourcolours_n" },
    ],
  },
  schwyz: {
    tex: String.raw`\chi = 3 + 1 = 4`,
    symbols: [{ tex: String.raw`\chi`, key: "fourcolours_chi" }],
  },
  bern: {
    tex: String.raw`d_\mathrm{BE} = 3 + 3 + 4 + 1 = 11`,
    symbols: [{ tex: String.raw`d_\mathrm{BE}`, key: "fourcolours_dB" }],
  },
  peeled: {
    tex: String.raw`F \le d + 1 = 3 + 1 = 4`,
    symbols: [
      { tex: "F", key: "fourcolours_F" },
      { tex: "d", key: "fourcolours_d" },
    ],
  },
});
