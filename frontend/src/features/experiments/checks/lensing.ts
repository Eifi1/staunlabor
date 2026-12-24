import { exhibitChecks } from "../check-types";
import cases from "./lensing.json";

export const CHECKS = exhibitChecks(cases, {
  rim: {
    tex: String.raw`\alpha = \frac{4\,G M}{c^2 R} = 1.75''`,
    symbols: [
      { tex: String.raw`\alpha`, key: "lensing_alpha", unit: "rad" },
      { tex: "GM", key: "lensing_GM", unit: "m³/s²" },
      { tex: "c", key: "lensing_c", unit: "m/s" },
      { tex: "R", key: "lensing_R", unit: "m" },
    ],
  },
  half: {
    tex: String.raw`\alpha_\text{Newton} = \frac{2\,G M}{c^2 R} = \frac{1.75''}{2}`,
    symbols: [
      { tex: String.raw`\alpha_\text{Newton}`, key: "lensing_alphaN", unit: "rad" },
      { tex: "GM", key: "lensing_GM", unit: "m³/s²" },
      { tex: "c", key: "lensing_c", unit: "m/s" },
      { tex: "R", key: "lensing_R", unit: "m" },
    ],
  },
  nearest: {
    tex: String.raw`\delta = \alpha\,\frac{R}{b} = \frac{1.75''}{1.99} = 0.88''`,
    symbols: [
      { tex: String.raw`\delta`, key: "lensing_delta", unit: "″" },
      { tex: String.raw`\alpha`, key: "lensing_alpha", unit: "″" },
      { tex: "R", key: "lensing_R", unit: "m" },
      { tex: "b", key: "lensing_b", unit: "m" },
    ],
  },
  line: {
    tex: String.raw`A = \frac{\sum \delta_i / r_i}{\sum 1 / r_i^2}`,
    symbols: [
      { tex: "A", key: "lensing_A", unit: "″" },
      { tex: String.raw`\delta_i`, key: "lensing_di", unit: "″" },
      { tex: "r_i", key: "lensing_ri", unit: "R☉" },
    ],
  },
  focus: {
    tex: String.raw`F = \frac{c^2 R^2}{4\,G M} = 547.8\ \text{au}`,
    symbols: [
      { tex: "F", key: "lensing_F", unit: "m" },
      { tex: "GM", key: "lensing_GM", unit: "m³/s²" },
      { tex: "c", key: "lensing_c", unit: "m/s" },
      { tex: "R", key: "lensing_R", unit: "m" },
    ],
  },
  ring: {
    tex: String.raw`\theta_E = \left(\frac{M}{10^{11.09}}\right)^{1/2} D^{-1/2} = 1.295''`,
    symbols: [
      { tex: String.raw`\theta_E`, key: "lensing_thetaE", unit: "″" },
      { tex: "M", key: "lensing_M", unit: "M☉" },
      { tex: "D", key: "lensing_D", unit: "Gpc" },
    ],
  },
});
