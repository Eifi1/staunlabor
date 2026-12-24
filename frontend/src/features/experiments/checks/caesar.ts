import { exhibitChecks } from "../check-types";
import cases from "./caesar.json";

export const CHECKS = exhibitChecks(cases, {
  wheel: {
    tex: String.raw`E_n(x) = (x + n) \bmod 26, \qquad n = 23: \quad \mathtt{THE} \mapsto \mathtt{QEB}`,
    symbols: [
      { tex: "E_n(x)", key: "caesar_E" },
      { tex: "x", key: "caesar_x" },
      { tex: "n", key: "caesar_n" },
    ],
  },
  worked_key: {
    tex: String.raw`\chi^2(C, E) = \sum_{i=A}^{Z} \frac{(C_i - E_i)^2}{E_i}, \qquad \hat k = \operatorname{arg\,min}_k \chi^2 = 7`,
    symbols: [
      { tex: String.raw`\chi^2`, key: "caesar_chi" },
      { tex: "C_i", key: "caesar_Ci" },
      { tex: "E_i", key: "caesar_Ei" },
      { tex: String.raw`\hat k`, key: "caesar_khat" },
    ],
  },
  one_letter: {
    tex: String.raw`P(1) = p_E = \frac{17.40}{100.31 - 0.31 + 2 \cdot 0.31} = \frac{17.40}{100.62} = 0.17293`,
    symbols: [
      { tex: "P(n)", key: "caesar_P" },
      { tex: "p_E", key: "caesar_pE" },
    ],
  },
  three_letters: {
    tex: String.raw`P(3) = \sum_{C_A + \dots + C_Z = 3} \frac{3!}{\prod_i C_i!} \prod_i p_i^{C_i} \cdot \frac{[\,0 \in K\,]}{|K|} = 0.3575`,
    symbols: [
      { tex: "P(n)", key: "caesar_P" },
      { tex: "C_i", key: "caesar_Ci" },
      { tex: "p_i", key: "caesar_pi" },
      { tex: "K", key: "caesar_K" },
    ],
  },
  unicity: {
    tex: String.raw`U = \frac{H(k)}{D} = \frac{\log_2 26!}{3.2} = \frac{88.4}{3.2} = 27.6`,
    symbols: [
      { tex: "U", key: "caesar_U" },
      { tex: "H(k)", key: "caesar_H", unit: "bit" },
      { tex: "D", key: "caesar_D", unit: "bit" },
    ],
  },
});
