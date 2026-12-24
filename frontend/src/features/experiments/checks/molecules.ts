import { exhibitChecks } from "../check-types";
import cases from "./molecules.json";

export const CHECKS = exhibitChecks(cases, {
  tetra: {
    tex: String.raw`\cos\theta = -\tfrac{1}{3}, \quad \theta = 109.471^\circ`,
    symbols: [{ tex: String.raw`\theta`, key: "molecules_theta", unit: "°" }],
  },
  five: {
    tex: String.raw`U = \frac{6}{\sqrt{2}} + \frac{3}{\sqrt{3}} + \frac{1}{2} = 6.474691`,
    symbols: [{ tex: "U", key: "molecules_U" }],
  },
  water: {
    tex: String.raw`\theta = 104.48^\circ`,
    symbols: [{ tex: String.raw`\theta`, key: "molecules_theta", unit: "°" }],
  },
  ammonia: {
    tex: String.raw`\theta = 106.67^\circ`,
    symbols: [{ tex: String.raw`\theta`, key: "molecules_theta", unit: "°" }],
  },
  seesaw: {
    tex: String.raw`\theta = 87.81^\circ`,
    symbols: [{ tex: String.raw`\theta`, key: "molecules_theta", unit: "°" }],
  },
  arrows: {
    tex: String.raw`\begin{gathered} S = 2\cos\tfrac{\theta}{2} \\ {} = 2\cos 52.24^\circ = 1.2247 \end{gathered}`,
    symbols: [
      { tex: "S", key: "molecules_S" },
      { tex: String.raw`\theta`, key: "molecules_theta", unit: "°" },
    ],
  },
});
