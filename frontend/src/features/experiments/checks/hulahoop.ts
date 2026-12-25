import { exhibitChecks } from "../check-types";
import cases from "./hulahoop.json";

export const CHECKS = exhibitChecks(cases, {
  level: {
    tex: String.raw`S = \frac{\omega^2}{g}\,(a - r + R\cos\beta)\tan\beta = 1`,
    symbols: [
      { tex: "S", key: "hulahoop_S" },
      { tex: String.raw`\omega`, key: "hulahoop_omega", unit: "rad/s" },
      { tex: "g", key: "hulahoop_g", unit: "m/s²" },
      { tex: "a", key: "hulahoop_a", unit: "m" },
      { tex: "r", key: "hulahoop_r", unit: "m" },
      { tex: "R", key: "hulahoop_R", unit: "m" },
      { tex: String.raw`\beta`, key: "hulahoop_beta", unit: "rad" },
    ],
  },
  push: {
    tex: String.raw`\frac{F}{G} = \frac{1}{\sin\beta} = \frac{1}{\sin 11.74^\circ}`,
    symbols: [
      { tex: "F", key: "hulahoop_F", unit: "N" },
      { tex: "G", key: "hulahoop_G", unit: "N" },
      { tex: String.raw`\beta`, key: "hulahoop_beta", unit: "rad" },
    ],
  },
  returns: {
    tex: String.raw`\frac{\mathrm{d}S}{\mathrm{d}z} = -\frac{\omega^2}{g\cos^3\beta}\left[(a - r + R\cos^3\beta)\,\kappa - \sin^2\beta\cos\beta\right]`,
    symbols: [
      { tex: "S", key: "hulahoop_S" },
      { tex: "z", key: "hulahoop_z", unit: "m" },
      { tex: String.raw`\omega`, key: "hulahoop_omega", unit: "rad/s" },
      { tex: "g", key: "hulahoop_g", unit: "m/s²" },
      { tex: String.raw`\beta`, key: "hulahoop_beta", unit: "rad" },
      { tex: "a", key: "hulahoop_a", unit: "m" },
      { tex: "r", key: "hulahoop_r", unit: "m" },
      { tex: "R", key: "hulahoop_R", unit: "m" },
      { tex: String.raw`\kappa`, key: "hulahoop_kappa", unit: "1/m" },
    ],
  },
  cone: {
    tex: String.raw`r = a + R\cos 14^\circ - \frac{g}{\omega^2\tan 14^\circ}`,
    symbols: [
      { tex: "r", key: "hulahoop_r", unit: "m" },
      { tex: "a", key: "hulahoop_a", unit: "m" },
      { tex: "R", key: "hulahoop_R", unit: "m" },
      { tex: "g", key: "hulahoop_g", unit: "m/s²" },
      { tex: String.raw`\omega`, key: "hulahoop_omega", unit: "rad/s" },
    ],
  },
  swing: {
    tex: String.raw`T = \frac{2\pi}{\omega}\sqrt{\frac{2D}{a}} = 0.5\ \text{s}\cdot\sqrt{\frac{2 \cdot 0.2771}{0.03}}`,
    symbols: [
      { tex: "T", key: "hulahoop_T", unit: "s" },
      { tex: String.raw`\omega`, key: "hulahoop_omega", unit: "rad/s" },
      { tex: "D", key: "hulahoop_D", unit: "m" },
      { tex: "a", key: "hulahoop_a", unit: "m" },
    ],
  },
  trails: {
    tex: String.raw`\sin\delta = -\frac{c\,r\,(a\cos\delta + D)}{a\,D}`,
    symbols: [
      { tex: String.raw`\delta`, key: "hulahoop_delta", unit: "rad" },
      { tex: "c", key: "hulahoop_c" },
      { tex: "r", key: "hulahoop_r", unit: "m" },
      { tex: "a", key: "hulahoop_a", unit: "m" },
      { tex: "D", key: "hulahoop_D", unit: "m" },
    ],
  },
});
