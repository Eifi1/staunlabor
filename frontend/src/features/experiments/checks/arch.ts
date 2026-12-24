import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./arch.json";
import { MASS } from "./symbols";

const THICKNESS: CheckSymbol = { tex: "t", key: "arch_thickness", unit: "m" };
const ARCH_RADIUS: CheckSymbol = { tex: "R", key: "arch_radius", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  milankovitch: {
    tex: String.raw`\frac{t}{R} \ge 0.1075`,
    symbols: [THICKNESS, ARCH_RADIUS],
  },
  chain_push: {
    tex: String.raw`\frac{H}{W} = \frac{T_0}{2\,w\,a\sinh(c/a)} = \frac{1}{2\sinh(c/a)}, \qquad T_0 = w\,a, \qquad a\left(\cosh\frac{c}{a} - 1\right) = h`,
    symbols: [
      { tex: "H", key: "push", unit: "N" },
      { tex: "W", key: "arch_weight", unit: "N" },
      { tex: "T_0", key: "arch_T0", unit: "N" },
      { tex: "w", key: "w_length", unit: "N/m" },
      { tex: "a", key: "a_chain", unit: "m" },
      { tex: "c", key: "half_span", unit: "m" },
      { tex: "h", key: "rise", unit: "m" },
    ],
  },
  weight: {
    tex: String.raw`m = \rho\,d\,N\cdot\tfrac12\left(R_+^2 - R_-^2\right)\sin\frac{\pi}{N}, \qquad R_\pm = R \pm \frac{t}{2}`,
    symbols: [
      MASS,
      { tex: String.raw`\rho`, key: "arch_density", unit: "kg/m³" },
      { tex: "d", key: "arch_depth", unit: "m" },
      { tex: "N", key: "stones" },
      { tex: String.raw`R_\pm`, key: "R_pm", unit: "m" },
      ARCH_RADIUS,
      THICKNESS,
    ],
  },
});
