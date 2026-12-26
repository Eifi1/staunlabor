import { exhibitChecks } from "../check-types";
import cases from "./retainingwall.json";

const SHARE = { tex: "K", key: "retainingwall_K" };
const PUSH = { tex: "F", key: "retainingwall_F", unit: "kN" };
const SOIL_WEIGHT = { tex: String.raw`\gamma`, key: "retainingwall_gamma", unit: "kN/m³" };
const WATER_WEIGHT = { tex: String.raw`\gamma_w`, key: "retainingwall_gammaw", unit: "kN/m³" };
const LIGHTER = { tex: String.raw`\Gamma`, key: "retainingwall_Gamma", unit: "kN/m³" };
const HEIGHT = { tex: "H", key: "retainingwall_H", unit: "m" };
const LEVEL = { tex: "h", key: "retainingwall_h", unit: "m" };
const FOOT = { tex: "b", key: "retainingwall_b", unit: "m" };
const GRIP = { tex: String.raw`\mu`, key: "retainingwall_mu" };
const WALL = { tex: "W", key: "retainingwall_W", unit: "kN" };

export const CHECKS = exhibitChecks(cases, {
  share: {
    tex: String.raw`K = \tan^2\left(45^\circ - \frac{\varphi}{2}\right)`,
    symbols: [SHARE, { tex: String.raw`\varphi`, key: "retainingwall_phi", unit: "°" }],
  },
  pressure: {
    tex: String.raw`p = \gamma_w\,H`,
    symbols: [{ tex: "p", key: "retainingwall_p", unit: "kPa" }, WATER_WEIGHT, HEIGHT],
  },
  double: {
    tex: String.raw`\frac{F_1}{F_0} = \frac{K\,(\gamma_1 - \gamma_w) + \gamma_w}{K\,\gamma}`,
    symbols: [
      { tex: "F_1", key: "retainingwall_F1", unit: "kN" },
      { tex: "F_0", key: "retainingwall_F0", unit: "kN" },
      SHARE,
      { tex: String.raw`\gamma_1`, key: "retainingwall_gamma1", unit: "kN/m³" },
      WATER_WEIGHT,
      SOIL_WEIGHT,
    ],
  },
  slides: {
    tex: String.raw`S = \frac{\mu\,W}{F}`,
    symbols: [{ tex: "S", key: "retainingwall_S" }, GRIP, WALL, PUSH],
  },
  half: {
    tex: String.raw`\begin{aligned} &\mu\left(W - \tfrac12\,\gamma_w\,h\,b\right) \\ &\quad = \tfrac12\,K\,\gamma\,H^2 + \tfrac12\,\Gamma\,h^2 \end{aligned}`,
    symbols: [GRIP, WALL, WATER_WEIGHT, LEVEL, FOOT, SHARE, SOIL_WEIGHT, HEIGHT, LIGHTER],
  },
  tips: {
    tex: String.raw`\begin{aligned} W\,x &= \tfrac16\left(K\,\gamma\,H^3 + \Gamma\,h^3\right) \\ &\quad + \tfrac13\,\gamma_w\,h\,b^2 \end{aligned}`,
    symbols: [
      WALL,
      { tex: "x", key: "retainingwall_x", unit: "m" },
      SHARE,
      SOIL_WEIGHT,
      HEIGHT,
      LIGHTER,
      LEVEL,
      WATER_WEIGHT,
      FOOT,
    ],
  },
});
