import { exhibitChecks } from "../check-types";
import cases from "./fireflame.json";

export const CHECKS = exhibitChecks(cases, {
  exact: {
    tex: String.raw`\varphi = \frac{x}{1 - x}\cdot\frac{2}{0.2095}, \qquad x = 0.0948`,
    symbols: [
      { tex: String.raw`\varphi`, key: "fireflame_phi" },
      { tex: "x", key: "fireflame_x" },
    ],
  },
  fastest: {
    tex: String.raw`S(9.9\,\%) = 37.2\ \text{cm/s}`,
    symbols: [{ tex: "S", key: "fireflame_S", unit: "cm/s" }],
  },
  narrowest: {
    tex: String.raw`\begin{aligned} d &= \frac{\mathit{Pe}\cdot\alpha}{S} \\ &= \frac{52.5\cdot 22.4\ \text{mm}^2/\text{s}}{372\ \text{mm/s}} \end{aligned}`,
    symbols: [
      { tex: "d", key: "fireflame_d", unit: "mm" },
      { tex: String.raw`\mathit{Pe}`, key: "fireflame_Pe" },
      { tex: String.raw`\alpha`, key: "fireflame_alpha", unit: "mm²/s" },
      { tex: "S", key: "fireflame_S", unit: "mm/s" },
    ],
  },
  lean: {
    tex: String.raw`\begin{aligned} d &= \frac{\mathit{Pe}\cdot\alpha}{S} \\ &= \frac{52.5\cdot 22.4\ \text{mm}^2/\text{s}}{206\ \text{mm/s}} \end{aligned}`,
    symbols: [
      { tex: "d", key: "fireflame_d", unit: "mm" },
      { tex: String.raw`\mathit{Pe}`, key: "fireflame_Pe" },
      { tex: String.raw`\alpha`, key: "fireflame_alpha", unit: "mm²/s" },
      { tex: "S", key: "fireflame_S", unit: "mm/s" },
    ],
  },
  davy: {
    tex: String.raw`d = \frac{\mathit{Pe}\cdot\alpha}{S} \approx \frac{25.4\ \text{mm}}{7}`,
    symbols: [
      { tex: "d", key: "fireflame_d", unit: "mm" },
      { tex: String.raw`\mathit{Pe}`, key: "fireflame_Pe" },
      { tex: String.raw`\alpha`, key: "fireflame_alpha", unit: "mm²/s" },
      { tex: "S", key: "fireflame_S", unit: "mm/s" },
    ],
  },
  gauze: {
    tex: String.raw`w = \frac{25.4\ \text{mm}}{25} - \frac{25.4\ \text{mm}}{70}`,
    symbols: [{ tex: "w", key: "fireflame_w", unit: "mm" }],
  },
});
