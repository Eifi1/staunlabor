import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./pisa.json";

const FS: CheckSymbol = { tex: "FS", key: "pisa_FS" };
const E: CheckSymbol = { tex: "E'", key: "pisa_E", unit: "MN/m²" };
const D: CheckSymbol = { tex: "D", key: "pisa_D", unit: "m" };
const W: CheckSymbol = { tex: "W", key: "pisa_W", unit: "MN" };
const H: CheckSymbol = { tex: "h", key: "pisa_h", unit: "m" };
const ALPHA: CheckSymbol = { tex: String.raw`\alpha`, key: "pisa_alpha", unit: "°" };

export const CHECKS = exhibitChecks(cases, {
  safety: {
    tex: String.raw`\begin{aligned} FS &= \frac{E'\, D^3}{6\, W h}, \\ E' &= 2.85\ \text{MN/m}^2, \\ D &= 19.6\ \text{m}, \quad h = 22.6\ \text{m}, \\ W &= 141.8\ \text{MN} \end{aligned}`,
    symbols: [FS, E, D, W, H],
  },
  moment: {
    tex: String.raw`M = W h \sin\alpha`,
    symbols: [{ tex: "M", key: "pisa_M", unit: "MNm" }, W, H, ALPHA],
  },
  south: {
    tex: String.raw`p_S = \frac{4W}{\pi D^2}\left(1 + \frac{8\, h \sin\alpha}{D}\right)`,
    symbols: [{ tex: "p_S", key: "pisa_pS", unit: "MPa" }, W, D, H, ALPHA],
  },
  edge: {
    tex: String.raw`\tan\alpha_K = \frac{D}{2h}`,
    symbols: [{ tex: String.raw`\alpha_K`, key: "pisa_alphaK", unit: "°" }, D, H],
  },
  critical: {
    tex: String.raw`\begin{gathered} H_c = H \sqrt{FS} \\ H = 58.36\ \text{m} \end{gathered}`,
    symbols: [{ tex: "H_c", key: "pisa_Hc", unit: "m" }, { tex: "H", key: "pisa_H", unit: "m" }, FS],
  },
  rest: {
    tex: String.raw`\alpha = \alpha_0 + \frac{\sin\alpha}{FS}, \qquad \alpha_0 = 1^\circ`,
    symbols: [
      { tex: String.raw`\alpha`, key: "pisa_alpha", unit: "rad" },
      { tex: String.raw`\alpha_0`, key: "pisa_alpha0", unit: "rad" },
      FS,
    ],
  },
});
