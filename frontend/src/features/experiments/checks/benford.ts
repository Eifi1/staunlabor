import { exhibitChecks } from "../check-types";
import cases from "./benford.json";

export const CHECKS = exhibitChecks(cases, {
  nine: {
    tex: String.raw`P(9) = \frac{\ln 10 - \ln 9}{\ln 10} = \log_{10}\frac{10}{9} = 0.045757`,
    symbols: [{ tex: "P(d)", key: "benford_P" }],
  },
  second: {
    tex: String.raw`P_2(0) = \sum_{a=1}^{9} \frac{\ln(a + 0.1) - \ln a}{\ln 10} = \sum_{k=1}^{9} \log_{10}\left(1 + \frac{1}{10k}\right) = 0.119679`,
    symbols: [
      { tex: "P_2(b)", key: "benford_P2" },
      { tex: "a, k", key: "benford_a" },
    ],
  },
  powers: {
    tex: String.raw`\#\{\,n < 96 : D_1(2^n) = 1\,\} = 29`,
    symbols: [
      { tex: "D_1(x)", key: "benford_D1" },
      { tex: "n", key: "benford_n" },
    ],
  },
  houses: {
    tex: String.raw`f_{1999} = \frac{1 + 10 + 100 + 1000}{1999} = \frac{1111}{1999} = 0.55578 \approx \frac{5}{9}`,
    symbols: [{ tex: "f_N", key: "benford_fN" }],
  },
  two_breaks: {
    tex: String.raw`P(D_1 = 1) = \sum_{n=1}^{\infty} \left[F(2 \cdot 10^{-n}) - F(10^{-n})\right] = 0.241348, \qquad F(z) = z - z \ln z`,
    symbols: [
      { tex: "F(z)", key: "benford_F" },
      { tex: "z", key: "benford_z", unit: "m" },
    ],
  },
  limit: {
    tex: String.raw`P(\chi^2_8 \ge 15.51) = 0.05`,
    symbols: [{ tex: String.raw`\chi^2_8`, key: "benford_chi8" }],
  },
});
