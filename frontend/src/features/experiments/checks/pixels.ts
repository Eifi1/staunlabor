import { exhibitChecks } from "../check-types";
import cases from "./pixels.json";

export const CHECKS = exhibitChecks(cases, {
  mean: {
    tex: String.raw`S_{00} = \tfrac{4869}{8} - 8 \cdot 128`,
    symbols: [{ tex: "S_{00}", key: "pixels_S00" }],
  },
  error: {
    tex: String.raw`e = \tfrac{1}{64} \sum \left| s' - s \right| = \tfrac{312}{64}`,
    symbols: [
      { tex: "e", key: "pixels_e" },
      { tex: "s", key: "pixels_s" },
      { tex: "s'", key: "pixels_s2" },
    ],
  },
  bits: {
    tex: String.raw`\begin{gathered} B = (3 + 2) + (5 + 2) \\ {} + 3 \cdot (2 + 1) + (5 + 1) \\ {} + (2 + 1) + 4 = 34 \end{gathered}`,
    symbols: [{ tex: "B", key: "pixels_B" }],
  },
  squares: {
    tex: String.raw`\sum (s - 128)^2 = \sum S^2`,
    symbols: [
      { tex: "s", key: "pixels_s" },
      { tex: "S", key: "pixels_S" },
    ],
  },
  step: {
    tex: String.raw`q = 16 \cdot \frac{200 - 2 \cdot 75}{100} = 8`,
    symbols: [{ tex: "q", key: "pixels_q" }],
  },
  edge: {
    tex: String.raw`\left|\frac{S_7}{S_1}\right| = \tan\frac{\pi}{16}`,
    symbols: [{ tex: "S_1, S_7", key: "pixels_S17" }],
  },
});
