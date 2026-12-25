import { exhibitChecks } from "../check-types";
import cases from "./ants.json";

export const CHECKS = exhibitChecks(cases, {
  choice: {
    tex: String.raw`P = \frac{(k + A)^n}{(k + A)^n + (k + B)^n} = \frac{97^2}{97^2 + 50^2}`,
    symbols: [
      { tex: "P", key: "ants_P" },
      { tex: "A, B", key: "ants_AB" },
      { tex: "k", key: "ants_k" },
      { tex: "n", key: "ants_n" },
    ],
  },
  equal: {
    tex: String.raw`\frac{W_A}{W} \approx \frac{1}{2}`,
    symbols: [
      { tex: "W_A", key: "ants_WA" },
      { tex: "W", key: "ants_W" },
    ],
  },
  goss: {
    tex: String.raw`q = \frac{G_{80}}{G} = \frac{13}{14}`,
    symbols: [
      { tex: "q", key: "ants_q" },
      { tex: "G_{80}", key: "ants_G80" },
      { tex: "G", key: "ants_G" },
    ],
  },
  linear: {
    tex: String.raw`n = 1:\quad P = \frac{k + A}{2k + A + B} \ \Rightarrow\ \frac{W_0 + W_4}{W} = 0`,
    symbols: [
      { tex: "P", key: "ants_P" },
      { tex: "A, B", key: "ants_AB" },
      { tex: "W_0 + W_4", key: "ants_W04" },
      { tex: "W", key: "ants_W" },
    ],
  },
  trapped: {
    tex: String.raw`P_{30} = \frac{k^n}{k^n + (k + M)^n}, \qquad M = 1800 + 1776`,
    symbols: [
      { tex: "P_{30}", key: "ants_P30" },
      { tex: "M", key: "ants_M" },
      { tex: "k", key: "ants_k" },
      { tex: "n", key: "ants_n" },
    ],
  },
});
