import { exhibitChecks } from "../check-types";
import cases from "./uncertainty.json";

export const CHECKS = exhibitChecks(cases, {
  band: {
    tex: String.raw`d = \frac{2\,\lambda L}{a} = \frac{2 \cdot 0.65\ \text{µm} \cdot 1\ \text{m}}{0.5\ \text{mm}}`,
    symbols: [
      { tex: "d", key: "uncertainty_d", unit: "mm" },
      { tex: String.raw`\lambda`, key: "uncertainty_lambda", unit: "m" },
      { tex: "L", key: "uncertainty_L", unit: "m" },
      { tex: "a", key: "uncertainty_a", unit: "m" },
    ],
  },
  product: {
    tex: String.raw`\frac{a \cdot \Delta p}{h} = 1`,
    symbols: [
      { tex: "a", key: "uncertainty_a", unit: "m" },
      { tex: String.raw`\Delta p`, key: "uncertainty_dp", unit: "kg·m/s" },
      { tex: "h", key: "uncertainty_h", unit: "J·s" },
    ],
  },
  half: {
    tex: String.raw`\frac{a \cdot \Delta p_{1/2}}{h} = 0.89`,
    symbols: [
      { tex: "a", key: "uncertainty_a", unit: "m" },
      { tex: String.raw`\Delta p_{1/2}`, key: "uncertainty_dphalf", unit: "kg·m/s" },
      { tex: "h", key: "uncertainty_h", unit: "J·s" },
    ],
  },
  vienna: {
    tex: String.raw`b = 0.886\,\frac{\lambda L}{a}, \qquad \lambda = \frac{h}{m\,v}`,
    symbols: [
      { tex: "b", key: "uncertainty_b", unit: "µm" },
      { tex: String.raw`\lambda`, key: "uncertainty_lambda", unit: "m" },
      { tex: "L", key: "uncertainty_L", unit: "m" },
      { tex: "a", key: "uncertainty_a", unit: "m" },
      { tex: "h", key: "uncertainty_h", unit: "J·s" },
      { tex: "m", key: "uncertainty_m", unit: "kg" },
      { tex: "v", key: "uncertainty_v", unit: "m/s" },
    ],
  },
  middle: {
    tex: String.raw`q = \int_{-1}^{1} \left(\frac{\sin \pi s}{\pi s}\right)^{2} \mathrm{d}s`,
    symbols: [
      { tex: "q", key: "uncertainty_q" },
      { tex: "s", key: "uncertainty_s" },
    ],
  },
  narrowest: {
    tex: String.raw`I(x) = \frac{1}{\lambda L}\left|\int_{-a/2}^{a/2} e^{i\pi (x-\xi)^2/(\lambda L)}\,\mathrm{d}\xi\right|^{2}, \qquad \int_{-b/2}^{b/2} I\,\mathrm{d}x = \frac{a}{2}`,
    symbols: [
      { tex: "I", key: "uncertainty_I" },
      { tex: "x", key: "uncertainty_x", unit: "m" },
      { tex: String.raw`\xi`, key: "uncertainty_xi", unit: "m" },
      { tex: "a", key: "uncertainty_a", unit: "m" },
      { tex: String.raw`\lambda`, key: "uncertainty_lambda", unit: "m" },
      { tex: "L", key: "uncertainty_L", unit: "m" },
      { tex: "b", key: "uncertainty_half", unit: "m" },
    ],
  },
});
