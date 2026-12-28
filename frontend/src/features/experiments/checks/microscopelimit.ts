import { exhibitChecks } from "../check-types";
import cases from "./microscopelimit.json";

const WAVE = { tex: String.raw`\lambda`, key: "microscopelimit_lambda", unit: "nm" };
const APERTURE = { tex: String.raw`\mathrm{NA}`, key: "microscopelimit_NA" };
const APART = { tex: "d", key: "microscopelimit_d", unit: "nm" };
const LENS = String.raw`\mathrm{NA} = 1.515\,\sin 67.5^\circ`;

export const CHECKS = exhibitChecks(cases, {
  abbe: {
    tex: String.raw`\begin{gathered} d = \frac{\lambda}{2\,\mathrm{NA}} \\[4pt] \lambda = 500\ \text{nm} \\ \mathrm{NA} = 1 \end{gathered}`,
    symbols: [APART, WAVE, APERTURE],
  },
  rayleigh: {
    tex: String.raw`\begin{gathered} d = 0.61\,\frac{\lambda}{\mathrm{NA}} \\[4pt] \lambda = 550\ \text{nm} \\ ${LENS} \end{gathered}`,
    symbols: [APART, WAVE, APERTURE],
  },
  dent: {
    tex: String.raw`\begin{gathered} \frac{B_{\max} - B_0}{B_{\max}} = 26.3\,\% \\[4pt] d = 0.61\,\frac{\lambda}{\mathrm{NA}} \end{gathered}`,
    symbols: [
      { tex: String.raw`B_{\max}`, key: "microscopelimit_Bmax" },
      { tex: "B_0", key: "microscopelimit_B0" },
      APART,
      WAVE,
      APERTURE,
    ],
  },
  sparrow: {
    tex: String.raw`\begin{gathered} d = 0.47\,\frac{\lambda}{\mathrm{NA}} \\[4pt] \lambda = 550\ \text{nm} \\ ${LENS} \end{gathered}`,
    symbols: [APART, WAVE, APERTURE],
  },
  glass: {
    tex: String.raw`\begin{gathered} n_G\,\sin\theta = n\,\sin\alpha \\[4pt] n_G = 1.515, \quad n = 1 \\ \alpha = 60^\circ \end{gathered}`,
    symbols: [
      { tex: String.raw`\theta`, key: "microscopelimit_theta", unit: "°" },
      { tex: String.raw`\alpha`, key: "microscopelimit_alpha", unit: "°" },
      { tex: "n_G", key: "microscopelimit_nG" },
      { tex: "n", key: "microscopelimit_n" },
    ],
  },
  lead: {
    tex: String.raw`\begin{gathered} w = \frac{n}{\lambda}\,(\Delta_r - \Delta_l) \\[4pt] \Delta = s_1 - s_2 \\[4pt] d = 240\ \text{nm} \end{gathered}`,
    symbols: [
      { tex: "w", key: "microscopelimit_w" },
      { tex: "n", key: "microscopelimit_n" },
      WAVE,
      { tex: String.raw`\Delta_r, \Delta_l`, key: "microscopelimit_Delta", unit: "nm" },
      { tex: "s_1, s_2", key: "microscopelimit_s", unit: "nm" },
      APART,
    ],
  },
});
