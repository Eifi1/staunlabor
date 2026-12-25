import { exhibitChecks } from "../check-types";
import cases from "./rfid.json";

export const CHECKS = exhibitChecks(cases, {
  field: {
    tex: String.raw`B = \frac{\mu_0\,N I\,a^2}{2\,(a^2 + x^2)^{3/2}} = 44.9\ \mathrm{nT}`,
    symbols: [
      { tex: "B", key: "rfid_B", unit: "T" },
      { tex: String.raw`\mu_0`, key: "rfid_mu0", unit: "T·m/A" },
      { tex: "N I", key: "rfid_NI", unit: "A" },
      { tex: "a", key: "rfid_a", unit: "m" },
      { tex: "x", key: "rfid_x", unit: "m" },
    ],
  },
  best_loop: {
    tex: String.raw`a = \sqrt{2}\,x = \sqrt{2} \cdot 8\ \mathrm{cm}`,
    symbols: [
      { tex: "a", key: "rfid_a", unit: "m" },
      { tex: "x", key: "rfid_x", unit: "m" },
    ],
  },
  induced: {
    tex: String.raw`u = \sqrt{2} \cdot 2\pi f\,N_2\,S\,\mu_0 H`,
    symbols: [
      { tex: "u", key: "rfid_u", unit: "V" },
      { tex: "f", key: "rfid_f", unit: "Hz" },
      { tex: "N_2", key: "rfid_N2" },
      { tex: "S", key: "rfid_S", unit: "m²" },
      { tex: String.raw`\mu_0`, key: "rfid_mu0", unit: "T·m/A" },
      { tex: "H", key: "rfid_H", unit: "A/m" },
    ],
  },
  capacitor: {
    tex: String.raw`C = \frac{1}{(2\pi f_0)^2\,L_2}`,
    symbols: [
      { tex: "C", key: "rfid_C", unit: "F" },
      { tex: "f_0", key: "rfid_f0", unit: "Hz" },
      { tex: "L_2", key: "rfid_L2", unit: "H" },
    ],
  },
  limits: {
    tex: String.raw`\left(1 + \frac{x^2}{a^2}\right)^{3/2} = \frac{7.5}{1.5} = 5`,
    symbols: [
      { tex: "x", key: "rfid_x", unit: "m" },
      { tex: "a", key: "rfid_a", unit: "m" },
    ],
  },
  answer: {
    tex: String.raw`\begin{aligned} j\omega M I_1 &= (R_2 + j\omega L_2)\,i_2 + U \\ i_2 &= (G + j\omega C)\,U \\ V_1 &= j\omega L_1 I_1 - j\omega M i_2 \\ q &= \frac{|V_1' - V_1|}{\omega L_1 I_1} \end{aligned}`,
    symbols: [
      { tex: String.raw`\omega`, key: "rfid_omega", unit: "rad/s" },
      { tex: "M", key: "rfid_M", unit: "H" },
      { tex: "I_1", key: "rfid_I1", unit: "A" },
      { tex: "R_2", key: "rfid_R2", unit: "Ω" },
      { tex: "L_2", key: "rfid_L2", unit: "H" },
      { tex: "i_2", key: "rfid_i2", unit: "A" },
      { tex: "U", key: "rfid_U", unit: "V" },
      { tex: "G", key: "rfid_G", unit: "S" },
      { tex: "C", key: "rfid_C", unit: "F" },
      { tex: "V_1, V_1'", key: "rfid_V1", unit: "V" },
      { tex: "L_1", key: "rfid_L1", unit: "H" },
      { tex: "q", key: "rfid_q" },
    ],
  },
});
