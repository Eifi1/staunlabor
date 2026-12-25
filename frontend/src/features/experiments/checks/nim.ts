import { exhibitChecks } from "../check-types";
import cases from "./nim.json";

export const CHECKS = exhibitChecks(cases, {
  sum: {
    tex: String.raw`X = 3 \oplus 4 \oplus 5`,
    symbols: [
      { tex: "X", key: "nim_X" },
      { tex: String.raw`\oplus`, key: "nim_xor" },
    ],
  },
  move: {
    tex: String.raw`z = 12 - (7 \oplus 5)`,
    symbols: [
      { tex: "z", key: "nim_z" },
      { tex: String.raw`\oplus`, key: "nim_xor" },
    ],
  },
  count: {
    tex: String.raw`S = \frac{(2^{n-1} - 1)(2^n - 1)}{3}`,
    symbols: [
      { tex: "S", key: "nim_S" },
      { tex: "n", key: "nim_n" },
    ],
  },
  trying: {
    tex: String.raw`V = \#\{(a, b, c) : a \oplus b \oplus c = 0\}`,
    symbols: [
      { tex: "V", key: "nim_V" },
      { tex: "a, b, c", key: "nim_abc" },
      { tex: String.raw`\oplus`, key: "nim_xor" },
    ],
  },
  misere: {
    tex: "z = m - 1",
    symbols: [
      { tex: "z", key: "nim_z" },
      { tex: "m", key: "nim_m" },
    ],
  },
  guess: {
    tex: String.raw`W = \frac{G}{Z} = \frac{1}{4}`,
    symbols: [
      { tex: "W", key: "nim_W" },
      { tex: "G", key: "nim_G" },
      { tex: "Z", key: "nim_Z" },
    ],
  },
});
