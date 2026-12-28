import { exhibitChecks } from "../check-types";
import cases from "./buttress.json";

const PUSH = { tex: "H", key: "buttress_H", unit: "kN" };
const DEPTH = { tex: "b", key: "buttress_b", unit: "m" };
const EDGE = { tex: "V", key: "buttress_V", unit: "kN" };
const HEIGHT = { tex: "h", key: "buttress_h", unit: "m" };
const STONE = { tex: "w", key: "buttress_w", unit: "kN/m²" };
const ABOVE = { tex: "y_0", key: "buttress_y0", unit: "m" };
const CRACK = { tex: "h_R", key: "buttress_hR", unit: "m" };
const AT_CRACK = { tex: "N_R", key: "buttress_NR", unit: "kN" };
const PINNACLE = { tex: "P", key: "buttress_P", unit: "kN" };

export const CHECKS = exhibitChecks(cases, {
  solid: {
    tex: String.raw`\begin{gathered}H = \frac{G\,b/2 + V\,b}{h} \\ = \frac{904.5\cdot 1.35 + 64\cdot 2.7}{12.5}\ \text{kN}\end{gathered}`,
    symbols: [PUSH, { tex: "G", key: "buttress_G", unit: "kN" }, DEPTH, EDGE, HEIGHT],
  },
  cracked: {
    tex: String.raw`\begin{gathered}b = \frac{3H - w\,b^2/2}{N_R}\,h_R\end{gathered}`,
    symbols: [DEPTH, PUSH, STONE, AT_CRACK, CRACK],
  },
  crack: {
    tex: String.raw`\begin{gathered}h_R = h + y_0 - y_R \\ y_R = \frac{\tfrac{2}{3}V\,b + H\,y_0}{H - w\,b^2/6}\end{gathered}`,
    symbols: [CRACK, HEIGHT, ABOVE, { tex: "y_R", key: "buttress_yR", unit: "m" }, EDGE, DEPTH, PUSH, STONE],
  },
  turned: {
    tex: String.raw`\begin{gathered}\tan\alpha = \frac{H}{P + w\,b\,y_0 + V} \\ V = \frac{G_B}{2} + H\,\frac{r}{\ell}\end{gathered}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "buttress_alpha", unit: "°" },
      PUSH,
      PINNACLE,
      STONE,
      DEPTH,
      ABOVE,
      EDGE,
      { tex: "G_B", key: "buttress_GB", unit: "kN" },
      { tex: "r", key: "buttress_r", unit: "m" },
      { tex: String.raw`\ell`, key: "buttress_l", unit: "m" },
    ],
  },
  bearing: {
    tex: String.raw`\begin{gathered}x = 3u = \frac{3M}{N} \\ \Delta N = w\,x\,\Delta y \\ \Delta M = \left(\frac{w\,x^2}{2} - H\right)\Delta y\end{gathered}`,
    symbols: [
      { tex: "x", key: "buttress_x", unit: "m" },
      { tex: "u", key: "buttress_u", unit: "m" },
      { tex: "M", key: "buttress_M", unit: "kN·m" },
      { tex: "N", key: "buttress_N", unit: "kN" },
      STONE,
      { tex: "y", key: "buttress_y", unit: "m" },
      PUSH,
    ],
  },
  limit: {
    tex: String.raw`\begin{aligned}H\,h &= w\,b\,(h + y_0)\,\tfrac{b}{2} + P\,\tfrac{b}{2} \\ &\quad + V\,b - w\,\tfrac{b\,h_R}{2}\cdot\tfrac{2b}{3}\end{aligned}`,
    symbols: [PUSH, HEIGHT, STONE, DEPTH, ABOVE, PINNACLE, EDGE, CRACK],
  },
});
