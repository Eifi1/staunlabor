import { exhibitChecks } from "../check-types";
import cases from "./glow.json";

export const CHECKS = exhibitChecks(cases, {
  sun_peak: {
    tex: String.raw`\lambda_{\max} = \frac{b}{T}`,
    symbols: [
      { tex: String.raw`\lambda_{\max}`, key: "glow_lambda_max", unit: "m" },
      { tex: "b", key: "glow_b", unit: "m·K" },
      { tex: "T", key: "glow_T", unit: "K" },
    ],
  },
  measured_1900: {
    tex: String.raw`\lambda_{\max}\,T = b`,
    symbols: [
      { tex: String.raw`\lambda_{\max}`, key: "glow_lambda_max", unit: "m" },
      { tex: "T", key: "glow_T", unit: "K" },
      { tex: "b", key: "glow_b", unit: "m·K" },
    ],
  },
  lamp_colour: {
    tex: String.raw`x = \frac{X}{X + Y + Z}, \qquad X = \int B\,\bar x\;\mathrm{d}\lambda`,
    symbols: [
      { tex: "x", key: "glow_x" },
      { tex: "X, Y, Z", key: "glow_XYZ", unit: "W/(m²·sr)" },
      { tex: "B", key: "glow_B", unit: "W/(m²·sr·m)" },
      { tex: String.raw`\bar x`, key: "glow_xbar" },
      { tex: String.raw`\lambda`, key: "glow_lambda", unit: "m" },
    ],
  },
  old_colour: {
    tex: String.raw`B_0 = \frac{2\,c\,k\,T}{\lambda^4}`,
    symbols: [
      { tex: "B_0", key: "glow_B_old", unit: "W/(m²·sr·m)" },
      { tex: "c", key: "glow_c", unit: "m/s" },
      { tex: "k", key: "glow_k", unit: "J/K" },
      { tex: "T", key: "glow_T", unit: "K" },
      { tex: String.raw`\lambda`, key: "glow_lambda", unit: "m" },
    ],
  },
  efficacy: {
    tex: String.raw`K = 683\,\tfrac{\mathrm{lm}}{\mathrm{W}} \cdot \frac{\pi\,Y}{M}`,
    symbols: [
      { tex: "K", key: "glow_K", unit: "lm/W" },
      { tex: "Y", key: "glow_Y", unit: "W/(m²·sr)" },
      { tex: "M", key: "glow_M", unit: "W/m²" },
    ],
  },
  red_over_blue: {
    tex: String.raw`\frac{B_{650}}{B_{450}} = \left(\frac{450}{650}\right)^5 \frac{e^{h c/(450\,\mathrm{nm}\,k T)} - 1}{e^{h c/(650\,\mathrm{nm}\,k T)} - 1}`,
    symbols: [
      { tex: "B_{650}, B_{450}", key: "glow_B", unit: "W/(m²·sr·m)" },
      { tex: "h", key: "glow_h", unit: "J·s" },
      { tex: "c", key: "glow_c", unit: "m/s" },
      { tex: "k", key: "glow_k", unit: "J/K" },
      { tex: "T", key: "glow_T", unit: "K" },
    ],
  },
});
