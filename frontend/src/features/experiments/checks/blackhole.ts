import { exhibitChecks } from "../check-types";
import cases from "./blackhole.json";

export const CHECKS = exhibitChecks(cases, {
  edge: {
    tex: String.raw`a_\text{c} = \sqrt{27}\,\frac{G M}{c^2} = \frac{\sqrt{27}}{2}\,r_\text{s}`,
    symbols: [
      { tex: String.raw`a_\text{c}`, key: "blackhole_ac", unit: "m" },
      { tex: "GM", key: "blackhole_GM", unit: "m³/s²" },
      { tex: "c", key: "blackhole_c", unit: "m/s" },
      { tex: String.raw`r_\text{s}`, key: "blackhole_rs", unit: "m" },
    ],
  },
  circle: {
    tex: String.raw`r = \frac{3}{2}\,r_\text{s}`,
    symbols: [
      { tex: "r", key: "blackhole_r", unit: "m" },
      { tex: String.raw`r_\text{s}`, key: "blackhole_rs", unit: "m" },
    ],
  },
  near: {
    tex: String.raw`\begin{gathered} x = 1 - \frac{a_\text{c}}{a}, \\[0.4em] L = \ln \frac{216\,(7 - 4\sqrt3)}{x}, \\[0.4em] \alpha = L - \pi \\ {} + \frac{4\sqrt3 - 17 + 5L}{18}\,x \\[0.4em] {} + \frac{236\sqrt3 - 879 + 205L}{1296}\,x^2 \\[0.4em] {} + \frac{90588\sqrt3 - 321590 + 68145L}{629856}\,x^3 \end{gathered}`,
    symbols: [
      { tex: "x", key: "blackhole_x" },
      { tex: String.raw`a_\text{c}`, key: "blackhole_ac", unit: "m" },
      { tex: "a", key: "blackhole_a", unit: "m" },
      { tex: "L", key: "blackhole_L" },
      { tex: String.raw`\alpha`, key: "blackhole_alpha", unit: "rad" },
    ],
  },
  far: {
    tex: String.raw`\begin{gathered} y = \frac{a_\text{c}}{a}, \\[0.4em] \alpha = \frac{4y}{3\sqrt3} + \frac{5\pi y^2}{36} + \frac{128 y^3}{243\sqrt3} \\[0.4em] {} + \frac{385\pi y^4}{5184} + \frac{3584 y^5}{10935\sqrt3} \end{gathered}`,
    symbols: [
      { tex: "y", key: "blackhole_y" },
      { tex: String.raw`a_\text{c}`, key: "blackhole_ac", unit: "m" },
      { tex: "a", key: "blackhole_a", unit: "m" },
      { tex: String.raw`\alpha`, key: "blackhole_alpha", unit: "rad" },
    ],
  },
  sgra: {
    tex: String.raw`\theta = \frac{\sqrt{27}\;r_\text{s}}{D}, \qquad r_\text{s} = \frac{2\,G M}{c^2}`,
    symbols: [
      { tex: String.raw`\theta`, key: "blackhole_theta", unit: "rad" },
      { tex: String.raw`r_\text{s}`, key: "blackhole_rs", unit: "m" },
      { tex: "D", key: "blackhole_D", unit: "m" },
      { tex: "GM", key: "blackhole_GM", unit: "m³/s²" },
      { tex: "c", key: "blackhole_c", unit: "m/s" },
    ],
  },
  m87: {
    tex: String.raw`\begin{gathered} \theta = 2 \cdot \sqrt{27}\;\theta_\text{g} \\ = 2 \cdot 5.196 \cdot 3.8 = 39.5 \end{gathered}`,
    symbols: [
      { tex: String.raw`\theta`, key: "blackhole_theta", unit: "µas" },
      { tex: String.raw`\theta_\text{g}`, key: "blackhole_thetag", unit: "µas" },
    ],
  },
});
