import { exhibitChecks } from "../check-types";
import cases from "./picketfence.json";

const TONE = { tex: "f", key: "picketfence_f", unit: "Hz" };
const SOUND = { tex: "c", key: "picketfence_c", unit: "m/s" };
const SPACING = { tex: "d", key: "picketfence_d", unit: "m" };
const DISTANCE = { tex: "a", key: "picketfence_a", unit: "m" };

export const CHECKS = exhibitChecks(cases, {
  floor: {
    tex: String.raw`f_0 = \frac{c}{2\,d}`,
    symbols: [{ tex: "f_0", key: "picketfence_f0", unit: "Hz" }, SOUND, SPACING],
  },
  ways: {
    tex: String.raw`\begin{aligned} \frac{\Delta r}{d} &= \sqrt{50^2 + 21^2} \\ &\quad - \sqrt{50^2 + 20^2} \end{aligned}`,
    symbols: [{ tex: String.raw`\Delta r`, key: "picketfence_dr", unit: "m" }, SPACING],
  },
  octave: {
    tex: String.raw`\frac{f(2a)}{f(a)} = \frac{2a}{a}`,
    symbols: [TONE, DISTANCE],
  },
  lasted: {
    tex: String.raw`\Delta t = \frac{2}{c}\left(\sqrt{a^2 + L^2} - a\right)`,
    symbols: [
      { tex: String.raw`\Delta t`, key: "picketfence_dt", unit: "s" },
      SOUND,
      DISTANCE,
      { tex: "L", key: "picketfence_L", unit: "m" },
    ],
  },
  line: {
    tex: String.raw`\frac{\lambda}{d} = \frac{c}{f\,d} = 2`,
    symbols: [{ tex: String.raw`\lambda`, key: "picketfence_lambda", unit: "m" }, SOUND, TONE, SPACING],
  },
  last: {
    tex: String.raw`\begin{aligned} \Delta r &= \sqrt{3^2 + 14.85^2} \\ &\quad - \sqrt{3^2 + 14.7^2} \\[4pt] f &= \frac{c}{2\,\Delta r} \end{aligned}`,
    symbols: [TONE, SOUND, { tex: String.raw`\Delta r`, key: "picketfence_dr", unit: "m" }],
  },
});
