import { exhibitChecks } from "../check-types";
import cases from "./metamer.json";

export const CHECKS = exhibitChecks(cases, {
  red_lamp: {
    tex: String.raw`x = \frac{\bar x}{\bar x + \bar y + \bar z}`,
    symbols: [
      { tex: "x", key: "metamer_x" },
      { tex: String.raw`\bar x, \bar y, \bar z`, key: "metamer_sens" },
    ],
  },
  green_share: {
    tex: String.raw`\begin{aligned} Y &= 0.2627\,r + 0.6780\,g \\ &\quad + 0.0593\,b \end{aligned}`,
    symbols: [
      { tex: "Y", key: "metamer_Y" },
      { tex: "r, g, b", key: "metamer_rgb" },
    ],
  },
  lemon: {
    tex: String.raw`Y = \frac{\sum_\lambda D\,R\,\bar y}{\sum_\lambda D\,\bar y}`,
    symbols: [
      { tex: "Y", key: "metamer_Y" },
      { tex: "D", key: "metamer_D" },
      { tex: "R", key: "metamer_R" },
      { tex: String.raw`\bar y`, key: "metamer_ybar" },
    ],
  },
  white: {
    tex: String.raw`S = 91.82 \cdot \frac{1 - x - y}{y}`,
    symbols: [
      { tex: "S", key: "metamer_S" },
      { tex: "x, y", key: "metamer_xy" },
    ],
  },
  pure_yellow: {
    tex: String.raw`\begin{aligned} r &= 1.717\,X - 0.356\,Y \\ &\quad - 0.253\,Z \\ g &= -0.667\,X + 1.616\,Y \\ &\quad + 0.016\,Z \end{aligned}`,
    symbols: [
      { tex: "r, g", key: "metamer_rg" },
      { tex: "X, Y, Z", key: "metamer_XYZ" },
    ],
  },
  missing_red: {
    tex: String.raw`\begin{aligned} r &= 1.717\,X - 0.356\,Y \\ &\quad - 0.253\,Z \\ g &= -0.667\,X + 1.616\,Y \\ &\quad + 0.016\,Z \end{aligned}`,
    symbols: [
      { tex: "r, g", key: "metamer_rg" },
      { tex: "X, Y, Z", key: "metamer_XYZ" },
    ],
  },
});
