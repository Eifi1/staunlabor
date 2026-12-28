import { exhibitChecks } from "../check-types";
import cases from "./corrugated.json";

const AREA = { tex: "I", key: "corrugated_I", unit: "mm⁴" };
const WALLS = { tex: "n", key: "corrugated_n" };
const WALL = { tex: "s", key: "corrugated_s", unit: "mm" };
const THICK = { tex: "t", key: "corrugated_t", unit: "mm" };
const HEIGHT = { tex: "h", key: "corrugated_h", unit: "mm" };
const LEAN = { tex: String.raw`\theta`, key: "corrugated_theta", unit: "°" };
const SAG = { tex: "w", key: "corrugated_w", unit: "mm" };
const OWN = { tex: "q", key: "corrugated_q", unit: "N/m" };
const GAP = { tex: "L", key: "corrugated_L", unit: "m" };
const STIFF = { tex: "E", key: "corrugated_E", unit: "GPa" };
const ACROSS = { tex: String.raw`E_\text{q}`, key: "corrugated_Eq", unit: "GPa" };
const POISSON = { tex: String.raw`\nu^2`, key: "corrugated_nu" };
const LOAD = { tex: "F", key: "corrugated_F", unit: "N" };
const BUCKLING = { tex: String.raw`\sigma_\text{b}`, key: "corrugated_sigmab", unit: "MPa" };
const STRENGTH = { tex: String.raw`\sigma_\text{d}`, key: "corrugated_sigmad", unit: "MPa" };
const EDGE = { tex: "c", key: "corrugated_c", unit: "mm" };

export const CHECKS = exhibitChecks(cases, {
  zigzag: {
    tex: String.raw`I = \frac{n\,s\,t}{12}\left(h^2 + t^2\cos^2\theta\right)`,
    symbols: [AREA, WALLS, WALL, THICK, HEIGHT, LEAN],
  },
  own_weight: { tex: String.raw`w = \frac{5\,q\,L^4}{384\,E\,I}`, symbols: [SAG, OWN, GAP, STIFF, AREA] },
  load: { tex: String.raw`w = \frac{F\,L^3}{48\,E\,I}`, symbols: [SAG, LOAD, GAP, STIFF, AREA] },
  buckling: {
    tex: String.raw`\sigma_\text{b} = \frac{23.9\,\pi^2\sqrt{E\,E_\text{q}}}{12\,(1-\nu^2)}\left(\frac{t}{s}\right)^2`,
    symbols: [BUCKLING, STIFF, ACROSS, POISSON, THICK, WALL],
  },
  crushing: {
    tex: String.raw`\frac{F\,L}{4} + \frac{q\,L^2}{8} = \frac{\sigma_\text{d}\,I}{c}`,
    symbols: [LOAD, GAP, OWN, STRENGTH, AREA, EDGE],
  },
  best: {
    tex: String.raw`\begin{gathered} \frac{F\,L}{4} + \frac{q\,L^2}{8} = M \\ M = \min\left(\frac{\sigma_\text{d}\,I}{c},\ \frac{2\,\sigma_\text{b}\,I}{h}\right) \end{gathered}`,
    symbols: [LOAD, GAP, OWN, { tex: "M", key: "corrugated_M", unit: "N·m" }, STRENGTH, BUCKLING, AREA, EDGE, HEIGHT],
  },
});
