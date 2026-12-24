import { exhibitChecks } from "../check-types";
import cases from "./heliumvoice.json";

export const CHECKS = exhibitChecks(cases, {
  helium: {
    tex: String.raw`c = \sqrt{\frac{\gamma R T}{M}}, \qquad \gamma = \frac{5}{3}`,
    symbols: [
      { tex: String.raw`c`, key: "heliumvoice_c", unit: "m/s" },
      { tex: String.raw`\gamma`, key: "heliumvoice_gamma" },
      { tex: String.raw`R`, key: "heliumvoice_R", unit: "J/(mol·K)" },
      { tex: String.raw`T`, key: "heliumvoice_T", unit: "K" },
      { tex: String.raw`M`, key: "heliumvoice_M", unit: "kg/mol" },
    ],
  },
  sf6: {
    tex: String.raw`c = c_0\,\sqrt{\frac{T}{T_0}}`,
    symbols: [
      { tex: String.raw`c`, key: "heliumvoice_c", unit: "m/s" },
      { tex: String.raw`c_0`, key: "heliumvoice_c0", unit: "m/s" },
      { tex: String.raw`T`, key: "heliumvoice_T", unit: "K" },
      { tex: String.raw`T_0`, key: "heliumvoice_T0", unit: "K" },
    ],
  },
  diver: {
    tex: String.raw`\frac{c}{c_L} = 2.7`,
    symbols: [
      { tex: String.raw`c`, key: "heliumvoice_c", unit: "m/s" },
      { tex: String.raw`c_L`, key: "heliumvoice_cL", unit: "m/s" },
    ],
  },
  half: {
    tex: String.raw`\begin{aligned} M &= \tfrac{1}{2}\,(M_H + M_L) \\ \gamma &= \frac{3R}{3R - R} = \frac{3}{2} \\ c &= \sqrt{\frac{\gamma R T}{M}} \end{aligned}`,
    symbols: [
      { tex: String.raw`M`, key: "heliumvoice_M", unit: "kg/mol" },
      { tex: String.raw`M_H`, key: "heliumvoice_MH", unit: "kg/mol" },
      { tex: String.raw`M_L`, key: "heliumvoice_ML", unit: "kg/mol" },
      { tex: String.raw`\gamma`, key: "heliumvoice_gamma" },
      { tex: String.raw`R`, key: "heliumvoice_R", unit: "J/(mol·K)" },
      { tex: String.raw`c`, key: "heliumvoice_c", unit: "m/s" },
      { tex: String.raw`T`, key: "heliumvoice_T", unit: "K" },
    ],
  },
  walls: {
    tex: String.raw`f_a = \sqrt{F_1^2 + F_w^2}`,
    symbols: [
      { tex: String.raw`f_a`, key: "heliumvoice_fa", unit: "Hz" },
      { tex: String.raw`F_1`, key: "heliumvoice_F1", unit: "Hz" },
      { tex: String.raw`F_w`, key: "heliumvoice_Fw", unit: "Hz" },
    ],
  },
  shift: {
    tex: String.raw`\begin{aligned} f_h &= \frac{c}{c_L}\,\sqrt{f_a^2 + k\,F_w^2} \\ k &= \frac{c_L^2\,\gamma}{c^2\,\gamma_L} - 1 \end{aligned}`,
    symbols: [
      { tex: String.raw`f_h`, key: "heliumvoice_fh", unit: "Hz" },
      { tex: String.raw`c`, key: "heliumvoice_c", unit: "m/s" },
      { tex: String.raw`c_L`, key: "heliumvoice_cL", unit: "m/s" },
      { tex: String.raw`f_a`, key: "heliumvoice_fa", unit: "Hz" },
      { tex: String.raw`F_w`, key: "heliumvoice_Fw", unit: "Hz" },
      { tex: String.raw`\gamma`, key: "heliumvoice_gamma" },
      { tex: String.raw`\gamma_L`, key: "heliumvoice_gammaL" },
    ],
  },
});
