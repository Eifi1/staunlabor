import { exhibitChecks } from "../check-types";
import cases from "./timpani.json";

const TONE = { tex: "f_m", key: "timpani_f", unit: "Hz" };
const ROOT = { tex: "j_m", key: "timpani_j" };
const RADIUS = { tex: "a", key: "timpani_a", unit: "m" };
const TENSION = { tex: "T", key: "timpani_T", unit: "N/m" };
const OWN = { tex: String.raw`\sigma`, key: "timpani_sigma", unit: "kg/m²" };
const AIR = { tex: String.raw`\mu_m`, key: "timpani_mu", unit: "kg/m²" };

/** Two tones of one head over the kettle. */
const ratioOf = (m: number) => ({
  tex: String.raw`\frac{f_${m}}{f_1} = \frac{j_${m}}{j_1}\sqrt{\frac{\sigma + \mu_1}{\sigma + \mu_${m}}}`,
  symbols: [TONE, ROOT, OWN, AIR],
});

export const CHECKS = exhibitChecks(cases, {
  bare_lowest: {
    tex: String.raw`\begin{gathered} f_0 = \frac{0.766}{2a}\sqrt{\frac{T}{\sigma}} \\ T = 5360\ \text{N/m}, \quad a = 0.32\ \text{m} \end{gathered}`,
    symbols: [TONE, TENSION, OWN, RADIUS],
  },
  bare_second: {
    tex: String.raw`\frac{f_2}{f_1} = \frac{j_2}{j_1}`,
    symbols: [TONE, ROOT],
  },
  principal: {
    tex: String.raw`f_1 = \frac{j_1}{2\pi a}\sqrt{\frac{T}{\sigma + \mu_1}}`,
    symbols: [TONE, ROOT, RADIUS, TENSION, OWN, AIR],
  },
  second: ratioOf(2),
  fourth: ratioOf(4),
  ring: {
    tex: String.raw`t_{60} = \frac{\ln 1000}{\gamma}`,
    symbols: [
      { tex: "t_{60}", key: "timpani_t60", unit: "s" },
      { tex: String.raw`\gamma`, key: "timpani_gamma", unit: "1/s" },
    ],
  },
});
