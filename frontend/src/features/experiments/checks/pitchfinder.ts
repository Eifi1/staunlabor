import { exhibitChecks } from "../check-types";
import cases from "./pitchfinder.json";

export const CHECKS = exhibitChecks(cases, {
  lowe: {
    tex: String.raw`\begin{gathered} f_m = 440\ \text{Hz} \cdot 2^{(m - 49)/12} \\ m = 20 \end{gathered}`,
    symbols: [
      { tex: "f_m", key: "pitchfinder_fm", unit: "Hz" },
      { tex: "m", key: "pitchfinder_m" },
    ],
  },
  missing: {
    tex: String.raw`\begin{gathered} f = \gcd(220, 330, 440, \\ 550, 660)\ \text{Hz} \end{gathered}`,
    symbols: [
      { tex: "f", key: "pitchfinder_f", unit: "Hz" },
      { tex: String.raw`\gcd`, key: "pitchfinder_gcd" },
    ],
  },
  half: {
    tex: String.raw`\begin{aligned} n &= \frac{G - U}{G + U} \\ G &= 1^2 + 0.5^2 + 0.3^2 \\ U &= 0.25^2 + 0.2^2 + 0.1^2 \end{aligned}`,
    symbols: [
      { tex: "n", key: "pitchfinder_n" },
      { tex: "G", key: "pitchfinder_G" },
      { tex: "U", key: "pitchfinder_U" },
    ],
  },
  hiss: {
    tex: String.raw`n = \frac{1}{1 + r^2}, \quad r = 0.33`,
    symbols: [
      { tex: "n", key: "pitchfinder_n" },
      { tex: "r", key: "pitchfinder_r" },
    ],
  },
  second: {
    tex: String.raw`f = \frac{f_m}{2}, \quad f_m = 146.8324\ \text{Hz}`,
    symbols: [
      { tex: "f", key: "pitchfinder_f", unit: "Hz" },
      { tex: "f_m", key: "pitchfinder_fm", unit: "Hz" },
    ],
  },
  whole: {
    tex: String.raw`\begin{aligned} c &= 1200 \log_2 \frac{f_s / 89}{f_m} \\ f_s &= 22050\ \text{1/s} \\ f_m &= 246.9417\ \text{Hz} \end{aligned}`,
    symbols: [
      { tex: "c", key: "pitchfinder_c", unit: "cent" },
      { tex: "f_s", key: "pitchfinder_fs", unit: "1/s" },
      { tex: "f_m", key: "pitchfinder_fm", unit: "Hz" },
    ],
  },
});
