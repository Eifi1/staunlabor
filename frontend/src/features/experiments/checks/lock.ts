import { exhibitChecks } from "../check-types";
import cases from "./lock.json";

export const CHECKS = exhibitChecks(cases, {
  all_rows: {
    tex: String.raw`Z = D^P, \qquad D = 7, \quad P = 5`,
    symbols: [
      { tex: "Z", key: "lock_Z" },
      { tex: "D", key: "lock_D" },
      { tex: "P", key: "lock_P" },
    ],
  },
  four_steps: {
    tex: String.raw`N = \#\{(a_1, \dots, a_5) : |a_i - a_{i+1}| \le m\}, \qquad 1 \le a_i \le 7, \quad m = 4`,
    symbols: [
      { tex: "N", key: "lock_N" },
      { tex: "a_i", key: "lock_a" },
      { tex: "m", key: "lock_m" },
    ],
  },
  ten_depths: {
    tex: String.raw`N = \#\{(a_1, \dots, a_5) : |a_i - a_{i+1}| \le m\}, \qquad 1 \le a_i \le 10, \quad m = 7`,
    symbols: [
      { tex: "N", key: "lock_N" },
      { tex: "a_i", key: "lock_a" },
      { tex: "m", key: "lock_m" },
    ],
  },
  stranger: {
    tex: String.raw`p = \frac{1}{D^P}, \qquad D = 4, \quad P = 5`,
    symbols: [
      { tex: "p", key: "lock_p" },
      { tex: "D", key: "lock_D" },
      { tex: "P", key: "lock_P" },
    ],
  },
  lock_a: {
    tex: String.raw`K = 2^P, \qquad P = 5`,
    symbols: [
      { tex: "K", key: "lock_K" },
      { tex: "P", key: "lock_P" },
    ],
  },
  six_pins: {
    tex: String.raw`K = 2^P, \qquad P = 6`,
    symbols: [
      { tex: "K", key: "lock_K" },
      { tex: "P", key: "lock_P" },
    ],
  },
});
