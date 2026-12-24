import { exhibitChecks } from "../check-types";
import cases from "./meander.json";

export const CHECKS = exhibitChecks(cases, {
  memory: {
    tex: String.raw`\ell = \frac{D}{2\,C_\mathrm{f}}`,
    symbols: [
      { tex: String.raw`\ell`, key: "meander_ell", unit: "m" },
      { tex: "D", key: "meander_D", unit: "m" },
      { tex: String.raw`C_\mathrm{f}`, key: "meander_Cf" },
    ],
  },
  widths: {
    tex: String.raw`\frac{\lambda_\mathrm{max}}{W} = \frac{2\pi\,\ell}{W\sqrt{\sqrt{2.5} - 1}}`,
    symbols: [
      { tex: String.raw`\lambda_\mathrm{max}`, key: "meander_lmax", unit: "m" },
      { tex: "W", key: "meander_W", unit: "m" },
      { tex: String.raw`\ell`, key: "meander_ell", unit: "m" },
    ],
  },
  sine: {
    tex: String.raw`S = \frac{1}{\pi} \int_0^\pi \sqrt{1 + \cos^2 x}\,\mathrm{d}x`,
    symbols: [
      { tex: "S", key: "meander_S" },
      { tex: "x", key: "meander_x", unit: "rad" },
    ],
  },
  grows: {
    tex: String.raw`\begin{gathered} B = 2a\,e^{\sigma t} \\ \sigma = k\,W\,q^2 \left(\frac{2.5}{1 + q^2 \ell^2} - 1\right) \end{gathered}`,
    symbols: [
      { tex: "B", key: "meander_B", unit: "m" },
      { tex: "a", key: "meander_a", unit: "m" },
      { tex: String.raw`\sigma`, key: "meander_sigma", unit: "1/s" },
      { tex: "t", key: "meander_t", unit: "s" },
      { tex: "k", key: "meander_k", unit: "m/s" },
      { tex: "W", key: "meander_W", unit: "m" },
      { tex: "q", key: "meander_q", unit: "1/m" },
      { tex: String.raw`\ell`, key: "meander_ell", unit: "m" },
    ],
  },
  fades: {
    tex: String.raw`\begin{gathered} B = 2a\,e^{\sigma t} \\ \sigma = k\,W\,q^2 \left(\frac{2.5}{1 + q^2 \ell^2} - 1\right) \end{gathered}`,
    symbols: [
      { tex: "B", key: "meander_B", unit: "m" },
      { tex: "a", key: "meander_a", unit: "m" },
      { tex: String.raw`\sigma`, key: "meander_sigma", unit: "1/s" },
      { tex: "t", key: "meander_t", unit: "s" },
      { tex: "k", key: "meander_k", unit: "m/s" },
      { tex: "W", key: "meander_W", unit: "m" },
      { tex: "q", key: "meander_q", unit: "1/m" },
      { tex: String.raw`\ell`, key: "meander_ell", unit: "m" },
    ],
  },
  drift: {
    tex: String.raw`c = k\,W\,\frac{2.5\,q^2 \ell}{1 + q^2 \ell^2}`,
    symbols: [
      { tex: "c", key: "meander_c", unit: "m/s" },
      { tex: "k", key: "meander_k", unit: "m/s" },
      { tex: "W", key: "meander_W", unit: "m" },
      { tex: "q", key: "meander_q", unit: "1/m" },
      { tex: String.raw`\ell`, key: "meander_ell", unit: "m" },
    ],
  },
});
