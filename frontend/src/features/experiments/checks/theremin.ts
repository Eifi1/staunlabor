import { exhibitChecks } from "../check-types";
import cases from "./theremin.json";

export const CHECKS = exhibitChecks(cases, {
  fixed: {
    tex: String.raw`f_1 = \frac{1}{2\pi\sqrt{L\,(C_t + C_a)}}`,
    symbols: [
      { tex: "f_1", key: "theremin_f1", unit: "Hz" },
      { tex: "L", key: "theremin_L", unit: "H" },
      { tex: "C_t", key: "theremin_Ct", unit: "F" },
      { tex: "C_a", key: "theremin_Ca", unit: "F" },
    ],
  },
  etherwave: {
    tex: String.raw`f = f_1 - f_2 = 285\ \text{kHz} - 282\ \text{kHz}, \qquad C_h = \frac{1}{(2\pi f_2)^2\,L} - C`,
    symbols: [
      { tex: "f", key: "theremin_f", unit: "Hz" },
      { tex: "f_1", key: "theremin_f1", unit: "Hz" },
      { tex: "f_2", key: "theremin_f2", unit: "Hz" },
      { tex: "C_h", key: "theremin_Ch", unit: "F" },
      { tex: "L", key: "theremin_L", unit: "H" },
      { tex: "C", key: "theremin_C", unit: "F" },
    ],
  },
  hand: {
    tex: String.raw`C_h = 4\pi\varepsilon_0\,a\left(\sum_{n=1}^{\infty}\frac{\sinh\ln\big(D + \sqrt{D^2 - 1}\big)}{\sinh\big(n\ln(D + \sqrt{D^2 - 1})\big)} - 1\right), \qquad D = \frac{d}{a}`,
    symbols: [
      { tex: "C_h", key: "theremin_Ch", unit: "F" },
      { tex: String.raw`\varepsilon_0`, key: "theremin_eps0", unit: "F/m" },
      { tex: "a", key: "theremin_a", unit: "m" },
      { tex: "d", key: "theremin_d", unit: "m" },
      { tex: "D", key: "theremin_D" },
      { tex: "n", key: "theremin_n" },
    ],
  },
  far: {
    tex: String.raw`C_h = 4\pi\varepsilon_0\,a\left(\frac{1}{2D} + \frac{1}{4D^2} + \frac{1}{8D^3} + \frac{1}{8D^4} + \frac{3}{32D^5}\right), \qquad D = \frac{d}{a}`,
    symbols: [
      { tex: "C_h", key: "theremin_Ch", unit: "F" },
      { tex: String.raw`\varepsilon_0`, key: "theremin_eps0", unit: "F/m" },
      { tex: "a", key: "theremin_a", unit: "m" },
      { tex: "d", key: "theremin_d", unit: "m" },
      { tex: "D", key: "theremin_D" },
    ],
  },
});
