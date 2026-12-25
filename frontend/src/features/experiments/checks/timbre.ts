import { exhibitChecks } from "../check-types";
import cases from "./timbre.json";

export const CHECKS = exhibitChecks(cases, {
  orchestra: {
    tex: String.raw`f_4 = 4 f = 4 \cdot 440\ \text{Hz}`,
    symbols: [
      { tex: "f_4", key: "timbre_f4", unit: "Hz" },
      { tex: "f", key: "timbre_f", unit: "Hz" },
    ],
  },
  missing: {
    tex: String.raw`f_{\text{rep}} = \gcd(2, 3, 4, 5) \cdot f`,
    symbols: [
      { tex: String.raw`f_{\text{rep}}`, key: "timbre_frep", unit: "Hz" },
      { tex: String.raw`\gcd`, key: "timbre_gcd" },
      { tex: "f", key: "timbre_f", unit: "Hz" },
    ],
  },
  overshoot: {
    tex: String.raw`\delta = \frac{1}{\pi} \int_0^{\pi} \frac{\sin x}{x}\,\mathrm{d}x - \frac{1}{2} = 0.0895`,
    symbols: [
      { tex: String.raw`\delta`, key: "timbre_delta" },
      { tex: "x", key: "timbre_x", unit: "rad" },
    ],
  },
  triangle: {
    tex: String.raw`s = \frac{1}{1 + \frac{1}{3^4} + \frac{1}{5^4} + \dots} = \frac{96}{\pi^4}`,
    symbols: [{ tex: "s", key: "timbre_s" }],
  },
  crests: {
    tex: String.raw`\hat p = 1 + \tfrac{1}{2} + \tfrac{1}{3} + \dots + \tfrac{1}{10} = \tfrac{7381}{2520}`,
    symbols: [{ tex: String.raw`\hat p`, key: "timbre_peak" }],
  },
  same_power: {
    tex: String.raw`p_{\text{rms}} = \sqrt{\tfrac{1}{2} \left(1 + \tfrac{1}{4} + \tfrac{1}{9} + \dots + \tfrac{1}{100}\right)}`,
    symbols: [{ tex: String.raw`p_{\text{rms}}`, key: "timbre_rms" }],
  },
});
