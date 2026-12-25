import { exhibitChecks } from "../check-types";
import cases from "./lightsail.json";

export const CHECKS = exhibitChecks(cases, {
  mirror: {
    tex: String.raw`F = \frac{2\,I}{c}\,A`,
    symbols: [
      { tex: "F", key: "lightsail_F", unit: "mN" },
      { tex: "I", key: "lightsail_I", unit: "W/m²" },
      { tex: "c", key: "lightsail_c", unit: "m/s" },
      { tex: "A", key: "lightsail_A", unit: "m²" },
    ],
  },
  mars: {
    tex: String.raw`P = \frac{2\,I}{c\,R^2}`,
    symbols: [
      { tex: "P", key: "lightsail_P", unit: "µPa" },
      { tex: "I", key: "lightsail_I", unit: "W/m²" },
      { tex: "c", key: "lightsail_c", unit: "m/s" },
      { tex: "R", key: "lightsail_R" },
    ],
  },
  design: {
    tex: String.raw`a_c = \frac{\eta\cdot 9.08}{\sigma}`,
    symbols: [
      { tex: "a_c", key: "lightsail_ac", unit: "mm/s²" },
      { tex: String.raw`\eta`, key: "lightsail_eta" },
      { tex: String.raw`\sigma`, key: "lightsail_sigma", unit: "g/m²" },
    ],
  },
  tilt: {
    tex: String.raw`\alpha_{\mathrm{opt}} = \arctan\frac{1}{\sqrt{2}}`,
    symbols: [{ tex: String.raw`\alpha_{\mathrm{opt}}`, key: "lightsail_aopt", unit: "°" }],
  },
  facing: {
    tex: String.raw`R_{\max} = \frac{1}{1 - 2\beta}`,
    symbols: [
      { tex: String.raw`R_{\max}`, key: "lightsail_Rmax" },
      { tex: String.raw`\beta`, key: "lightsail_beta" },
    ],
  },
  spiral: {
    tex: String.raw`R = \left(1 + 6\pi\,\beta\cos^2\alpha\,\sin\alpha\;t\right)^{2/3}`,
    symbols: [
      { tex: "R", key: "lightsail_R" },
      { tex: String.raw`\beta`, key: "lightsail_beta" },
      { tex: String.raw`\alpha`, key: "lightsail_alpha", unit: "°" },
      { tex: "t", key: "lightsail_t" },
    ],
  },
});
