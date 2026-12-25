import { exhibitChecks } from "../check-types";
import cases from "./dimmer.json";

const SHARE = { tex: "s", key: "dimmer_s" };
const BLOCKED = { tex: String.raw`\alpha`, key: "dimmer_alpha", unit: "rad" };
const MAINS = { tex: "U", key: "dimmer_U", unit: "V" };
const EFFECTIVE = { tex: String.raw`U_\text{eff}`, key: "dimmer_Ueff", unit: "V" };
const THROUGH = String.raw`s = 1 - \frac{\alpha}{\pi} + \frac{\sin 2\alpha}{2\pi}`;

export const CHECKS = exhibitChecks(cases, {
  nearly_all: { tex: THROUGH, symbols: [SHARE, BLOCKED] },
  nearly_none: { tex: THROUGH, symbols: [SHARE, BLOCKED] },
  jump: {
    tex: String.raw`\Delta U = \sqrt{2}\,U \sin\alpha`,
    symbols: [{ tex: String.raw`\Delta U`, key: "dimmer_dU", unit: "V" }, MAINS, BLOCKED],
  },
  ripple: {
    tex: String.raw`m = \frac{1}{\sqrt{1 + (4\pi f \tau)^2}}`,
    symbols: [
      { tex: "m", key: "dimmer_m" },
      { tex: "f", key: "dimmer_f", unit: "Hz" },
      { tex: String.raw`\tau`, key: "dimmer_tau", unit: "s" },
    ],
  },
  half: { tex: String.raw`U_\text{eff} = \frac{U}{\sqrt{2}}`, symbols: [EFFECTIVE, MAINS] },
  resistor: {
    tex: String.raw`\begin{aligned} P_R &= I\,(U - U_\text{eff}) \\[4pt] I &= \frac{P}{U}\,\frac{U_\text{eff}}{U} \end{aligned}`,
    symbols: [
      { tex: "P_R", key: "dimmer_PR", unit: "W" },
      { tex: "I", key: "dimmer_I", unit: "A" },
      MAINS,
      EFFECTIVE,
      { tex: "P", key: "dimmer_P", unit: "W" },
    ],
  },
});
