import { exhibitChecks } from "../check-types";
import cases from "./pupil.json";

export const CHECKS = exhibitChecks(cases, {
  demonstration: {
    tex: String.raw`D = D_{SD}(F) + (y - y_0)\left[0.021323 - 0.0095623\,D_{SD}(F)\right], \qquad D_{SD}(F) = 7.75 - 5.75\,\frac{(F/846)^{0.41}}{(F/846)^{0.41} + 2}, \qquad F = L\,\pi\left(\frac{\theta}{2}\right)^2 M(e)`,
    symbols: [
      { tex: "D", key: "pupil_D", unit: "mm" },
      { tex: "D_{SD}", key: "pupil_Dsd", unit: "mm" },
      { tex: "F", key: "pupil_F", unit: "cd·°²/m²" },
      { tex: "y", key: "pupil_y", unit: "a" },
      { tex: "y_0", key: "pupil_y0", unit: "a" },
      { tex: "L", key: "pupil_L", unit: "cd/m²" },
      { tex: String.raw`\theta`, key: "pupil_theta", unit: "°" },
      { tex: "M(e)", key: "pupil_M" },
      { tex: "e", key: "pupil_e" },
    ],
  },
  one_eye: {
    tex: String.raw`F = L\,a\,M(e), \quad M(1) = 0.1,\ M(2) = 1 \qquad\Rightarrow\qquad D(100\ \text{cd/m}^2,\ e = 1) = D(10\ \text{cd/m}^2,\ e = 2)`,
    symbols: [
      { tex: "F", key: "pupil_F", unit: "cd·°²/m²" },
      { tex: "L", key: "pupil_L", unit: "cd/m²" },
      { tex: "a", key: "pupil_a", unit: "°²" },
      { tex: "M(e)", key: "pupil_M" },
      { tex: "e", key: "pupil_e" },
      { tex: "D", key: "pupil_D", unit: "mm" },
    ],
  },
  winn: {
    tex: String.raw`D_W = b + s\,y = 8.046\ \text{mm} - 0.043\ \tfrac{\text{mm}}{\text{a}} \cdot 50\ \text{a}, \qquad \frac{1\ \text{mm}}{\sqrt{91}}`,
    symbols: [
      { tex: "D_W", key: "pupil_Dw", unit: "mm" },
      { tex: "b", key: "pupil_b", unit: "mm" },
      { tex: "s", key: "pupil_s", unit: "mm/a" },
      { tex: "y", key: "pupil_y", unit: "a" },
    ],
  },
  troland: {
    tex: String.raw`T = L \cdot p, \qquad p = \frac{\pi\,d^2}{4}`,
    symbols: [
      { tex: "T", key: "pupil_T", unit: "Td" },
      { tex: "L", key: "pupil_L", unit: "cd/m²" },
      { tex: "p", key: "pupil_p", unit: "mm²" },
      { tex: "d", key: "pupil_d", unit: "mm" },
    ],
  },
  span: {
    tex: String.raw`k = \frac{p_0}{p_1} = \left(\frac{d(10^{-4}\ \text{cd/m}^2)}{d(10^{4}\ \text{cd/m}^2)}\right)^2`,
    symbols: [
      { tex: "k", key: "pupil_k" },
      { tex: "p_0, p_1", key: "pupil_p01", unit: "mm²" },
      { tex: "d", key: "pupil_d", unit: "mm" },
    ],
  },
  fit: {
    tex: String.raw`\log_{10} T \approx s_T \log_{10} L + b_T, \qquad s_T = \frac{\sum_i (x_i - \bar x)(y_i - \bar y)}{\sum_i (x_i - \bar x)^2}, \qquad x_i = -4 + \frac{i}{10},\ i = 0 \ldots 80`,
    symbols: [
      { tex: "T", key: "pupil_T", unit: "Td" },
      { tex: "L", key: "pupil_L", unit: "cd/m²" },
      { tex: "s_T", key: "pupil_slope" },
      { tex: "b_T", key: "pupil_intercept" },
      { tex: String.raw`x_i, y_i`, key: "pupil_xy" },
    ],
  },
});
