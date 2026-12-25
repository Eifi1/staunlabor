import { exhibitChecks } from "../check-types";
import cases from "./photonkey.json";

export const CHECKS = exhibitChecks(cases, {
  half: {
    tex: String.raw`k = \frac{1}{2}`,
    symbols: [{ tex: "k", key: "photonkey_k" }],
  },
  quarter: {
    tex: String.raw`e = \frac{1}{2}\cdot\frac{1}{2} = \frac{1}{4}`,
    symbols: [{ tex: "e", key: "photonkey_e" }],
  },
  learned: {
    tex: String.raw`I = \frac{1 + 0}{2}`,
    symbols: [{ tex: "I", key: "photonkey_I" }],
  },
  seventytwo: {
    tex: String.raw`U = \left(\frac{3}{4}\right)^{n}`,
    symbols: [
      { tex: "U", key: "photonkey_U" },
      { tex: "n", key: "photonkey_n" },
    ],
  },
  limit: {
    tex: String.raw`1 - 2\,h(e) = 0\,,\quad h(e) = -e\log_2 e - (1 - e)\log_2(1 - e)`,
    symbols: [
      { tex: "e", key: "photonkey_e" },
      { tex: "h", key: "photonkey_h" },
    ],
  },
  between: {
    tex: String.raw`e = 1 - c^2 - (1 - c)^2\,,\quad c = \cos^2\varphi`,
    symbols: [
      { tex: "e", key: "photonkey_e" },
      { tex: "c", key: "photonkey_c" },
      { tex: String.raw`\varphi`, key: "photonkey_phi", unit: "°" },
    ],
  },
});
