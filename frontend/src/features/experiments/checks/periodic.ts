import { exhibitChecks } from "../check-types";
import cases from "./periodic.json";

export const CHECKS = exhibitChecks(cases, {
  level: {
    tex: String.raw`N = 2n^2 = 2 \cdot 3^2 = 18`,
    symbols: [
      { tex: "N", key: "periodic_N" },
      { tex: "n", key: "periodic_n" },
    ],
  },
  radon: {
    tex: "Z = 2 + 8 + 8 + 18 + 18 + 32 = 86",
    symbols: [{ tex: "Z", key: "periodic_Z" }],
  },
  exceptions: { tex: "a = 11 + 9 = 20", symbols: [{ tex: "a", key: "periodic_a" }] },
  iron: {
    tex: String.raw`\begin{gathered} Z - s = 26 - 1 \cdot 0.35 \\ {} - 14 \cdot 0.85 - 10 \cdot 1 = 3.75 \end{gathered}`,
    symbols: [
      { tex: "Z", key: "periodic_Z" },
      { tex: "s", key: "periodic_s" },
    ],
  },
  neon: {
    tex: String.raw`E = R\left[8\left(\tfrac{5.85}{2}\right)^2 - 7\left(\tfrac{6.2}{2}\right)^2\right]`,
    symbols: [
      { tex: "E", key: "periodic_E", unit: "eV" },
      { tex: "R", key: "periodic_R" },
    ],
  },
  sodium: {
    tex: String.raw`E = R\left(\frac{11 - 8 \cdot 0.85 - 2}{3}\right)^2`,
    symbols: [
      { tex: "E", key: "periodic_E", unit: "eV" },
      { tex: "R", key: "periodic_R" },
    ],
  },
});
