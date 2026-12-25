import { exhibitChecks } from "../check-types";
import cases from "./shares.json";

export const CHECKS = exhibitChecks(cases, {
  contrast: {
    tex: String.raw`\alpha = \frac{H_1 - H_0}{m} = \frac{4 - 2}{4} = \frac{1}{2} = \frac{1}{2^{k - 1}}, \qquad k = 2`,
    symbols: [
      { tex: String.raw`\alpha`, key: "shares_alpha" },
      { tex: "H_1", key: "shares_H1" },
      { tex: "H_0", key: "shares_H0" },
      { tex: "m", key: "shares_m" },
      { tex: "k", key: "shares_k" },
    ],
  },
  critical: {
    tex: String.raw`p = 1 - F(\chi^2; k), \qquad \chi^2 = 11.07, \quad k = 5`,
    symbols: [
      { tex: "p", key: "shares_p" },
      { tex: "F", key: "shares_F" },
      { tex: String.raw`\chi^2`, key: "shares_chi" },
      { tex: "k", key: "shares_dof" },
    ],
  },
  mean_chi: {
    tex: String.raw`E[\chi^2] = k = (r - 1)(c - 1) = (2 - 1)(6 - 1) = 5, \qquad \sigma^2 = \frac{2k}{n}, \quad n = 1000`,
    symbols: [
      { tex: String.raw`\chi^2`, key: "shares_chi" },
      { tex: "k", key: "shares_dof" },
      { tex: "r, c", key: "shares_rc" },
      { tex: String.raw`\sigma^2`, key: "shares_sigma" },
      { tex: "n", key: "shares_sheets" },
    ],
  },
  one_subpixel: {
    tex: String.raw`d_1 - d_0 = \frac{17}{24} - \frac{19}{24} = -\frac{1}{12}, \qquad 1 - \left(1 - \tfrac{1}{2}\right)^2 = \tfrac{3}{4}`,
    symbols: [
      { tex: "d_1", key: "shares_d1" },
      { tex: "d_0", key: "shares_d0" },
    ],
  },
  no_chance: {
    tex: String.raw`|\varphi| = \sqrt{\frac{\chi^2}{n}} = 1 \ \Rightarrow\ \chi^2 = n = 400`,
    symbols: [
      { tex: String.raw`\varphi`, key: "shares_phi" },
      { tex: String.raw`\chi^2`, key: "shares_chi" },
      { tex: "n", key: "shares_pixels" },
    ],
  },
  acuity: {
    tex: String.raw`V = 2\arctan\frac{S}{2D} \ \Rightarrow\ D = \frac{S}{2\tan(V/2)}, \qquad V = 1', \quad S = 1.75\ \text{mm}`,
    symbols: [
      { tex: "D", key: "shares_D", unit: "m" },
      { tex: "S", key: "shares_S", unit: "m" },
      { tex: "V", key: "shares_V", unit: "rad" },
    ],
  },
});
