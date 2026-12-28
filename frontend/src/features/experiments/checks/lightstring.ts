import { exhibitChecks } from "../check-types";
import cases from "./lightstring.json";

const SUPPLY = { tex: "U", key: "lightstring_U", unit: "V" };
const COUNT = { tex: "n", key: "lightstring_n" };
const RATED = { tex: "U_0", key: "lightstring_U0", unit: "V" };
const RATIO = [{ tex: String.raw`U_\text{L}`, key: "lightstring_UL", unit: "V" }, RATED];
const SHARED = { tex: String.raw`U_0 = \frac{U}{n}`, symbols: [RATED, SUPPLY, COUNT] };

export const CHECKS = exhibitChecks(cases, {
  four: SHARED,
  twenty: SHARED,
  mini: {
    tex: String.raw`I = \frac{n\,P}{U}`,
    symbols: [
      { tex: "I", key: "lightstring_I", unit: "A" },
      COUNT,
      { tex: "P", key: "lightstring_P", unit: "W" },
      SUPPLY,
    ],
  },
  brighter: {
    tex: String.raw`L = \left(\frac{U_\text{L}}{U_0}\right)^{3.4}`,
    symbols: [{ tex: "L", key: "lightstring_L" }, ...RATIO],
  },
  shorter: {
    tex: String.raw`D = \left(\frac{U_\text{L}}{U_0}\right)^{-16}`,
    symbols: [{ tex: "D", key: "lightstring_D" }, ...RATIO],
  },
  whole: {
    tex: String.raw`L_\text{K} = \frac{n-k}{n}\left(\frac{n}{n-k}\right)^{3.4}`,
    symbols: [{ tex: String.raw`L_\text{K}`, key: "lightstring_LK" }, COUNT, { tex: "k", key: "lightstring_k" }],
  },
});
