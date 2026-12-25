import { exhibitChecks } from "../check-types";
import cases from "./vowels.json";

export const CHECKS = exhibitChecks(cases, {
  quarter: {
    tex: String.raw`f_1 = \frac{c}{4L}, \qquad c = 331.32\ \tfrac{\text{m}}{\text{s}}\cdot\sqrt{1 + \frac{\theta}{273.15}}, \qquad L = 0.175\ \text{m}, \quad \theta = 20`,
    symbols: [
      { tex: "f_1", key: "vowels_f1", unit: "Hz" },
      { tex: "c", key: "vowels_c", unit: "m/s" },
      { tex: "L", key: "vowels_L", unit: "m" },
      { tex: String.raw`\theta`, key: "vowels_theta", unit: "°C" },
    ],
  },
  end: {
    tex: String.raw`f_1 = \frac{c}{4\,(L + 0.6133\,r)}, \qquad L = 0.175\ \text{m}, \quad r = 0.01\ \text{m}`,
    symbols: [
      { tex: "f_1", key: "vowels_f1", unit: "Hz" },
      { tex: "c", key: "vowels_c", unit: "m/s" },
      { tex: "L", key: "vowels_L", unit: "m" },
      { tex: "r", key: "vowels_r", unit: "m" },
    ],
  },
  mri_i: {
    tex: String.raw`D(F_2;\,A_1, \dots, A_{44}) = 0, \quad 44\,\Delta = 16.90\ \text{cm}, \qquad F_2^{C} = 2139\ \text{Hz}`,
    symbols: [
      { tex: "D", key: "vowels_D" },
      { tex: "F_n", key: "vowels_Fn", unit: "Hz" },
      { tex: "A_i", key: "vowels_Ai", unit: "cm²" },
      { tex: String.raw`\Delta`, key: "vowels_Delta", unit: "cm" },
      { tex: "F_n^{C}", key: "vowels_FnC", unit: "Hz" },
    ],
  },
  mri_a: {
    tex: String.raw`D(F_1;\,A_1, \dots, A_{44}) = 0, \quad 44\,\Delta = 17.09\ \text{cm}, \qquad F_1^{C} = 694\ \text{Hz}`,
    symbols: [
      { tex: "D", key: "vowels_D" },
      { tex: "F_n", key: "vowels_Fn", unit: "Hz" },
      { tex: "A_i", key: "vowels_Ai", unit: "cm²" },
      { tex: String.raw`\Delta`, key: "vowels_Delta", unit: "cm" },
      { tex: "F_n^{C}", key: "vowels_FnC", unit: "Hz" },
    ],
  },
  vowel_i: {
    tex: String.raw`D(F_2;\,d_1, \dots, d_{16}) = 0, \qquad \bar F_2 \pm \sigma = (2322.778 \pm 136.311)\ \text{Hz}`,
    symbols: [
      { tex: "D", key: "vowels_D" },
      { tex: "F_n", key: "vowels_Fn", unit: "Hz" },
      { tex: "d_i", key: "vowels_di", unit: "mm" },
      { tex: String.raw`\bar F_n`, key: "vowels_mean", unit: "Hz" },
      { tex: String.raw`\sigma`, key: "vowels_sd", unit: "Hz" },
    ],
  },
  vowel_a: {
    tex: String.raw`D(F_1;\,d_1, \dots, d_{16}) = 0, \qquad \bar F_1 \pm \sigma = (756.489 \pm 62.285)\ \text{Hz}`,
    symbols: [
      { tex: "D", key: "vowels_D" },
      { tex: "F_n", key: "vowels_Fn", unit: "Hz" },
      { tex: "d_i", key: "vowels_di", unit: "mm" },
      { tex: String.raw`\bar F_n`, key: "vowels_mean", unit: "Hz" },
      { tex: String.raw`\sigma`, key: "vowels_sd", unit: "Hz" },
    ],
  },
});
