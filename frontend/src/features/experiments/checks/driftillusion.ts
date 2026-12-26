import { exhibitChecks } from "../check-types";
import cases from "./driftillusion.json";

const D = { tex: "D", key: "driftillusion_D" };
const F = { tex: "f", key: "driftillusion_f" };

export const CHECKS = exhibitChecks(cases, {
  straight: {
    tex: String.raw`\begin{aligned} D &= -0.1 - 0.4 + 0.2 + 0.3 \\ &= 0 \end{aligned}`,
    symbols: [D],
  },
  valley: {
    tex: String.raw`\begin{aligned} D = &-f(0.125) - f(0.375) \\ &+ f(0.125) + f(0.375) \end{aligned}`,
    symbols: [D, F],
  },
  opposite: {
    tex: String.raw`\operatorname{sgn} D = -1`,
    symbols: [{ tex: String.raw`\operatorname{sgn} D`, key: "driftillusion_sgn" }],
  },
  as_strong: {
    tex: String.raw`\frac{D(0.5,\,1)}{D(0,\,0.5)} = -1`,
    symbols: [{ tex: String.raw`D(g_1,\,g_2)`, key: "driftillusion_Dg" }],
  },
  accelerating: {
    tex: String.raw`\operatorname{sgn} D = -1`,
    symbols: [{ tex: String.raw`\operatorname{sgn} D`, key: "driftillusion_sgn" }],
  },
  by_hand: {
    tex: String.raw`\begin{aligned} D = \frac{1}{\arctan 3} \big(&\arctan 0.6 \\ {}+{} &\arctan 0.9 \\ {}-{} &\arctan 0.3 \\ {}-{} &\arctan 1.2\big) \end{aligned}`,
    symbols: [D],
  },
});
