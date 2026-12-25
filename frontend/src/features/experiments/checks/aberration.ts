import { exhibitChecks } from "../check-types";
import cases from "./aberration.json";

export const CHECKS = exhibitChecks(cases, {
  constant: {
    tex: String.raw`\kappa = \arcsin\frac{v}{c}`,
    symbols: [
      { tex: String.raw`\kappa`, key: "aberration_kappa", unit: "″" },
      { tex: "v", key: "aberration_v", unit: "km/s" },
      { tex: "c", key: "aberration_c", unit: "km/s" },
    ],
  },
  eltanin: {
    tex: String.raw`H = 2\kappa\,\left|\sin\beta\right|, \qquad \beta = 74.92^\circ`,
    symbols: [
      { tex: "H", key: "aberration_H", unit: "″" },
      { tex: String.raw`\kappa`, key: "aberration_kappa", unit: "″" },
      { tex: String.raw`\beta`, key: "aberration_beta", unit: "°" },
    ],
  },
  camel: {
    tex: String.raw`H = 2\kappa\,\left|\sin\beta\right|, \qquad \beta = 28.14^\circ`,
    symbols: [
      { tex: "H", key: "aberration_H", unit: "″" },
      { tex: String.raw`\kappa`, key: "aberration_kappa", unit: "″" },
      { tex: String.raw`\beta`, key: "aberration_beta", unit: "°" },
    ],
  },
  bradley: {
    tex: String.raw`t = \frac{T}{2\pi} \cdot \frac{1}{10\,210}`,
    symbols: [
      { tex: "t", key: "aberration_t", unit: "min" },
      { tex: "T", key: "aberration_T", unit: "min" },
    ],
  },
  sunlight: {
    tex: String.raw`t = \frac{T}{2\pi}\,\frac{v}{c}`,
    symbols: [
      { tex: "t", key: "aberration_t", unit: "min" },
      { tex: "T", key: "aberration_T", unit: "min" },
      { tex: "v", key: "aberration_v", unit: "km/s" },
      { tex: "c", key: "aberration_c", unit: "km/s" },
    ],
  },
  march: {
    tex: String.raw`\begin{aligned} d &= 79 + \frac{\lambda + 90^\circ - 360^\circ}{360^\circ} \cdot 365.25 \\ \tan\lambda &= \frac{\sin\alpha\,\cos\varepsilon + \tan\delta\,\sin\varepsilon}{\cos\alpha} \end{aligned}`,
    symbols: [
      { tex: "d", key: "aberration_day" },
      { tex: String.raw`\lambda`, key: "aberration_lambda", unit: "°" },
      { tex: String.raw`\alpha, \delta`, key: "aberration_place", unit: "°" },
      { tex: String.raw`\varepsilon`, key: "aberration_eps", unit: "°" },
    ],
  },
});
