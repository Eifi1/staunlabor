import { exhibitChecks } from "../check-types";
import cases from "./sandpile.json";

export const CHECKS = exhibitChecks(cases, {
  funnel: {
    tex: String.raw`w = \frac{2h}{\tan\varphi}`,
    symbols: [
      { tex: "w", key: "sandpile_w", unit: "m" },
      { tex: "h", key: "sandpile_h", unit: "m" },
      { tex: String.raw`\varphi`, key: "sandpile_phi", unit: "°" },
    ],
  },
  wet: {
    tex: String.raw`\tan\theta = \mu\left(1 + \frac{c/\mu}{\rho g h\cos^2\theta}\right)`,
    symbols: [
      { tex: String.raw`\theta`, key: "sandpile_theta", unit: "°" },
      { tex: String.raw`\mu`, key: "sandpile_mu" },
      { tex: "c", key: "sandpile_c", unit: "Pa" },
      { tex: String.raw`\rho`, key: "sandpile_rho", unit: "kg/m³" },
      { tex: "g", key: "sandpile_g", unit: "m/s²" },
      { tex: "h", key: "sandpile_h", unit: "m" },
    ],
  },
  upright: {
    tex: String.raw`\sigma_1\,(1 - \sin\varphi) = 2c\cos\varphi, \qquad \sigma_1 = \rho g h_\mathrm{w}`,
    symbols: [
      { tex: String.raw`\sigma_1`, key: "sandpile_sigma", unit: "Pa" },
      { tex: String.raw`\varphi`, key: "sandpile_phi", unit: "°" },
      { tex: "c", key: "sandpile_c", unit: "Pa" },
      { tex: String.raw`\rho`, key: "sandpile_rho", unit: "kg/m³" },
      { tex: "g", key: "sandpile_g", unit: "m/s²" },
      { tex: String.raw`h_\mathrm{w}`, key: "sandpile_hw", unit: "m" },
    ],
  },
  example: { tex: "s = 4", symbols: [{ tex: "s", key: "sandpile_s" }] },
  level: { tex: String.raw`\bar z = \frac{17}{8}`, symbols: [{ tex: String.raw`\bar z`, key: "sandpile_level" }] },
  mean: {
    tex: String.raw`4\,g_i = 1 + \sum_{j\sim i} g_j, \qquad \langle s\rangle = \frac{1}{N^2}\sum_i g_i`,
    symbols: [
      { tex: "g_i", key: "sandpile_gi" },
      { tex: String.raw`\langle s\rangle`, key: "sandpile_smean" },
      { tex: "N", key: "sandpile_N" },
    ],
  },
});
