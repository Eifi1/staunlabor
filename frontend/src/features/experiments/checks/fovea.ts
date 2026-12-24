import { exhibitChecks } from "../check-types";
import cases from "./fovea.json";

export const CHECKS = exhibitChecks(cases, {
  slope: {
    tex: String.raw`\frac{S(20^\circ) - S(10^\circ)}{20 - 10} = \frac{55' - 30'}{10}`,
    symbols: [{ tex: "S", key: "fovea_S", unit: "′" }],
  },
  far: {
    tex: String.raw`V = \frac{E_2}{E_2 + E} = \frac{2}{2 + 30} = \frac{1}{16}`,
    symbols: [
      { tex: "V", key: "fovea_V" },
      { tex: "E_2", key: "fovea_E2", unit: "°" },
      { tex: "E", key: "fovea_E", unit: "°" },
    ],
  },
  reach: {
    tex: String.raw`\begin{aligned} h &= \arctan\frac{3}{400} = 25.78' \\ E_h &= \frac{25.78 - 5}{2.5} \end{aligned}`,
    symbols: [
      { tex: "h", key: "fovea_h", unit: "′" },
      { tex: "E_h", key: "fovea_Eh", unit: "°" },
    ],
  },
  crowd: {
    tex: String.raw`\begin{aligned} f &= \arctan\frac{17}{400} = 2.43^\circ \\ E_f &= \frac{f}{0.5} \end{aligned}`,
    symbols: [
      { tex: "f", key: "fovea_f", unit: "°" },
      { tex: "E_f", key: "fovea_Ef", unit: "°" },
    ],
  },
  thumb: {
    tex: String.raw`b = 2\,d\tan 1^\circ`,
    symbols: [
      { tex: "b", key: "fovea_b", unit: "mm" },
      { tex: "d", key: "fovea_d", unit: "mm" },
    ],
  },
  measured: {
    tex: String.raw`S = 5' \cdot 10^{L} = 5' \cdot 10^{0.8}`,
    symbols: [
      { tex: "S", key: "fovea_S", unit: "′" },
      { tex: "L", key: "fovea_L" },
    ],
  },
});
