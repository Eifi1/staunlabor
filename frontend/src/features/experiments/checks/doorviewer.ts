import { exhibitChecks } from "../check-types";
import cases from "./doorviewer.json";

export const CHECKS = exhibitChecks(cases, {
  eyepiece: {
    tex: String.raw`\begin{aligned}\frac{1}{f_2} = (n-1)\Bigl(&\frac{1}{R_1}-\frac{1}{R_2}\\&+\frac{(n-1)\,d}{n\,R_1 R_2}\Bigr)\end{aligned}`,
    symbols: [
      { tex: "f_2", key: "doorviewer_f2", unit: "mm" },
      { tex: "n", key: "doorviewer_n" },
      { tex: "R_1", key: "doorviewer_R1", unit: "mm" },
      { tex: "R_2", key: "doorviewer_R2", unit: "mm" },
      { tex: "d", key: "doorviewer_d", unit: "mm" },
    ],
  },
  foci: {
    tex: String.raw`a = s_1 + s_2 + \frac{d}{2}`,
    symbols: [
      { tex: "a", key: "doorviewer_a", unit: "mm" },
      { tex: "s_1", key: "doorviewer_s1", unit: "mm" },
      { tex: "s_2", key: "doorviewer_s2", unit: "mm" },
      { tex: "d", key: "doorviewer_d", unit: "mm" },
    ],
  },
  shrink: {
    tex: String.raw`m = \frac{f_2}{|f_1|}`,
    symbols: [
      { tex: "m", key: "doorviewer_m" },
      { tex: "f_2", key: "doorviewer_f2", unit: "mm" },
      { tex: "f_1", key: "doorviewer_f1", unit: "mm" },
    ],
  },
  wide: {
    tex: String.raw`\Phi = 2\,\alpha`,
    symbols: [
      { tex: String.raw`\Phi`, key: "doorviewer_Phi", unit: "°" },
      { tex: String.raw`\alpha`, key: "doorviewer_alpha", unit: "°" },
    ],
  },
  slim: {
    tex: String.raw`\Phi = 2\,\alpha`,
    symbols: [
      { tex: String.raw`\Phi`, key: "doorviewer_Phi", unit: "°" },
      { tex: String.raw`\alpha`, key: "doorviewer_alpha", unit: "°" },
    ],
  },
  hole: {
    tex: String.raw`\Phi = 2\,\arctan\frac{r}{e + L}`,
    symbols: [
      { tex: String.raw`\Phi`, key: "doorviewer_Phi", unit: "°" },
      { tex: "r", key: "doorviewer_r", unit: "mm" },
      { tex: "e", key: "doorviewer_e", unit: "mm" },
      { tex: "L", key: "doorviewer_L", unit: "mm" },
    ],
  },
});
