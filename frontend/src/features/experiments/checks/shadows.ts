import { exhibitChecks } from "../check-types";
import cases from "./shadows.json";

export const CHECKS = exhibitChecks(cases, {
  curve: {
    tex: String.raw`V = 1.055\,C^{1/2.4} - 0.055, \qquad C = 0.5`,
    symbols: [
      { tex: "V", key: "shd_v" },
      { tex: "C", key: "shd_c" },
    ],
  },
  white: {
    tex: String.raw`(R, G, B) = (1, 1, 1): \quad x = \frac{X}{X + Y + Z} = 0.3127`,
    symbols: [
      { tex: "x", key: "shd_x" },
      { tex: "X, Y, Z", key: "shd_xyz" },
    ],
  },
  luminance: {
    tex: String.raw`Y = Y_R + Y_G = 0.2126 + 0.7152`,
    symbols: [
      { tex: "Y", key: "shd_y" },
      { tex: "Y_R, Y_G", key: "shd_yrg" },
    ],
  },
  orange: {
    tex: String.raw`x_\text{mix} = \frac{\frac{x_1}{y_1}L_1 + \frac{x_2}{y_2}L_2}{\frac{L_1}{y_1} + \frac{L_2}{y_2}}, \qquad L_1 = 0.2126, \quad L_2 = \tfrac14 \cdot 0.7152`,
    symbols: [
      { tex: String.raw`x_\text{mix}`, key: "shd_xmix" },
      { tex: "x_1, y_1;\\; x_2, y_2", key: "shd_xy12" },
      { tex: "L_1, L_2", key: "shd_l12" },
    ],
  },
  position: {
    tex: String.raw`y_1 = \frac{f}{x_3}\,x_1, \qquad f = L = 2\ \text{m}, \quad x_3 = L - d = 1\ \text{m}`,
    symbols: [
      { tex: "y_1", key: "shd_image", unit: "m" },
      { tex: "x_1", key: "shd_point", unit: "m" },
      { tex: "f", key: "shd_f", unit: "m" },
      { tex: "x_3", key: "shd_x3", unit: "m" },
    ],
  },
  penumbra: {
    tex: String.raw`p = D\,\frac{d}{L - d} = 5\ \text{cm} \cdot \frac{1\ \text{m}}{2\ \text{m} - 1\ \text{m}}`,
    symbols: [
      { tex: "p", key: "shd_p", unit: "m" },
      { tex: "D", key: "shd_lamp", unit: "m" },
      { tex: "d", key: "shd_d", unit: "m" },
      { tex: "L", key: "shd_l", unit: "m" },
    ],
  },
});
