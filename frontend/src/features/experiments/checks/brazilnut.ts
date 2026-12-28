import { exhibitChecks } from "../check-types";
import cases from "./brazilnut.json";

const RISEN = [
  { tex: "p", key: "brazilnut_p" },
  { tex: "n", key: "brazilnut_n" },
  { tex: "N", key: "brazilnut_N" },
];

export const CHECKS = exhibitChecks(cases, {
  top: { tex: String.raw`p = \frac{n}{N} = 1`, symbols: RISEN },
  double: { tex: String.raw`p = \frac{n}{N} = 1`, symbols: RISEN },
  sieve: {
    tex: String.raw`s^* = \frac{\sqrt{3}}{2 - \sqrt{3}}`,
    symbols: [{ tex: "s^*", key: "brazilnut_sieve" }],
  },
  alone: {
    tex: String.raw`\bar d = \frac{\delta}{2} \left(1 - \frac{\delta}{2\,(b - s)}\right)`,
    symbols: [
      { tex: String.raw`\bar d`, key: "brazilnut_d" },
      { tex: String.raw`\delta`, key: "brazilnut_delta" },
      { tex: "b", key: "brazilnut_b" },
      { tex: "s", key: "brazilnut_s" },
    ],
  },
  held: {
    tex: String.raw`h = \frac{1}{2} + \sqrt{\frac{(s+1)^2}{4} - c^2} - \frac{s}{2}`,
    symbols: [
      { tex: "h", key: "brazilnut_h" },
      { tex: "s", key: "brazilnut_s" },
      { tex: "c", key: "brazilnut_c" },
    ],
  },
});
