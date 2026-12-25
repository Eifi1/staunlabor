import { exhibitChecks } from "../check-types";
import cases from "./glowstick.json";

export const CHECKS = exhibitChecks(cases, {
  share: {
    tex: String.raw`e^{-E/(RT)} = e^{-50\,000/(8.31\,\cdot\,293)} = 1.21\cdot 10^{-9}`,
    symbols: [
      { tex: "E", key: "glowstick_E", unit: "kJ/mol" },
      { tex: "R", key: "glowstick_R", unit: "J/(mol·K)" },
      { tex: "T", key: "glowstick_T", unit: "K" },
    ],
  },
  double: {
    tex: String.raw`\frac{k(30\,^\circ\mathrm{C})}{k(20\,^\circ\mathrm{C})} = \frac{2.38\cdot 10^{-9}}{1.21\cdot 10^{-9}} = 1.97`,
    symbols: [{ tex: "k", key: "glowstick_k", unit: "1/min" }],
  },
  cooler: {
    tex: String.raw`\frac{t_{1/2}(14\,^\circ\mathrm{C})}{t_{1/2}(24\,^\circ\mathrm{C})} \approx 2`,
    symbols: [{ tex: String.raw`t_{1/2}`, key: "glowstick_half", unit: "min" }],
  },
  warmer: {
    tex: String.raw`\frac{I(34\,^\circ\mathrm{C})}{I(24\,^\circ\mathrm{C})} \approx 2`,
    symbols: [{ tex: "I", key: "glowstick_I" }],
  },
  milk: {
    tex: String.raw`\frac{t(4\,^\circ\mathrm{C})}{t(25\,^\circ\mathrm{C})} = \frac{404\,\mathrm{h}}{53\,\mathrm{h}} = 7.62`,
    symbols: [{ tex: "t", key: "glowstick_t", unit: "h" }],
  },
  school: {
    tex: String.raw`E = R\,\frac{\ln\left(I_2/I_1\right)}{1/T_1 - 1/T_2} \approx 58.6\,\tfrac{\mathrm{kJ}}{\mathrm{mol}}`,
    symbols: [
      { tex: "E", key: "glowstick_E", unit: "kJ/mol" },
      { tex: "I_1,\\ I_2", key: "glowstick_I12" },
      { tex: "T_1,\\ T_2", key: "glowstick_T12", unit: "K" },
      { tex: "R", key: "glowstick_R", unit: "J/(mol·K)" },
    ],
  },
});
