import { exhibitChecks } from "../check-types";
import cases from "./randomplayer.json";

const COLUMN = { tex: "s", key: "randomplayer_s" };

export const CHECKS = exhibitChecks(cases, {
  bonus: {
    tex: String.raw`U = \tfrac{6}{10} + \sqrt2\,\sqrt{\frac{\ln 100}{10}}`,
    symbols: [{ tex: "U", key: "randomplayer_U" }],
  },
  positions: { tex: String.raw`Z = 184\,275`, symbols: [{ tex: "Z", key: "randomplayer_Z" }] },
  opening: { tex: "s = 4", symbols: [COLUMN] },
  trap: { tex: "s = 6", symbols: [COLUMN] },
  chance: {
    tex: String.raw`E_5 = \tfrac12 \cdot \tfrac12`,
    symbols: [{ tex: "E_5", key: "randomplayer_E" }],
  },
  scatter: {
    tex: String.raw`\sigma = \sqrt{\frac{E_4\,(1 - E_4)}{34}}`,
    symbols: [
      { tex: String.raw`\sigma`, key: "randomplayer_sigma" },
      { tex: "E_4", key: "randomplayer_E4" },
    ],
  },
});
