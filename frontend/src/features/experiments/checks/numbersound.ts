import { exhibitChecks } from "../check-types";
import cases from "./numbersound.json";

const REFERENCE = { tex: "U", key: "numbersound_U", unit: "V" };
const DIGITS = { tex: "n", key: "numbersound_n" };
const LEAD = { tex: "L", key: "numbersound_L", unit: "dB" };

export const CHECKS = exhibitChecks(cases, {
  highest: {
    tex: String.raw`V = U\,\frac{D}{2^n} = 3.3\cdot\frac{31}{32}`,
    symbols: [{ tex: "V", key: "numbersound_V", unit: "V" }, REFERENCE, { tex: "D", key: "numbersound_D" }, DIGITS],
  },
  step: {
    tex: String.raw`\Delta V = \frac{U}{2^n} = \frac{3.3}{32}`,
    symbols: [{ tex: String.raw`\Delta V`, key: "numbersound_dV", unit: "V" }, REFERENCE, DIGITS],
  },
  rule: {
    tex: String.raw`L \approx 1.761 + 6.02\,n`,
    symbols: [LEAD, DIGITS],
  },
  per_digit: {
    tex: String.raw`L_8 - L_7 \approx 10\,\log_{10} 4`,
    symbols: [{ tex: "L_n", key: "numbersound_Ln", unit: "dB" }],
  },
  one_digit: {
    tex: String.raw`L = -10\,\log_{10}\!\left(\frac{\pi^2}{8} - 1\right)`,
    symbols: [LEAD],
  },
  crossing: {
    tex: String.raw`\begin{aligned} \Delta V &= U\,\frac{2}{4.02} \\ &\quad - U\,\frac{127}{128}\cdot\frac{2.02}{4.02} \end{aligned}`,
    symbols: [{ tex: String.raw`\Delta V`, key: "numbersound_jump", unit: "V" }, REFERENCE],
  },
});
