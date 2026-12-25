import { exhibitChecks } from "../check-types";
import cases from "./noisewall.json";

export const CHECKS = exhibitChecks(cases, {
  touch: {
    tex: String.raw`\begin{gathered} \Delta L = 10\,\lg\!\left(3 + \frac{40\,\delta}{\lambda}\right) \\ \delta = 0 \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta L`, key: "noisewall_loss", unit: "dB" },
      { tex: String.raw`\delta`, key: "noisewall_delta", unit: "m" },
      { tex: String.raw`\lambda`, key: "noisewall_lambda", unit: "m" },
    ],
  },
  chart: {
    tex: String.raw`\begin{gathered} \Delta L = 10\,\lg N + 13 \\ N = \frac{2\,\delta}{\lambda} \end{gathered}`,
    symbols: [
      { tex: String.raw`\Delta L`, key: "noisewall_loss", unit: "dB" },
      { tex: "N", key: "noisewall_N" },
      { tex: String.raw`\delta`, key: "noisewall_delta", unit: "m" },
      { tex: String.raw`\lambda`, key: "noisewall_lambda", unit: "m" },
    ],
  },
  tanh: {
    tex: String.raw`\Delta L = 5 + 20\,\lg\frac{\sqrt{2\pi N}}{\tanh\sqrt{2\pi N}}`,
    symbols: [
      { tex: String.raw`\Delta L`, key: "noisewall_loss", unit: "dB" },
      { tex: "N", key: "noisewall_N" },
    ],
  },
  lorry: {
    tex: String.raw`L = 10\,\lg\!\left(10^{A_\text{R}/10} + 10^{A_\text{M}/10}\right)`,
    symbols: [
      { tex: "L", key: "noisewall_L", unit: "dB" },
      { tex: String.raw`A_\text{R}`, key: "noisewall_AR", unit: "dB" },
      { tex: String.raw`A_\text{M}`, key: "noisewall_AM", unit: "dB" },
    ],
  },
  rule: {
    tex: String.raw`\Delta L = 5 + 1.5\,(H - H_0)`,
    symbols: [
      { tex: String.raw`\Delta L`, key: "noisewall_loss", unit: "dB" },
      { tex: "H", key: "noisewall_H", unit: "m" },
      { tex: "H_0", key: "noisewall_H0", unit: "m" },
    ],
  },
  light: {
    tex: String.raw`y = \sqrt{\frac{2\,\delta\,b\,(a + b)}{a}},\quad \delta = \frac{97\,\lambda}{40}`,
    symbols: [
      { tex: "y", key: "noisewall_y", unit: "m" },
      { tex: String.raw`\delta`, key: "noisewall_delta", unit: "m" },
      { tex: "a", key: "noisewall_a", unit: "m" },
      { tex: "b", key: "noisewall_b", unit: "m" },
      { tex: String.raw`\lambda`, key: "noisewall_lambda", unit: "m" },
    ],
  },
});
