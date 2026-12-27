import { exhibitChecks } from "../check-types";
import cases from "./bicyclegears.json";

const WAY = { tex: "D", key: "bicyclegears_D", unit: "m" };
const ROAD = { tex: "R", key: "bicyclegears_R", unit: "N" };
const SPEED = { tex: "v", key: "bicyclegears_v", unit: "m/s" };
const SHARE = { tex: String.raw`\eta`, key: "bicyclegears_eta" };
const POWER = { tex: "P", key: "bicyclegears_P", unit: "W" };

export const CHECKS = exhibitChecks(cases, {
  lowest: {
    tex: String.raw`D = \pi \cdot 0.672\ \text{m} \cdot \frac{34}{32}`,
    symbols: [WAY],
  },
  range: {
    tex: String.raw`\frac{D_{50/11}}{D_{34/32}} = \frac{50/11}{34/32}`,
    symbols: [WAY],
  },
  optimum: {
    tex: String.raw`n^* = 82.24 \pm 2.59\ \text{/min}`,
    symbols: [{ tex: "n^*", key: "bicyclegears_nbest", unit: "1/min" }],
  },
  flat: {
    tex: String.raw`\begin{gathered} \eta P = R\,v = 175\ \text{W} \\ \alpha = 0 \end{gathered}`,
    symbols: [SHARE, POWER, ROAD, SPEED, { tex: String.raw`\alpha`, key: "bicyclegears_alpha", unit: "°" }],
  },
  climb: {
    tex: String.raw`\begin{gathered} \eta P = R\,v = 175\ \text{W} \\ \tan\alpha = 0.07 \end{gathered}`,
    symbols: [SHARE, POWER, ROAD, SPEED, { tex: String.raw`\alpha`, key: "bicyclegears_alpha", unit: "°" }],
  },
  pedal: {
    tex: String.raw`F = \frac{R}{\eta}\,\frac{D}{2\pi L}`,
    symbols: [
      { tex: "F", key: "bicyclegears_F", unit: "N" },
      ROAD,
      SHARE,
      WAY,
      { tex: "L", key: "bicyclegears_L", unit: "m" },
    ],
  },
});
