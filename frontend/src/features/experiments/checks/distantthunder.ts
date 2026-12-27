import { exhibitChecks } from "../check-types";
import cases from "./distantthunder.json";

const TAKEN = { tex: "A", key: "distantthunder_A", unit: "dB" };
const PER_KM = { tex: "a", key: "distantthunder_a", unit: "dB/km" };
const FAR = { tex: "d", key: "distantthunder_d", unit: "km" };
const LAW = { tex: String.raw`A = a\,d`, symbols: [TAKEN, PER_KM, FAR] };

export const CHECKS = exhibitChecks(cases, {
  bass: LAW,
  hiss: LAW,
  dry: LAW,
  foghorn: {
    tex: String.raw`\begin{aligned} A ={}& 8.686\,d\,f^2 \\ &\cdot \big(1.84\cdot10^{-11}\,\vartheta^{1/2} \\ &\quad + \vartheta^{-5/2}\,(z_\text{O} + z_\text{N})\big) \end{aligned}`,
    symbols: [
      TAKEN,
      { tex: "d", key: "distantthunder_d_m", unit: "m" },
      { tex: "f", key: "distantthunder_f", unit: "Hz" },
      { tex: String.raw`\vartheta`, key: "distantthunder_theta" },
      { tex: String.raw`z_\text{O},\ z_\text{N}`, key: "distantthunder_z", unit: "s²/m" },
    ],
  },
  spread: {
    tex: String.raw`A_\text{S} = 20\,\lg\frac{d}{d_0}`,
    symbols: [
      { tex: String.raw`A_\text{S}`, key: "distantthunder_AS", unit: "dB" },
      FAR,
      { tex: "d_0", key: "distantthunder_d0", unit: "km" },
    ],
  },
  tenth: {
    tex: String.raw`d_{10} = \frac{20\ \text{dB}}{a}`,
    symbols: [{ tex: "d_{10}", key: "distantthunder_d10", unit: "km" }, PER_KM],
  },
});
