import { exhibitChecks } from "../check-types";
import cases from "./sugarlight.json";

export const CHECKS = exhibitChecks(cases, {
  green: {
    tex: String.raw`\alpha = [\alpha]\,l\,c = 40.777^\circ`,
    symbols: [
      { tex: String.raw`\alpha`, key: "sugarlight_alpha", unit: "°" },
      { tex: String.raw`[\alpha]`, key: "sugarlight_specific", unit: "°·ml/(g·dm)" },
      { tex: "l", key: "sugarlight_l", unit: "dm" },
      { tex: "c", key: "sugarlight_c", unit: "g/ml" },
    ],
  },
  red: {
    tex: String.raw`\alpha = [\alpha]\,l\,c = 29.751^\circ`,
    symbols: [
      { tex: String.raw`\alpha`, key: "sugarlight_alpha", unit: "°" },
      { tex: String.raw`[\alpha]`, key: "sugarlight_specific", unit: "°·ml/(g·dm)" },
      { tex: "l", key: "sugarlight_l", unit: "dm" },
      { tex: "c", key: "sugarlight_c", unit: "g/ml" },
    ],
  },
  stripes: {
    tex: String.raw`\begin{gathered} L = \frac{180^\circ}{[\alpha]\,c} \\ [\alpha] = \frac{2.17\cdot 10^7}{456.9^2 - 131^2} \end{gathered}`,
    symbols: [
      { tex: "L", key: "sugarlight_L", unit: "dm" },
      { tex: String.raw`[\alpha]`, key: "sugarlight_specific", unit: "°·ml/(g·dm)" },
      { tex: "c", key: "sugarlight_c", unit: "g/ml" },
    ],
  },
  grape: {
    tex: String.raw`\begin{gathered} \alpha = [\alpha]\,l\,c \\ [\alpha] = 62.032 + 0.4257 \end{gathered}`,
    symbols: [
      { tex: String.raw`\alpha`, key: "sugarlight_alpha", unit: "°" },
      { tex: String.raw`[\alpha]`, key: "sugarlight_specific", unit: "°·ml/(g·dm)" },
      { tex: "l", key: "sugarlight_l", unit: "dm" },
      { tex: "c", key: "sugarlight_c", unit: "g/ml" },
    ],
  },
  split: {
    tex: String.raw`\frac{I}{P} = \frac{100 - (142.66 - T/2)}{100}`,
    symbols: [
      { tex: "P", key: "sugarlight_P" },
      { tex: "I", key: "sugarlight_I" },
      { tex: "T", key: "sugarlight_T", unit: "°C" },
    ],
  },
  mixed: {
    tex: String.raw`\frac{\alpha}{\alpha_0} = 70\,\% - 30\,\%`,
    symbols: [
      { tex: String.raw`\alpha`, key: "sugarlight_mix", unit: "°" },
      { tex: String.raw`\alpha_0`, key: "sugarlight_pure", unit: "°" },
    ],
  },
});
