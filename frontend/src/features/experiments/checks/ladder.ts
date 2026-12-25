import { exhibitChecks } from "../check-types";
import cases from "./ladder.json";

const ALPHA = { tex: String.raw`\alpha`, key: "ladder_alpha", unit: "°" };
const MU = { tex: String.raw`\mu_{\text{n}}`, key: "ladder_need" };

export const CHECKS = exhibitChecks(cases, {
  friction: {
    tex: String.raw`\mu_{\text{n}} = \frac{1}{2\tan\alpha}, \qquad \alpha = 53^\circ`,
    symbols: [MU, ALPHA],
  },
  push: {
    tex: String.raw`P = \frac{G}{2\tan\alpha}, \qquad G = 400\ \text{N}`,
    symbols: [{ tex: "P", key: "ladder_push", unit: "N" }, { tex: "G", key: "ladder_weight", unit: "N" }, ALPHA],
  },
  wall: {
    tex: String.raw`\begin{aligned} \mu_{\text{n}} &= \frac{\tfrac12}{\tan\alpha + \tfrac12\,\mu_{\text{w}}}, \\ \alpha &= 70^\circ, \quad \mu_{\text{w}} = 1.19 \end{aligned}`,
    symbols: [MU, ALPHA, { tex: String.raw`\mu_{\text{w}}`, key: "ladder_wall" }],
  },
  flatter: {
    tex: String.raw`\frac{\mu_{\text{n}}(65^\circ)}{\mu_{\text{n}}(75^\circ)} - 1 = \frac{\tan 75^\circ}{\tan 65^\circ} - 1`,
    symbols: [MU],
  },
  halfway: {
    tex: String.raw`\frac{m\,x + \tfrac12 M}{m + M} = \tfrac12 \quad\Rightarrow\quad x = \tfrac12`,
    symbols: [
      { tex: "x", key: "ladder_x" },
      { tex: "m", key: "ladder_m", unit: "kg" },
      { tex: "M", key: "ladder_M", unit: "kg" },
    ],
  },
  four: {
    tex: String.raw`\mu_{\text{n}} = \frac{1}{4}\cdot\frac{m + \tfrac12 M}{m + M}`,
    symbols: [MU, { tex: "m", key: "ladder_m", unit: "kg" }, { tex: "M", key: "ladder_M", unit: "kg" }],
  },
});
