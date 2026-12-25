import { exhibitChecks } from "../check-types";
import cases from "./curling.json";

export const CHECKS = exhibitChecks(cases, {
  speed: {
    tex: String.raw`v_0 = \frac{2\,d}{T}`,
    symbols: [
      { tex: "v_0", key: "curling_v0", unit: "m/s" },
      { tex: "d", key: "curling_d", unit: "m" },
      { tex: "T", key: "curling_T", unit: "s" },
    ],
  },
  ice: {
    tex: String.raw`\mu \approx 0.01`,
    symbols: [{ tex: String.raw`\mu`, key: "curling_mu" }],
  },
  even: {
    tex: String.raw`y = 0`,
    symbols: [{ tex: "y", key: "curling_y", unit: "m" }],
  },
  leaning: {
    tex: String.raw`|a| = \frac{2\,\mu\,h}{r}`,
    symbols: [
      { tex: "a", key: "curling_a" },
      { tex: String.raw`\mu`, key: "curling_mu" },
      { tex: "h", key: "curling_h", unit: "m" },
      { tex: "r", key: "curling_r", unit: "m" },
    ],
  },
  quarter: {
    tex: String.raw`\begin{gathered} y = \frac{r\,\Theta}{4} \\ \Theta = \frac{\omega_0\,T}{1 + \frac{m r^2}{2 I}} \end{gathered}`,
    symbols: [
      { tex: "y", key: "curling_y", unit: "m" },
      { tex: "r", key: "curling_r", unit: "m" },
      { tex: String.raw`\Theta`, key: "curling_Theta", unit: "rad" },
      { tex: String.raw`\omega_0`, key: "curling_w0", unit: "rad/s" },
      { tex: "T", key: "curling_T", unit: "s" },
      { tex: "m", key: "curling_m", unit: "kg" },
      { tex: "I", key: "curling_I", unit: "kg m²" },
    ],
  },
  half: {
    tex: String.raw`\begin{gathered} y = \frac{r\,\Theta}{2} \\ \Theta = \frac{\omega_0\,T}{1 + \frac{m r^2}{I}} \end{gathered}`,
    symbols: [
      { tex: "y", key: "curling_y", unit: "m" },
      { tex: "r", key: "curling_r", unit: "m" },
      { tex: String.raw`\Theta`, key: "curling_Theta", unit: "rad" },
      { tex: String.raw`\omega_0`, key: "curling_w0", unit: "rad/s" },
      { tex: "T", key: "curling_T", unit: "s" },
      { tex: "m", key: "curling_m", unit: "kg" },
      { tex: "I", key: "curling_I", unit: "kg m²" },
    ],
  },
});
