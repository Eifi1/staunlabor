import { exhibitChecks } from "../check-types";
import cases from "./babble.json";

export const CHECKS = exhibitChecks(cases, {
  even: {
    tex: String.raw`F_0 = \log_2 27`,
    symbols: [{ tex: "F_0", key: "babble_F" }],
  },
  letters: {
    tex: String.raw`F_1 = \sum_x p(x)\, \log_2 \frac{1}{p(x)}`,
    symbols: [
      { tex: "F_1", key: "babble_F" },
      { tex: "p(x)", key: "babble_p" },
    ],
  },
  pairs: {
    tex: String.raw`F_2 = \sum_{w,\,x} p(wx)\, \log_2 \frac{1}{p(x \mid w)}`,
    symbols: [
      { tex: "F_2", key: "babble_F" },
      { tex: "p(wx)", key: "babble_pwx" },
      { tex: "p(x \\mid w)", key: "babble_pxw" },
    ],
  },
  e: {
    tex: String.raw`q = \frac{n(\mathrm{e})}{n}`,
    symbols: [
      { tex: "q", key: "babble_q" },
      { tex: "n(\\mathrm{e})", key: "babble_ne" },
      { tex: "n", key: "babble_n" },
    ],
  },
  abra: {
    tex: String.raw`F_2 = \tfrac{5}{12} \left( \tfrac{2}{5} \log_2 \tfrac{5}{2} + \tfrac{3}{5} \log_2 5 \right)`,
    symbols: [{ tex: "F_2", key: "babble_F" }],
  },
  fork: {
    tex: String.raw`F_3 = \tfrac{2}{12} \cdot \log_2 2 = \tfrac{1}{6}`,
    symbols: [{ tex: "F_3", key: "babble_F" }],
  },
});
