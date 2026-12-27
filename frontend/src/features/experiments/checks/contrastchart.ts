import { exhibitChecks } from "../check-types";
import cases from "./contrastchart.json";

const RATE = { tex: "f", key: "contrastchart_f" };
const TOP_RATE = { tex: "f_m", key: "contrastchart_fm" };
const SENSITIVITY = { tex: "S", key: "contrastchart_S" };
const HEIGHT = { tex: "S_m", key: "contrastchart_Sm" };
const DISTANCE = { tex: "D", key: "contrastchart_D", unit: "mm" };

export const CHECKS = exhibitChecks(cases, {
  angle: {
    tex: String.raw`f = \frac{n}{\theta} = \frac{2}{2}`,
    symbols: [RATE, { tex: "n", key: "contrastchart_n" }, { tex: String.raw`\theta`, key: "contrastchart_theta" }],
  },
  peak: {
    tex: "f_m = 4",
    symbols: [TOP_RATE],
  },
  finest: {
    tex: String.raw`b = \frac{1}{60} \cdot \frac{\pi}{180}\,D`,
    symbols: [{ tex: "b", key: "contrastchart_b", unit: "mm" }, DISTANCE],
  },
  foot: {
    tex: String.raw`S = \frac{S_m}{10^{\,\delta}} = \frac{294.33}{10^{\,0.90}}`,
    symbols: [SENSITIVITY, HEIGHT, { tex: String.raw`\delta`, key: "contrastchart_delta" }],
  },
  tenth: {
    tex: String.raw`\begin{gathered} f = f_m \cdot 2^{\,\beta/2} \\ S = \tfrac{1}{10}\,S_m \end{gathered}`,
    symbols: [RATE, TOP_RATE, { tex: String.raw`\beta`, key: "contrastchart_beta" }, SENSITIVITY, HEIGHT],
  },
  step_back: {
    tex: String.raw`\Delta x = \frac{\log_2 (D_2/D_1)}{\log_2 (128/2)}`,
    symbols: [
      { tex: String.raw`\Delta x`, key: "contrastchart_dx" },
      { tex: "D_1,\\ D_2", key: "contrastchart_D12" },
    ],
  },
});
