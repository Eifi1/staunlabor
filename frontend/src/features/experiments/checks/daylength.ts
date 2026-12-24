import { exhibitChecks } from "../check-types";
import cases from "./daylength.json";

export const CHECKS = exhibitChecks(cases, {
  mean: {
    tex: String.raw`\Delta T = T\,\frac{M}{I\,\omega}`,
    symbols: [
      { tex: String.raw`\Delta T`, key: "daylength_dT", unit: "s" },
      { tex: "T", key: "daylength_T", unit: "s" },
      { tex: "M", key: "daylength_M", unit: "kg·m²/s" },
      { tex: "I", key: "daylength_I", unit: "kg·m²" },
      { tex: String.raw`\omega`, key: "daylength_omega", unit: "rad/s" },
    ],
  },
  wind: {
    tex: String.raw`k = \frac{u}{\Delta T}`,
    symbols: [
      { tex: "k", key: "daylength_k", unit: "m/(s·ms)" },
      { tex: "u", key: "daylength_u", unit: "m/s" },
      { tex: String.raw`\Delta T`, key: "daylength_dT", unit: "ms" },
    ],
  },
  august: {
    tex: String.raw`\begin{aligned} \Delta T &= 0.34\cos\frac{2\pi \cdot 185}{365} \\ &\quad + 0.29\cos\frac{4\pi \cdot 91}{365} \end{aligned}`,
    symbols: [{ tex: String.raw`\Delta T`, key: "daylength_dTa", unit: "ms" }],
  },
  calm: {
    tex: String.raw`U = -n\,T\,\frac{M}{I\,\omega}`,
    symbols: [
      { tex: "U", key: "daylength_U", unit: "s" },
      { tex: "n", key: "daylength_n" },
      { tex: "T", key: "daylength_T", unit: "s" },
      { tex: "M", key: "daylength_M", unit: "kg·m²/s" },
      { tex: "I", key: "daylength_I", unit: "kg·m²" },
      { tex: String.raw`\omega`, key: "daylength_omega", unit: "rad/s" },
    ],
  },
  ground: {
    tex: String.raw`b = -v\,T\,\frac{M}{I\,\omega}`,
    symbols: [
      { tex: "b", key: "daylength_b", unit: "m" },
      { tex: "v", key: "daylength_v", unit: "m/s" },
      { tex: "T", key: "daylength_T", unit: "s" },
      { tex: "M", key: "daylength_M", unit: "kg·m²/s" },
      { tex: "I", key: "daylength_I", unit: "kg·m²" },
      { tex: String.raw`\omega`, key: "daylength_omega", unit: "rad/s" },
    ],
  },
  clock: {
    tex: String.raw`\begin{aligned} U &= 22\sin\alpha - 12\cos\alpha \\ &\quad - 6\sin 2\alpha + 7\cos 2\alpha \\ S &= U_{\max} - U_{\min} \end{aligned}`,
    symbols: [
      { tex: "U", key: "daylength_U", unit: "ms" },
      { tex: String.raw`\alpha`, key: "daylength_alpha", unit: "rad" },
      { tex: "S", key: "daylength_S", unit: "ms" },
    ],
  },
});
