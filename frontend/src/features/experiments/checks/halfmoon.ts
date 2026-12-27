import { exhibitChecks } from "../check-types";
import cases from "./halfmoon.json";

const ANGLE = { tex: String.raw`\alpha`, key: "halfmoon_alpha", unit: "°" };
const MISSING = { tex: String.raw`\Delta m`, key: "halfmoon_dm", unit: "mag" };
const LIGHT = { tex: "M", key: "halfmoon_M" };

export const CHECKS = exhibitChecks(cases, {
  quarter: { tex: String.raw`\Delta m = -2.5\,\lg M(90^\circ)`, symbols: [MISSING, LIGHT] },
  chalk: {
    tex: String.raw`K = \frac{\sin\alpha + (\pi - \alpha)\cos\alpha}{\pi}`,
    symbols: [
      { tex: "K", key: "halfmoon_K" },
      { tex: String.raw`\alpha`, key: "halfmoon_alpha_rad", unit: "rad" },
    ],
  },
  second_curve: {
    tex: String.raw`\begin{gathered} M = 10^{-0.4\,\Delta m}, \\ \Delta m = 0.026\,\alpha + 4\cdot10^{-9}\,\alpha^4 \end{gathered}`,
    symbols: [LIGHT, MISSING, ANGLE],
  },
  half_light: {
    tex: String.raw`\begin{gathered} 0.026\,\alpha + 4\cdot10^{-9}\,\alpha^4 \\ {} = 2.5\,\lg 2, \\ d = \frac{\alpha}{360^\circ}\,S \end{gathered}`,
    symbols: [ANGLE, { tex: "d", key: "halfmoon_d", unit: "d" }, { tex: "S", key: "halfmoon_S", unit: "d" }],
  },
  last_degrees: {
    tex: String.raw`R = \frac{M(0^\circ)\,Z(0^\circ)}{M(4^\circ)\,Z(4^\circ)}`,
    symbols: [{ tex: "R", key: "halfmoon_R" }, LIGHT, { tex: "Z", key: "halfmoon_Z" }],
  },
  lux: {
    tex: String.raw`\begin{gathered} E = 10.76\cdot10^{-0.4\,(m + 16.57)}, \\ m = -12.73 \end{gathered}`,
    symbols: [
      { tex: "E", key: "halfmoon_E", unit: "lx" },
      { tex: "m", key: "halfmoon_m", unit: "mag" },
    ],
  },
});
