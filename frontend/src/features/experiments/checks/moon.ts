import { exhibitChecks } from "../check-types";
import cases from "./moon.json";

export const CHECKS = exhibitChecks(cases, {
  earth: {
    tex: String.raw`\begin{gathered} v^* = \sqrt{\mathrm{Fr}^*\,g\,L}, \\ \mathrm{Fr}^* = C\,G^{k} \end{gathered}`,
    symbols: [
      { tex: "v^*", key: "moon_vstar", unit: "m/s" },
      { tex: String.raw`\mathrm{Fr}^*`, key: "moon_frstar" },
      { tex: "g", key: "moon_g", unit: "m/s²" },
      { tex: "L", key: "moon_L", unit: "m" },
      { tex: "C", key: "moon_C" },
      { tex: "G", key: "moon_G" },
      { tex: "k", key: "moon_k" },
    ],
  },
  moon: {
    tex: String.raw`\mathrm{Fr}^* = C\,G^{k}, \quad G = \tfrac16`,
    symbols: [
      { tex: String.raw`\mathrm{Fr}^*`, key: "moon_frstar" },
      { tex: "C", key: "moon_C" },
      { tex: "G", key: "moon_G" },
      { tex: "k", key: "moon_k" },
    ],
  },
  mars: {
    tex: String.raw`v^* = \sqrt{C\,G^{k}\,g\,L}`,
    symbols: [
      { tex: "v^*", key: "moon_vstar", unit: "m/s" },
      { tex: "C", key: "moon_C" },
      { tex: "G", key: "moon_G" },
      { tex: "k", key: "moon_k" },
      { tex: "g", key: "moon_g", unit: "m/s²" },
      { tex: "L", key: "moon_L", unit: "m" },
    ],
  },
  limit: {
    tex: String.raw`\frac{v^2}{L} = g, \qquad v_{\max} = \sqrt{g\,L}`,
    symbols: [
      { tex: "v", key: "moon_v", unit: "m/s" },
      { tex: "L", key: "moon_L", unit: "m" },
      { tex: "g", key: "moon_g", unit: "m/s²" },
      { tex: String.raw`v_{\max}`, key: "moon_vmax", unit: "m/s" },
    ],
  },
  jump_height: {
    tex: String.raw`h = \frac{w^2}{2\,g}`,
    symbols: [
      { tex: "h", key: "moon_h", unit: "m" },
      { tex: "w", key: "moon_w", unit: "m/s" },
      { tex: "g", key: "moon_g", unit: "m/s²" },
    ],
  },
  jump_time: {
    tex: String.raw`t = \frac{2\,w}{g}`,
    symbols: [
      { tex: "t", key: "moon_t", unit: "s" },
      { tex: "w", key: "moon_w", unit: "m/s" },
      { tex: "g", key: "moon_g", unit: "m/s²" },
    ],
  },
});
