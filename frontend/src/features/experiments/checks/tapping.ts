import { exhibitChecks } from "../check-types";
import cases from "./tapping.json";

export const CHECKS = exhibitChecks(cases, {
  half: {
    tex: String.raw`\rho = \frac{-\sigma_D^2}{\sigma_C^2 + 2\,\sigma_D^2}, \qquad \sigma_C = 0`,
    symbols: [
      { tex: String.raw`\rho`, key: "tapping_rho" },
      { tex: String.raw`\sigma_C`, key: "tapping_sC", unit: "ms" },
      { tex: String.raw`\sigma_D`, key: "tapping_sD", unit: "ms" },
    ],
  },
  alike: {
    tex: String.raw`\rho = \frac{-\sigma_D^2}{\sigma_C^2 + 2\,\sigma_D^2} = \frac{-400}{400 + 800}`,
    symbols: [
      { tex: String.raw`\rho`, key: "tapping_rho" },
      { tex: String.raw`\sigma_C`, key: "tapping_sC", unit: "ms" },
      { tex: String.raw`\sigma_D`, key: "tapping_sD", unit: "ms" },
    ],
  },
  slope: {
    tex: String.raw`m = \frac{\sigma_I^2(850) - \sigma_I^2(400)}{850^2 - 400^2}`,
    symbols: [
      { tex: "m", key: "tapping_m" },
      { tex: String.raw`\sigma_I^2`, key: "tapping_varI", unit: "ms²" },
    ],
  },
  pace: {
    tex: String.raw`\bar I = T\,(1 + e)`,
    symbols: [
      { tex: String.raw`\bar I`, key: "tapping_I", unit: "ms" },
      { tex: "T", key: "tapping_T", unit: "ms" },
      { tex: "e", key: "tapping_e" },
    ],
  },
  together: {
    tex: String.raw`S_0 = \sqrt{\frac{\sigma_C^2 + \alpha^2\sigma_D^2}{1 - (1 - \alpha)^2} + \sigma_D^2}`,
    symbols: [
      { tex: "S_0", key: "tapping_S0", unit: "ms" },
      { tex: String.raw`\alpha`, key: "tapping_alpha" },
      { tex: String.raw`\sigma_C`, key: "tapping_sC", unit: "ms" },
      { tex: String.raw`\sigma_D`, key: "tapping_sD", unit: "ms" },
    ],
  },
  alone: {
    tex: String.raw`S_{30} = \sqrt{S_0^2 + 30\,\sigma_C^2}`,
    symbols: [
      { tex: "S_{30}", key: "tapping_S30", unit: "ms" },
      { tex: "S_0", key: "tapping_S0", unit: "ms" },
      { tex: String.raw`\sigma_C`, key: "tapping_sC", unit: "ms" },
    ],
  },
});
