import { exhibitChecks } from "../check-types";
import cases from "./wheelbarrow.json";

const HANDS_UP = { tex: "Y", key: "wheelbarrow_Y", unit: "N" };
const ALONG = { tex: "X", key: "wheelbarrow_X", unit: "N" };
const MASS = { tex: "m", key: "wheelbarrow_m", unit: "kg" };
const GRAVITY = { tex: "g", key: "wheelbarrow_g", unit: "m/s²" };
const PLACE = { tex: "a", key: "wheelbarrow_a", unit: "m" };
const HANDS = { tex: "L", key: "wheelbarrow_L", unit: "m" };
const WHEEL = { tex: "r", key: "wheelbarrow_r", unit: "m" };
const KERB = { tex: "h", key: "wheelbarrow_h", unit: "m" };
const LEAN = { tex: String.raw`\alpha`, key: "wheelbarrow_alpha", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  book: {
    tex: String.raw`\begin{gathered}Y = \frac{m\,g\,a}{L} \\ = \frac{45.0\cdot 9.80\cdot 0.075}{1.02}\ \text{N}\end{gathered}`,
    symbols: [HANDS_UP, MASS, GRAVITY, PLACE, HANDS],
  },
  ground: {
    tex: String.raw`\begin{gathered}N = m\,g - Y \\ = 45.0\cdot 9.80 - 32.4\ \text{N}\end{gathered}`,
    symbols: [{ tex: "N", key: "wheelbarrow_N", unit: "N" }, MASS, GRAVITY, HANDS_UP],
  },
  school: {
    tex: String.raw`\begin{gathered}Y = \frac{m\,g\,a}{L} \\ = \frac{25\cdot 9.8\cdot 0.5}{1.25}\ \text{N}\end{gathered}`,
    symbols: [HANDS_UP, MASS, GRAVITY, PLACE, HANDS],
  },
  step: {
    tex: String.raw`X = \frac{\sqrt{2\,r\,h - h^2}}{r - h}\,m\,g`,
    symbols: [ALONG, WHEEL, KERB, MASS, GRAVITY],
  },
  handles: {
    tex: String.raw`\begin{aligned}X\,(H + r - h)&{} + Y\,(L + d) \\ &= m\,g\,(a + d) \\ X\,H + Y\,L &= m\,g\,a \\ F &= \sqrt{X^2 + Y^2}\end{aligned}`,
    symbols: [
      ALONG,
      { tex: "H", key: "wheelbarrow_H", unit: "m" },
      WHEEL,
      KERB,
      HANDS_UP,
      HANDS,
      { tex: "d", key: "wheelbarrow_d", unit: "m" },
      MASS,
      GRAVITY,
      PLACE,
      { tex: "F", key: "wheelbarrow_F", unit: "N" },
    ],
  },
  least: {
    tex: String.raw`\begin{gathered}F_{\min} = m\,g\,\sin\alpha \\ \cos\alpha = \frac{r - h}{r}\end{gathered}`,
    symbols: [{ tex: String.raw`F_{\min}`, key: "wheelbarrow_Fmin", unit: "N" }, MASS, GRAVITY, LEAN, WHEEL, KERB],
  },
});
