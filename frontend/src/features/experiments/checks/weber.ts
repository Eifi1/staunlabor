import { exhibitChecks } from "../check-types";
import cases from "./weber.json";

export const CHECKS = exhibitChecks(cases, {
  equation: {
    tex: String.raw`p = 1 - \tfrac{1}{2}\operatorname{erfc}\frac{\Delta I}{\sqrt{2}\,w\sqrt{(I + \Delta I)^2 + I^2}}`,
    symbols: [
      { tex: "p", key: "weber_p", unit: "%" },
      { tex: String.raw`\Delta I`, key: "weber_dI", unit: "g" },
      { tex: "w", key: "weber_w" },
      { tex: "I", key: "weber_I", unit: "g" },
    ],
  },
  lines: {
    tex: String.raw`p(12 : 11) = 80.1\ \%`,
    symbols: [{ tex: "p", key: "weber_p", unit: "%" }],
  },
  light: {
    tex: String.raw`p(12.9\ \text{g} : 10\ \text{g}) = 85\ \%`,
    symbols: [{ tex: "p", key: "weber_p", unit: "%" }],
  },
  doubled: {
    tex: String.raw`\Delta I = k\,I = \frac{5\ \text{g}}{100\ \text{g}} \cdot 200\ \text{g}`,
    symbols: [
      { tex: String.raw`\Delta I`, key: "weber_dI", unit: "g" },
      { tex: "k", key: "weber_k" },
      { tex: "I", key: "weber_I", unit: "g" },
    ],
  },
  steps: {
    tex: String.raw`n = \frac{\ln 10}{\ln(1 + k)}, \qquad k \approx 0.6745\,\sqrt{2}\,w`,
    symbols: [
      { tex: "n", key: "weber_n" },
      { tex: "k", key: "weber_k" },
      { tex: "w", key: "weber_w" },
    ],
  },
  stairs: {
    tex: String.raw`p^2 = \tfrac{1}{2}, \qquad p = \sqrt{\tfrac{1}{2}}`,
    symbols: [{ tex: "p", key: "weber_p", unit: "%" }],
  },
});
