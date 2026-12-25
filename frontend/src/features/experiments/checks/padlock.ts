import { exhibitChecks } from "../check-types";
import cases from "./padlock.json";

export const CHECKS = exhibitChecks(cases, {
  locked: {
    tex: String.raw`c = 65^{17} \bmod 3233`,
    symbols: [{ tex: "c", key: "padlock_c" }],
  },
  secret: {
    tex: String.raw`17\,d \bmod 780 = 1`,
    symbols: [{ tex: "d", key: "padlock_d" }],
  },
  greek: {
    tex: String.raw`c = 920^{17} \bmod 2773`,
    symbols: [{ tex: "c", key: "padlock_c" }],
  },
  burglar: {
    tex: String.raw`T = 1 + \frac{p-1}{2}`,
    symbols: [
      { tex: "T", key: "padlock_T" },
      { tex: "p", key: "padlock_p" },
    ],
  },
  owner: {
    tex: String.raw`N = \left\lfloor 2 \log_2 10^{200} \right\rfloor`,
    symbols: [{ tex: "N", key: "padlock_N" }],
  },
  table: {
    tex: String.raw`t = \frac{1}{a}\,\mathrm e^{\sqrt{\ln n \,\cdot\, \ln \ln n}}`,
    symbols: [
      { tex: "t", key: "padlock_t" },
      { tex: "n", key: "padlock_n" },
      { tex: "a", key: "padlock_a" },
    ],
  },
});
