import { exhibitChecks } from "../check-types";
import cases from "./radio.json";

export const CHECKS = exhibitChecks(cases, {
  capacitor: {
    tex: String.raw`C = \frac{1}{(2\pi f_0)^2\,L}`,
    symbols: [
      { tex: "C", key: "radio_C", unit: "F" },
      { tex: "f_0", key: "radio_f0", unit: "Hz" },
      { tex: "L", key: "radio_L", unit: "H" },
    ],
  },
  bandwidth: {
    tex: String.raw`\Delta f = \frac{f_0}{Q}`,
    symbols: [
      { tex: String.raw`\Delta f`, key: "radio_df", unit: "Hz" },
      { tex: "f_0", key: "radio_f0", unit: "Hz" },
      { tex: "Q", key: "radio_Q" },
    ],
  },
  losses: {
    tex: String.raw`R = Q\cdot 2\pi f_0\,L`,
    symbols: [
      { tex: "R", key: "radio_R", unit: "Ω" },
      { tex: "Q", key: "radio_Q" },
      { tex: "f_0", key: "radio_f0", unit: "Hz" },
      { tex: "L", key: "radio_L", unit: "H" },
    ],
  },
  dying: {
    tex: String.raw`\tau = \frac{1}{\pi\,\Delta f}`,
    symbols: [
      { tex: String.raw`\tau`, key: "radio_tau", unit: "s" },
      { tex: String.raw`\Delta f`, key: "radio_df", unit: "Hz" },
    ],
  },
  neighbour: {
    tex: String.raw`|H| = \frac{1/R}{\sqrt{\dfrac{1}{R^2} + \left(\omega C - \dfrac{1}{\omega L}\right)^2}}`,
    symbols: [
      { tex: "H", key: "radio_H" },
      { tex: "R", key: "radio_R", unit: "Ω" },
      { tex: String.raw`\omega`, key: "radio_w", unit: "1/s" },
      { tex: "C", key: "radio_C", unit: "F" },
      { tex: "L", key: "radio_L", unit: "H" },
    ],
  },
  treble: {
    tex: String.raw`a = \tfrac{1}{2}\,\big|H_+ + H_-^{*}\big|`,
    symbols: [
      { tex: "a", key: "radio_a" },
      { tex: String.raw`H_+, H_-`, key: "radio_Hpm" },
      { tex: "{}^{*}", key: "radio_star" },
    ],
  },
});
