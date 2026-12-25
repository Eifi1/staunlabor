import { exhibitChecks } from "../check-types";
import cases from "./sevendigits.json";

const COUNT = [
  { tex: "n", key: "sevendigits_n" },
  { tex: "g", key: "sevendigits_g" },
];
const PLACES = [
  { tex: String.raw`n_{\max}`, key: "sevendigits_nmax" },
  { tex: "K", key: "sevendigits_K" },
  { tex: "g", key: "sevendigits_g" },
];

export const CHECKS = exhibitChecks(cases, {
  phone: {
    tex: String.raw`u = \left\lceil \frac{n}{g} \right\rceil = \left\lceil \frac{10}{3} \right\rceil`,
    symbols: [{ tex: "u", key: "sevendigits_u" }, ...COUNT],
  },
  bits: {
    tex: String.raw`H = n\,\log_2 a = 7 \cdot \log_2 10`,
    symbols: [
      { tex: "H", key: "sevendigits_H", unit: "bit" },
      { tex: "n", key: "sevendigits_n" },
      { tex: "a", key: "sevendigits_a" },
    ],
  },
  octal: {
    tex: String.raw`u = \left\lceil \frac{n}{g} \right\rceil = \left\lceil \frac{18}{3} \right\rceil`,
    symbols: [{ tex: "u", key: "sevendigits_u" }, ...COUNT],
  },
  smith: { tex: String.raw`n_{\max} = K\,g = 12 \cdot 3`, symbols: PLACES },
  fours: { tex: String.raw`n_{\max} = K\,g = 12 \cdot 4`, symbols: PLACES },
  four: { tex: String.raw`n_{\max} = K\,g = 4 \cdot 3`, symbols: PLACES },
});
