import { exhibitChecks } from "../check-types";
import cases from "./trackballs.json";

const LIMIT = [
  { tex: "f", key: "trackballs_f", unit: "Hz" },
  { tex: "N", key: "trackballs_N" },
  { tex: String.raw`\tau`, key: "trackballs_tau", unit: "ms" },
];

export const CHECKS = exhibitChecks(cases, {
  one: {
    tex: String.raw`\begin{aligned} f &= \frac{1}{2\,N\,\tau} \\ &= \frac{1}{2\cdot 1\cdot 70\ \text{ms}} \end{aligned}`,
    symbols: LIMIT,
  },
  two: {
    tex: String.raw`\begin{aligned} f &= \frac{1}{2\,N\,\tau} \\ &= \frac{1}{2\cdot 2\cdot 70\ \text{ms}} \end{aligned}`,
    symbols: LIMIT,
  },
  three: {
    tex: String.raw`\begin{aligned} f &= \frac{1}{2\,N\,\tau} \\ &= \frac{1}{2\cdot 3\cdot 70\ \text{ms}} \end{aligned}`,
    symbols: LIMIT,
  },
  eight: {
    tex: String.raw`\bar K_{\text{M}} = \frac{1}{40}\sum_{j=1}^{40} K_j`,
    symbols: [
      { tex: String.raw`\bar K_{\text{M}}`, key: "trackballs_KM" },
      { tex: "K_j", key: "trackballs_Kj" },
      { tex: "j", key: "trackballs_j" },
    ],
  },
  guess: {
    tex: String.raw`\begin{aligned} K &= \frac{n\,c - N^2}{n + c - 2N} \\ &= \frac{10\cdot 3 - 4^2}{10 + 3 - 2\cdot 4} \end{aligned}`,
    symbols: [
      { tex: "K", key: "trackballs_K" },
      { tex: "n", key: "trackballs_n" },
      { tex: "c", key: "trackballs_c" },
      { tex: "N", key: "trackballs_N" },
    ],
  },
  row: {
    tex: String.raw`\begin{aligned} f &= \frac{1}{2\,N\,\tau} \\ &= \frac{1}{2\cdot 4\cdot 70\ \text{ms}} \end{aligned}`,
    symbols: LIMIT,
  },
});
