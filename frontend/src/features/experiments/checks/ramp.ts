import { exhibitChecks } from "../check-types";
import cases from "./ramp.json";
import { G } from "./symbols";

export const CHECKS = exhibitChecks(cases, {
  quarter: {
    tex: String.raw`s = \tfrac{1}{2}\,a\,t^2: \qquad \frac{t(L/4)}{t(L)} = \sqrt{\frac{L/4}{L}} = \frac{1}{2}`,
    symbols: [
      { tex: "s", key: "ramp_s", unit: "m" },
      { tex: "a", key: "ramp_a", unit: "m/s²" },
      { tex: "t", key: "ramp_t", unit: "s" },
      { tex: "L", key: "ramp_L", unit: "m" },
    ],
  },
  odd: {
    tex: String.raw`\frac{s(4\,\Delta t) - s(3\,\Delta t)}{s(\Delta t)} = \frac{16 - 9}{1} = 7`,
    symbols: [
      { tex: "s", key: "ramp_s", unit: "m" },
      { tex: String.raw`\Delta t`, key: "ramp_dt", unit: "s" },
    ],
  },
  rolling: {
    tex: String.raw`a = \frac{g\,\sin\theta}{1 + (r_g/r)^2}, \quad r_g^2 = \frac{I}{m} = \tfrac{2}{5}\,r^2: \qquad a = \tfrac{5}{7} \cdot 9.80665\ \tfrac{\text{m}}{\text{s}^2} \cdot \sin 2^\circ = 0.24446\ \tfrac{\text{m}}{\text{s}^2}`,
    symbols: [
      { tex: "a", key: "ramp_a", unit: "m/s²" },
      G,
      { tex: String.raw`\theta`, key: "ramp_theta", unit: "°" },
      { tex: "r_g", key: "ramp_rg", unit: "m" },
      { tex: "r", key: "ramp_r", unit: "m" },
      { tex: "I", key: "ramp_I", unit: "kg·m²" },
      { tex: "m", key: "ramp_m", unit: "kg" },
    ],
  },
  groove: {
    tex: String.raw`r_c = \sqrt{r^2 - (w/2)^2} = \tfrac{\sqrt{3}}{2}\,r: \qquad a = \frac{g\,\sin\theta}{1 + \tfrac{2}{5}\,r^2/r_c^2} = \tfrac{15}{23}\,g\,\sin\theta = 0.22320\ \tfrac{\text{m}}{\text{s}^2}`,
    symbols: [
      { tex: "r_c", key: "ramp_rc", unit: "m" },
      { tex: "r", key: "ramp_r", unit: "m" },
      { tex: "w", key: "ramp_w", unit: "m" },
      { tex: "a", key: "ramp_a", unit: "m/s²" },
      G,
      { tex: String.raw`\theta`, key: "ramp_theta", unit: "°" },
    ],
  },
  beat: {
    tex: String.raw`s = ut + \tfrac{1}{2}\,a\,t^2,\ u = 0: \qquad T = \sqrt{\frac{2L}{a}} = 4.0451\ \text{s}, \qquad \Delta t = \frac{T}{6} = 0.6742\ \text{s}`,
    symbols: [
      { tex: "s", key: "ramp_s", unit: "m" },
      { tex: "u", key: "ramp_u", unit: "m/s" },
      { tex: "a", key: "ramp_a", unit: "m/s²" },
      { tex: "T", key: "ramp_T", unit: "s" },
      { tex: "L", key: "ramp_L", unit: "m" },
      { tex: String.raw`\Delta t`, key: "ramp_dt", unit: "s" },
    ],
  },
  push: {
    tex: String.raw`u = \sqrt{2aL}, \quad L - \tfrac{L}{36} = ut - \tfrac{1}{2}\,a\,t^2: \qquad t = \frac{u - \sqrt{u^2 - 2a\,(L - L/36)}}{a} = 3.3709\ \text{s}`,
    symbols: [
      { tex: "u", key: "ramp_u", unit: "m/s" },
      { tex: "a", key: "ramp_a", unit: "m/s²" },
      { tex: "L", key: "ramp_L", unit: "m" },
      { tex: "t", key: "ramp_t", unit: "s" },
    ],
  },
});
