import { exhibitChecks } from "../check-types";
import cases from "./chain.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  steady: {
    tex: String.raw`\frac{h_2}{h_1} = \frac{\alpha}{1 - \alpha - \beta}, \qquad h_1 = 1\ \text{m}, \quad \alpha = 0.12, \quad \beta = 0.11`,
    symbols: [
      { tex: "h_2", key: "chain_h2", unit: "m" },
      { tex: "h_1", key: "chain_h1", unit: "m" },
      { tex: String.raw`\alpha`, key: "chain_alpha" },
      { tex: String.raw`\beta`, key: "chain_beta" },
    ],
  },
  speed: {
    tex: String.raw`v^2 = \frac{h_1\,g}{1 - \alpha - \beta}, \qquad h_1 = 1.8\ \text{m}, \quad \alpha = 0.12, \quad \beta = 0.11`,
    symbols: [
      { tex: "v", key: "chain_v", unit: "m/s" },
      { tex: "h_1", key: "chain_h1", unit: "m" },
      G,
      { tex: String.raw`\alpha`, key: "chain_alpha" },
      { tex: String.raw`\beta`, key: "chain_beta" },
    ],
  },
  classical: {
    tex: String.raw`\frac{KE}{PE} = \frac{\tfrac12 v^2}{g\,h_1} = \frac{1}{2\,(1 - \alpha - \beta)}, \qquad \alpha = \beta = 0`,
    symbols: [
      { tex: String.raw`KE/PE`, key: "chain_energy" },
      { tex: "v", key: "chain_v", unit: "m/s" },
      G,
      { tex: "h_1", key: "chain_h1", unit: "m" },
      { tex: String.raw`\alpha`, key: "chain_alpha" },
      { tex: String.raw`\beta`, key: "chain_beta" },
    ],
  },
  three_beads: {
    tex: String.raw`\alpha = \tfrac12\left(1 - \frac{I}{\tfrac14\,m b^2}\right), \quad I = 2\cdot\frac{m}{3}\left(\frac{b}{2}\right)^2 = \frac{m b^2}{6}, \qquad h_2 = h_1\,\frac{\alpha}{1 - \alpha}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "chain_alpha" },
      { tex: "I", key: "chain_I", unit: "kg·m²" },
      { tex: "m", key: "chain_mass", unit: "kg" },
      { tex: "b", key: "chain_b", unit: "m" },
      { tex: "h_2", key: "chain_h2", unit: "m" },
      { tex: "h_1", key: "chain_h1", unit: "m" },
    ],
  },
  linear_fit: {
    tex: String.raw`h_2 = 0.14\,h_1, \qquad h_1 = 1\ \text{m}`,
    symbols: [
      { tex: "h_2", key: "chain_h2", unit: "m" },
      { tex: "h_1", key: "chain_h1", unit: "m" },
    ],
  },
  measured_speed: {
    tex: String.raw`\frac{V}{V_\text{free-fall}} = 0.69 \pm 0.03, \qquad V_\text{free-fall} = \sqrt{2 g\,h_\text{below}}, \quad h_\text{below} = 2.35\ \text{m}, \quad \frac{h_\text{above}}{h_\text{below}} = 0.12`,
    symbols: [
      { tex: "V", key: "chain_V", unit: "m/s" },
      { tex: String.raw`V_\text{free-fall}`, key: "chain_free_fall", unit: "m/s" },
      G,
      { tex: String.raw`h_\text{below}`, key: "chain_h1", unit: "m" },
      { tex: String.raw`h_\text{above}`, key: "chain_h2", unit: "m" },
    ],
  },
});
