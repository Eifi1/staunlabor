import { exhibitChecks } from "../check-types";
import cases from "./touch.json";

export const CHECKS = exhibitChecks(cases, {
  plate: {
    tex: String.raw`C = \varepsilon_0\,\varepsilon\,\frac{A}{d}, \qquad \varepsilon = 2, \quad A = \pi\,(4\ \text{mm})^2, \quad d = 1\ \text{mm}`,
    symbols: [
      { tex: "C", key: "touch_C", unit: "pF" },
      { tex: String.raw`\varepsilon_0`, key: "touch_eps0", unit: "F/m" },
      { tex: String.raw`\varepsilon`, key: "touch_eps" },
      { tex: "A", key: "touch_A", unit: "mm²" },
      { tex: "d", key: "touch_d", unit: "mm" },
    ],
  },
  crossing: {
    tex: String.raw`S = C_{xy} - \frac{4\,C_{xy}^2}{4\,C_{xy} + C_f} - C_{xyt}, \qquad C_{xy} = 1\ \text{pF}, \quad C_f = 1.272\ \text{pF}, \quad C_{xyt} = 0.011\ \text{pF}`,
    symbols: [
      { tex: "S", key: "touch_S", unit: "fF" },
      { tex: "C_{xy}", key: "touch_Cxy", unit: "pF" },
      { tex: "C_f", key: "touch_Cf", unit: "pF" },
      { tex: "C_{xyt}", key: "touch_Cxyt", unit: "pF" },
    ],
  },
  glove: {
    tex: String.raw`q = \frac{d/\varepsilon}{d/\varepsilon + d_g/\varepsilon_g} = \frac{1/4}{1/4 + 1/2}`,
    symbols: [
      { tex: "q", key: "touch_q" },
      { tex: "d", key: "touch_d", unit: "mm" },
      { tex: String.raw`\varepsilon`, key: "touch_eps" },
      { tex: "d_g", key: "touch_dg", unit: "mm" },
      { tex: String.raw`\varepsilon_g`, key: "touch_epsg" },
    ],
  },
  wire: {
    tex: String.raw`0.5\ \text{pF} \le \Delta C \le 1.0\ \text{pF}`,
    symbols: [{ tex: String.raw`\Delta C`, key: "touch_dC", unit: "pF" }],
  },
  between: {
    tex: String.raw`x = \frac{S_1 x_1 + S_2 x_2 + S_3 x_3}{S_1 + S_2 + S_3}, \qquad x_{1,2,3} = 17.5,\ 22.5,\ 27.5\ \text{mm}`,
    symbols: [
      { tex: "x", key: "touch_x", unit: "mm" },
      { tex: "S_i", key: "touch_Si", unit: "fF" },
      { tex: "x_i", key: "touch_xi", unit: "mm" },
    ],
  },
  ghosts: {
    tex: String.raw`n = n_x\,n_y = 2 \cdot 2`,
    symbols: [
      { tex: "n", key: "touch_n" },
      { tex: String.raw`n_x,\ n_y`, key: "touch_nxy" },
    ],
  },
});
