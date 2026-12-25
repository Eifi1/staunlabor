import { exhibitChecks } from "../check-types";
import cases from "./penguins.json";

export const CHECKS = exhibitChecks(cases, {
  turn: {
    tex: String.raw`\bar t = N = 40`,
    symbols: [
      { tex: String.raw`\bar t`, key: "penguins_t" },
      { tex: "N", key: "penguins_N" },
    ],
  },
  chance: {
    tex: String.raw`\sigma_w = \sqrt{\frac{N - 1}{N}}, \qquad N = 40`,
    symbols: [
      { tex: String.raw`\sigma_w`, key: "penguins_sigma" },
      { tex: "N", key: "penguins_N" },
    ],
  },
  sides: {
    tex: String.raw`s = \frac{6 \cdot 3 + 12 \cdot 2}{6\,N}, \qquad N = 37`,
    symbols: [
      { tex: "s", key: "penguins_s" },
      { tex: "N", key: "penguins_N" },
    ],
  },
  length: {
    tex: String.raw`\begin{aligned} \ell &= 7\,a, \qquad a = \sqrt{\frac{2}{\sqrt3\,n}} \\ n &= 10\ \text{m}^{-2} \end{aligned}`,
    symbols: [
      { tex: String.raw`\ell`, key: "penguins_l", unit: "m" },
      { tex: "a", key: "penguins_a", unit: "m" },
      { tex: "n", key: "penguins_n", unit: "1/m²" },
    ],
  },
  peclet: {
    tex: String.raw`\begin{aligned} \mathit{Pe} &= \frac{U L}{D} = w\,\frac{L}{a}, \qquad \frac{L}{a} = \sqrt{\frac{\sqrt3\,N}{2\pi}} \\ w &= 1.9, \quad N = 100 \end{aligned}`,
    symbols: [
      { tex: String.raw`\mathit{Pe}`, key: "penguins_Pe" },
      { tex: "U", key: "penguins_U", unit: "m/s" },
      { tex: "L", key: "penguins_L", unit: "m" },
      { tex: "D", key: "penguins_D", unit: "m²/s" },
      { tex: "w", key: "penguins_w" },
      { tex: "a", key: "penguins_a", unit: "m" },
      { tex: "N", key: "penguins_N" },
    ],
  },
});
