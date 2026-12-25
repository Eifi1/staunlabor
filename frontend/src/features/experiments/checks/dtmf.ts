import { exhibitChecks } from "../check-types";
import cases from "./dtmf.json";

const STRENGTH = { tex: "S", key: "dtmf_S" };
const SAMPLE = { tex: "x_n", key: "dtmf_x" };
const COUNT = { tex: "N", key: "dtmf_N" };
const RATE = { tex: "f_s", key: "dtmf_fs", unit: "1/s" };

export const CHECKS = exhibitChecks(cases, {
  step: {
    tex: String.raw`\begin{aligned} f_2 &= \tfrac{21}{19}\,f_1 \\ f_1 &= 697\ \text{Hz} \end{aligned}`,
    symbols: [
      { tex: "f_1", key: "dtmf_f1", unit: "Hz" },
      { tex: "f_2", key: "dtmf_f2", unit: "Hz" },
    ],
  },
  sum: {
    tex: String.raw`\begin{gathered} S = \frac{2}{N}\left|\sum_{n=0}^{N-1} x_n\,e^{-i\omega n}\right| \\[4pt] \omega = \frac{2\pi\,f}{f_s}, \quad f = 770\ \text{Hz} \end{gathered}`,
    symbols: [
      STRENGTH,
      SAMPLE,
      COUNT,
      { tex: "f", key: "dtmf_f", unit: "Hz" },
      RATE,
      { tex: String.raw`\omega`, key: "dtmf_omega", unit: "rad" },
    ],
  },
  twist: {
    tex: String.raw`\frac{a_2}{a_1} = 10^{\,(L_2 - L_1)/20}`,
    symbols: [
      { tex: String.raw`a_1,\ a_2`, key: "dtmf_a" },
      { tex: String.raw`L_1,\ L_2`, key: "dtmf_L", unit: "dBV" },
    ],
  },
  apart: {
    tex: String.raw`\begin{gathered} t = \frac{N}{f_s} = \frac{1}{\Delta} \\[4pt] \Delta = 770\ \text{Hz} - 697\ \text{Hz} \end{gathered}`,
    symbols: [
      { tex: "t", key: "dtmf_t", unit: "ms" },
      COUNT,
      RATE,
      { tex: String.raw`\Delta`, key: "dtmf_Delta", unit: "Hz" },
    ],
  },
  off: {
    tex: String.raw`\begin{gathered} D = \frac{1}{N}\left|\sum_{n=0}^{N-1} e^{2\pi i\,\Delta n/f_s}\right| \\[4pt] \Delta = 0.015 \cdot 1477\ \text{Hz} \end{gathered}`,
    symbols: [{ tex: "D", key: "dtmf_D" }, COUNT, { tex: String.raw`\Delta`, key: "dtmf_Delta", unit: "Hz" }, RATE],
  },
  noise: {
    tex: String.raw`S_\sigma = \frac{2}{N}\sqrt{N\,\sigma^2} = \frac{2\sigma}{\sqrt{N}}`,
    symbols: [{ tex: String.raw`S_\sigma`, key: "dtmf_Ssigma" }, { tex: String.raw`\sigma`, key: "dtmf_sigma" }, COUNT],
  },
});
