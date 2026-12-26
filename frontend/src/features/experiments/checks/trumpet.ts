import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./trumpet.json";

const own = (n: number): CheckSymbol => ({ tex: `f_{${n}}`, key: "trumpet_fn", unit: "Hz" });

export const CHECKS = exhibitChecks(cases, {
  fourth: { tex: String.raw`f_4 = 310.1\ \text{Hz}`, symbols: [own(4)] },
  eighth: { tex: String.raw`f_8 = 626.0\ \text{Hz}`, symbols: [own(8)] },
  first: { tex: String.raw`f_1 = 49.1\ \text{Hz}`, symbols: [own(1)] },
  row: { tex: String.raw`\frac{f_6}{f_4} = \frac{6}{4} = 1.5`, symbols: [own(6), own(4)] },
  eleventh: {
    tex: String.raw`1200 \cdot \log_2\frac{f_{11}}{f_8} = 550`,
    symbols: [own(11), own(8)],
  },
  pipe: {
    tex: String.raw`\begin{aligned} \tfrac{5\pi}{2} &= k\,L \\ &\quad + \arctan(0.6133\,r\,k_0) \\ k &= k_0\left(1 + \frac{1.044}{r}\sqrt{\frac{\ell}{k_0}}\right) \\ k_0 &= \frac{2\pi f}{c} \end{aligned}`,
    symbols: [
      { tex: "f", key: "trumpet_f", unit: "Hz" },
      { tex: "k", key: "trumpet_k", unit: "1/m" },
      { tex: "k_0", key: "trumpet_k0", unit: "1/m" },
      { tex: "L", key: "trumpet_L", unit: "m" },
      { tex: "r", key: "trumpet_r", unit: "m" },
      { tex: "c", key: "trumpet_c", unit: "m/s" },
      { tex: String.raw`\ell`, key: "trumpet_ell", unit: "m" },
    ],
  },
});
