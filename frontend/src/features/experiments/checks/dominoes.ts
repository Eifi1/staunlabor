import { exhibitChecks } from "../check-types";
import cases from "./dominoes.json";

export const CHECKS = exhibitChecks(cases, {
  equal: {
    tex: String.raw`\frac{v}{\sqrt{g\,h}} = 1.67865, \qquad d = 0.179,\ s = 0.5`,
    symbols: [
      { tex: "v", key: "dominoes_v", unit: "m/s" },
      { tex: "g", key: "dominoes_g", unit: "m/s²" },
      { tex: "h", key: "dominoes_h", unit: "m" },
      { tex: "d", key: "dominoes_d" },
      { tex: "s", key: "dominoes_s" },
    ],
  },
  measured: {
    tex: String.raw`\frac{v}{\sqrt{g\,h}} = 1.37 \pm 0.07, \qquad d = \frac{7.9}{51.6},\ s = 0.62`,
    symbols: [
      { tex: "v", key: "dominoes_v", unit: "m/s" },
      { tex: "g", key: "dominoes_g", unit: "m/s²" },
      { tex: "h", key: "dominoes_h", unit: "m" },
      { tex: "d", key: "dominoes_d" },
      { tex: "s", key: "dominoes_s" },
    ],
  },
  whitehead: {
    tex: String.raw`\frac{E_{13}}{E_0} = \frac{51\ \text{J}}{0.024\cdot 10^{-6}\ \text{J}}, \qquad \frac{h_{13}}{h_1} = 64`,
    symbols: [
      { tex: "E_{13}", key: "dominoes_E13", unit: "J" },
      { tex: "E_0", key: "dominoes_E0", unit: "J" },
      { tex: "h_1", key: "dominoes_h1", unit: "m" },
      { tex: "h_{13}", key: "dominoes_h13", unit: "m" },
    ],
  },
  toronto: {
    tex: String.raw`h_{13} = h_1\,r^{12} = 0.32\ \text{in}\cdot 1.5^{12}, \qquad 1\ \text{in} = 0.0254\ \text{m}`,
    symbols: [
      { tex: "h_1", key: "dominoes_h1", unit: "m" },
      { tex: "h_{13}", key: "dominoes_h13", unit: "m" },
      { tex: "r", key: "dominoes_r" },
    ],
  },
  reach: {
    tex: String.raw`r_\text{max} = \frac{1}{s} = \frac{1}{0.7}`,
    symbols: [
      { tex: String.raw`r_\text{max}`, key: "dominoes_rmax" },
      { tex: "s", key: "dominoes_s" },
    ],
  },
  best: {
    tex: String.raw`r_\text{max} \approx 1.85, \qquad d = 0.14583,\ s = 0.535`,
    symbols: [
      { tex: String.raw`r_\text{max}`, key: "dominoes_rmax" },
      { tex: "d", key: "dominoes_d" },
      { tex: "s", key: "dominoes_s" },
    ],
  },
});
