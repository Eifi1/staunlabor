import { exhibitChecks } from "../check-types";
import cases from "./keys.json";

export const CHECKS = exhibitChecks(cases, {
  textbook: {
    tex: String.raw`K = B^a \bmod p = 10^4 \bmod 23 = 18 = 4^3 \bmod 23 = A^b \bmod p`,
    symbols: [
      { tex: "K", key: "keys_K" },
      { tex: "A, B", key: "keys_AB" },
      { tex: "a, b", key: "keys_ab" },
      { tex: "p", key: "keys_p" },
    ],
  },
  eighteen: {
    tex: String.raw`g^{18} = \left(\left(\left(g^2\right)^2\right)^2\right)^2 \cdot g^2, \qquad 4 + 1 = 5`,
    symbols: [{ tex: "g", key: "keys_g" }],
  },
  comes_round: {
    tex: String.raw`4^1 = 4, \quad 4^2 \equiv 2, \quad 4^3 \equiv 1 \pmod 7 \quad\Rightarrow\quad \operatorname{ord}_7(4) = 3`,
    symbols: [{ tex: String.raw`\operatorname{ord}_p(g)`, key: "keys_ord" }],
  },
  ten_roots: {
    tex: String.raw`\varphi(p - 1) = \varphi(22) = 10`,
    symbols: [
      { tex: String.raw`\varphi(n)`, key: "keys_phi" },
      { tex: "p", key: "keys_p" },
    ],
  },
  leaps: {
    tex: String.raw`11^x \bmod 29 = 3, \qquad x = i\,s + j = 2 \cdot 6 + 5 = 17`,
    symbols: [
      { tex: "x", key: "keys_x" },
      { tex: "s", key: "keys_s" },
      { tex: "i", key: "keys_i" },
      { tex: "j", key: "keys_j" },
    ],
  },
  two_hundred: {
    tex: String.raw`\sqrt{p} \approx 2^{n/2} = 2^{100} \approx 10^{30}`,
    symbols: [
      { tex: "p", key: "keys_p" },
      { tex: "n", key: "keys_n" },
    ],
  },
});
