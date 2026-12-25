import { exhibitChecks } from "../check-types";
import cases from "./aeolian.json";

const TONE = { tex: "f", key: "aeolian_f", unit: "Hz" };
const WIND = { tex: "v", key: "aeolian_v", unit: "m/s" };
const THICK = { tex: "d", key: "aeolian_d", unit: "m" };
const REYNOLDS = { tex: String.raw`\mathrm{Re}`, key: "aeolian_Re" };
const VISCOSITY = { tex: String.raw`\nu`, key: "aeolian_nu", unit: "m²/s" };
const OWN = { tex: "f_n", key: "aeolian_fn", unit: "Hz" };
const NUMBER = { tex: "n", key: "aeolian_n" };
const WAVE = { tex: "c", key: "aeolian_c", unit: "m/s" };
const LENGTH = { tex: "L", key: "aeolian_L", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  line: {
    tex: String.raw`\begin{gathered} f = 0.195\left(1 - \frac{20.1}{\mathrm{Re}}\right)\frac{v}{d} \\[4pt] v = 7\ \text{m/s}, \quad d = 28.98\ \text{mm} \end{gathered}`,
    symbols: [TONE, REYNOLDS, WIND, THICK],
  },
  own: {
    tex: String.raw`\begin{gathered} f_1 = \frac{1}{2L}\sqrt{\frac{T}{\mu}} \\[4pt] T = 29.39\ \text{kN}, \quad \mu = 1.021\ \text{kg/m} \end{gathered}`,
    symbols: [
      { tex: "f_1", key: "aeolian_f1", unit: "Hz" },
      LENGTH,
      { tex: "T", key: "aeolian_T", unit: "N" },
      { tex: String.raw`\mu`, key: "aeolian_mu", unit: "kg/m" },
    ],
  },
  plain: {
    tex: String.raw`f = 0.185\,\frac{v}{d}`,
    symbols: [TONE, WIND, THICK],
  },
  roshko: {
    tex: String.raw`f = 0.212\left(1 - \frac{21.2}{\mathrm{Re}}\right)\frac{v}{d}`,
    symbols: [TONE, REYNOLDS, WIND, THICK],
  },
  slope: {
    tex: String.raw`\Delta f = 0.195\,\frac{\Delta v}{d}`,
    symbols: [
      { tex: String.raw`\Delta f`, key: "aeolian_df", unit: "Hz" },
      { tex: String.raw`\Delta v`, key: "aeolian_dv", unit: "m/s" },
      THICK,
    ],
  },
  note: {
    tex: String.raw`\begin{gathered} f_n = \frac{n\,c}{2L} \\[4pt] v = \frac{f_n\,d}{0.195} + \frac{20.1\,\nu}{d} \end{gathered}`,
    symbols: [OWN, NUMBER, WAVE, LENGTH, WIND, THICK, VISCOSITY],
  },
});
