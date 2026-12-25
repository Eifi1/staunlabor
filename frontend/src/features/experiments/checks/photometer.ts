import { exhibitChecks } from "../check-types";
import cases from "./photometer.json";

export const CHECKS = exhibitChecks(cases, {
  equal_light: {
    tex: String.raw`\frac{I_A}{I_B} = \frac{a^2}{b^2}, \quad a + b = L \ \Rightarrow\ a = \frac{L}{1 + \sqrt{I_B/I_A}}, \qquad I_B = \frac{200\ \text{lm}}{4\pi\ \text{sr}}`,
    symbols: [
      { tex: "I_A", key: "photometer_IA", unit: "cd" },
      { tex: "I_B", key: "photometer_IB", unit: "cd" },
      { tex: "a", key: "photometer_a", unit: "m" },
      { tex: "b", key: "photometer_b", unit: "m" },
      { tex: "L", key: "photometer_L", unit: "m" },
    ],
  },
  talbot: {
    tex: String.raw`\frac{t}{t + t'}\,\frac{I}{a^2} = \frac{I}{b^2}, \quad t = t' \ \Rightarrow\ a = \frac{L}{1 + \sqrt{2}}`,
    symbols: [
      { tex: "t", key: "photometer_t", unit: "s" },
      { tex: "t'", key: "photometer_tp", unit: "s" },
      { tex: "I", key: "photometer_I", unit: "cd" },
      { tex: "a", key: "photometer_a", unit: "m" },
      { tex: "b", key: "photometer_b", unit: "m" },
      { tex: "L", key: "photometer_L", unit: "m" },
    ],
  },
  sheet: {
    tex: String.raw`R_\infty = 1 + \frac{K}{S} - \sqrt{\left(\frac{K}{S}\right)^2 + 2\,\frac{K}{S}}, \quad q = S\,W\left(\frac{1}{R_\infty} - R_\infty\right), \quad R_0 = \frac{e^q - 1}{e^q/R_\infty - R_\infty}`,
    symbols: [
      { tex: String.raw`R_\infty`, key: "photometer_Rinf" },
      { tex: "R_0", key: "photometer_R0" },
      { tex: "K", key: "photometer_K", unit: "m²/kg" },
      { tex: "S", key: "photometer_S", unit: "m²/kg" },
      { tex: "W", key: "photometer_W", unit: "kg/m²" },
      { tex: "q", key: "photometer_q" },
    ],
  },
  art: {
    tex: String.raw`A(R, T) = \frac{(1 - R)^2 - T^2}{R} = \frac{2K}{S}`,
    symbols: [
      { tex: "A", key: "photometer_A" },
      { tex: "R", key: "photometer_R" },
      { tex: "T", key: "photometer_T" },
      { tex: "K", key: "photometer_K", unit: "m²/kg" },
      { tex: "S", key: "photometer_S", unit: "m²/kg" },
    ],
  },
  turn_round: {
    tex: String.raw`\bar{a} = \tfrac{1}{2}\,(a_1 + a_2), \qquad \frac{I_A}{I_B} = \frac{\bar{a}^2}{(L - \bar{a})^2}`,
    symbols: [
      { tex: "a_1, a_2", key: "photometer_a12", unit: "m" },
      { tex: String.raw`\bar{a}`, key: "photometer_abar", unit: "m" },
      { tex: "I_A", key: "photometer_IA", unit: "cd" },
      { tex: "I_B", key: "photometer_IB", unit: "cd" },
      { tex: "L", key: "photometer_L", unit: "m" },
    ],
  },
  weber: {
    tex: String.raw`C = \frac{R_s\,\rho + T_s}{R_p\,\rho + T_p} - 1 = \pm c, \qquad \rho = \frac{E_L}{E_R} = \left(\frac{L - x}{x}\right)^{\!2}`,
    symbols: [
      { tex: "C", key: "photometer_C" },
      { tex: "c", key: "photometer_c" },
      { tex: "R_p, T_p", key: "photometer_RTp" },
      { tex: "R_s, T_s", key: "photometer_RTs" },
      { tex: String.raw`\rho`, key: "photometer_rho" },
      { tex: "E_L, E_R", key: "photometer_E", unit: "lx" },
      { tex: "x", key: "photometer_x", unit: "m" },
      { tex: "L", key: "photometer_L", unit: "m" },
    ],
  },
});
