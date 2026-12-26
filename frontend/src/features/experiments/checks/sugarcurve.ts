import { exhibitChecks } from "../check-types";
import cases from "./sugarcurve.json";

const SUGAR = { tex: "G", key: "sugarcurve_G", unit: "mmol/L" };
const FASTING = { tex: "G_b", key: "sugarcurve_Gb", unit: "mmol/L" };
const STEP = { tex: "h", key: "sugarcurve_h", unit: "min" };

export const CHECKS = exhibitChecks(cases, {
  half_hour: { tex: String.raw`|G(30) - 7.81| < 1.37`, symbols: [SUGAR] },
  two_hours: { tex: String.raw`|G(120) - 5.81| < 0.96`, symbols: [SUGAR] },
  blood: {
    tex: String.raw`m = G_b\,V_B\,M`,
    symbols: [
      { tex: "m", key: "sugarcurve_m", unit: "g" },
      FASTING,
      { tex: "V_B", key: "sugarcurve_VB", unit: "L" },
      { tex: "M", key: "sugarcurve_M", unit: "g/mmol" },
    ],
  },
  all: {
    tex: String.raw`\begin{aligned} G &= G_b + \frac{f\,M_0}{V} \\ &= 5 + \frac{0.005551 \cdot 75\,000}{17} \end{aligned}`,
    symbols: [
      SUGAR,
      FASTING,
      { tex: "f", key: "sugarcurve_f", unit: "mmol/mg" },
      { tex: "M_0", key: "sugarcurve_M0", unit: "mg" },
      { tex: "V", key: "sugarcurve_V", unit: "L" },
    ],
  },
  peak: {
    tex: String.raw`\begin{gathered} G(t + h) = G(t) + h\,\frac{\mathrm{d}G}{\mathrm{d}t} \\[4pt] h = \tfrac{1}{200} \end{gathered}`,
    symbols: [SUGAR, STEP],
  },
  held: {
    tex: String.raw`\begin{gathered} a = 0 \;\Rightarrow\; I = I_b \\[4pt] G(t + h) = G(t) + h\,\frac{\mathrm{d}G}{\mathrm{d}t} \end{gathered}`,
    symbols: [
      { tex: "a", key: "sugarcurve_a" },
      { tex: "I", key: "sugarcurve_I", unit: "mU/L" },
      { tex: "I_b", key: "sugarcurve_Ib", unit: "mU/L" },
      SUGAR,
      STEP,
    ],
  },
});
