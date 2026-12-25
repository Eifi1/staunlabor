import { exhibitChecks } from "../check-types";
import cases from "./teslacoil.json";

const FIRST_C = { tex: "C_1", key: "teslacoil_C1", unit: "F" };
const SECOND_C = { tex: "C_2", key: "teslacoil_C2", unit: "F" };
const FIRST_V = { tex: "V_1", key: "teslacoil_V1", unit: "V" };
const SECOND_V = { tex: "V_2", key: "teslacoil_V2", unit: "V" };
const COUPLING = { tex: "k", key: "teslacoil_k" };
const LOW = { tex: "f_-", key: "teslacoil_low", unit: "Hz" };
const HIGH = { tex: "f_+", key: "teslacoil_high", unit: "Hz" };
const REACHED = { tex: "V", key: "teslacoil_V", unit: "V" };

export const CHECKS = exhibitChecks(cases, {
  joules: {
    tex: String.raw`W = \tfrac{1}{2} C_1 V_1^2`,
    symbols: [{ tex: "W", key: "teslacoil_W", unit: "J" }, FIRST_C, FIRST_V],
  },
  volts: {
    tex: String.raw`V_2 = V_1 \sqrt{\frac{C_1}{C_2}}`,
    symbols: [SECOND_V, FIRST_V, FIRST_C, SECOND_C],
  },
  split: {
    tex: String.raw`f_- = \frac{f}{\sqrt{1 + k}}`,
    symbols: [LOW, { tex: "f", key: "teslacoil_f", unit: "Hz" }, COUPLING],
  },
  twice: {
    tex: String.raw`\frac{f_+}{f_-} = \sqrt{\frac{1 + k}{1 - k}}`,
    symbols: [HIGH, LOW, COUPLING],
  },
  drude: {
    tex: String.raw`\frac{V}{V_2} = \frac{1.74}{2}`,
    symbols: [REACHED, SECOND_V],
  },
  detuned: {
    tex: String.raw`\begin{gathered} \frac{V}{V_2} = \frac{1}{\sqrt{1 + (\delta/2k)^2}} \\[4pt] \delta = \frac{f_1}{f_2} - \frac{f_2}{f_1} \end{gathered}`,
    symbols: [
      REACHED,
      SECOND_V,
      { tex: String.raw`\delta`, key: "teslacoil_delta" },
      COUPLING,
      { tex: "f_1, f_2", key: "teslacoil_f12", unit: "Hz" },
    ],
  },
});
