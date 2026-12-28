import { exhibitChecks } from "../check-types";
import cases from "./password.json";

const BITS = { tex: "H", key: "password_H", unit: "bit" };

export const CHECKS = exhibitChecks(cases, {
  letters: { tex: String.raw`H = 10 \cdot \log_2 26`, symbols: [BITS] },
  five_words: { tex: String.raw`H = 5 \cdot \log_2 7776`, symbols: [BITS] },
  alphanumeric: {
    tex: String.raw`T = \frac{62^8}{10^7\,\text{s}^{-1}}`,
    symbols: [{ tex: "T", key: "password_T", unit: "d" }],
  },
  habit: {
    tex: String.raw`\begin{gathered} H = \log_2 Z \\ Z = 7776 \cdot 2 \cdot 10 \cdot 32 \end{gathered}`,
    symbols: [BITS, { tex: "Z", key: "password_Z" }],
  },
  four_words: {
    tex: String.raw`q = \frac{7776^4}{94^8}`,
    symbols: [{ tex: "q", key: "password_q" }],
  },
  six_words: {
    tex: String.raw`t = \frac{7776^6}{2 \cdot 21.9755 \cdot 10^9\,\text{s}^{-1}}`,
    symbols: [{ tex: "t", key: "password_t", unit: "a" }],
  },
});
