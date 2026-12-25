import { exhibitChecks } from "../check-types";
import cases from "./barberpole.json";

export const CHECKS = exhibitChecks(cases, {
  high: {
    tex: String.raw`\varepsilon = \arctan\frac{A - 1}{A + 1}`,
    symbols: [
      { tex: String.raw`\varepsilon`, key: "barberpole_eps", unit: "°" },
      { tex: "A", key: "barberpole_A", unit: "" },
    ],
  },
  cells: {
    tex: String.raw`\bar\varepsilon = \frac{1}{N}\sum_{i=1}^{N} \varepsilon_i`,
    symbols: [
      { tex: String.raw`\bar\varepsilon`, key: "barberpole_epsm", unit: "°" },
      { tex: "N", key: "barberpole_N", unit: "" },
      { tex: String.raw`\varepsilon_i`, key: "barberpole_epsi", unit: "°" },
    ],
  },
  round: {
    tex: String.raw`\varphi = 90^\circ - \theta`,
    symbols: [
      { tex: String.raw`\varphi`, key: "barberpole_phi", unit: "°" },
      { tex: String.raw`\theta`, key: "barberpole_theta", unit: "°" },
    ],
  },
  crossed: {
    tex: String.raw`\tan\alpha = \frac{1}{\tan\beta}\cdot\frac{V_1 - V_2}{V_1 + V_2}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "barberpole_alpha", unit: "°" },
      { tex: String.raw`\beta`, key: "barberpole_beta", unit: "°" },
      { tex: "V_1, V_2", key: "barberpole_V12", unit: "cm/s" },
    ],
  },
  pole: {
    tex: String.raw`u = \frac{\pi\,D\tan\theta}{T}`,
    symbols: [
      { tex: "u", key: "barberpole_u", unit: "cm/s" },
      { tex: "D", key: "barberpole_D", unit: "cm" },
      { tex: String.raw`\theta`, key: "barberpole_theta", unit: "°" },
      { tex: "T", key: "barberpole_T", unit: "s" },
    ],
  },
  counted: {
    tex: String.raw`\tan\varphi = \frac{h}{w}`,
    symbols: [
      { tex: String.raw`\varphi`, key: "barberpole_phi", unit: "°" },
      { tex: "h", key: "barberpole_h", unit: "cm" },
      { tex: "w", key: "barberpole_w", unit: "cm" },
    ],
  },
});
