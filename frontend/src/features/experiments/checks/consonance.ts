import { exhibitChecks } from "../check-types";
import cases from "./consonance.json";

export const CHECKS = exhibitChecks(cases, {
  fifth: {
    tex: String.raw`c = 1200\,\log_2 \frac{3}{2}`,
    symbols: [{ tex: "c", key: "consonance_c", unit: "ct" }],
  },
  octave: {
    tex: String.raw`c = 100\,s = 100 \cdot 12.04`,
    symbols: [
      { tex: "c", key: "consonance_c", unit: "ct" },
      { tex: "s", key: "consonance_s" },
    ],
  },
  stretched: {
    tex: String.raw`c = 100\,s = 100 \cdot 12.78`,
    symbols: [
      { tex: "c", key: "consonance_c", unit: "ct" },
      { tex: "s", key: "consonance_s" },
    ],
  },
  bar: {
    tex: String.raw`c = 1200\,\log_2 \frac{5.406}{2.758}`,
    symbols: [{ tex: "c", key: "consonance_c", unit: "ct" }],
  },
  pure: {
    tex: String.raw`\begin{aligned} \Delta f &= \frac{\ln(5.75/3.51)}{5.75 - 3.51} \\ &\quad\cdot \frac{0.0207\,f + 18.96}{0.24} \end{aligned}`,
    symbols: [
      { tex: String.raw`\Delta f`, key: "consonance_df", unit: "Hz" },
      { tex: "f", key: "consonance_f", unit: "Hz" },
    ],
  },
});
