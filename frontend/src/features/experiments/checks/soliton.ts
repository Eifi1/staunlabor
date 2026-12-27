import { exhibitChecks } from "../check-types";
import cases from "./soliton.json";

export const CHECKS = exhibitChecks(cases, {
  russell: {
    tex: String.raw`c = \sqrt{g\,(h + H)}`,
    symbols: [
      { tex: "c", key: "soliton_c", unit: "m/s" },
      { tex: "g", key: "soliton_g", unit: "m/s²" },
      { tex: "h", key: "soliton_h", unit: "m" },
      { tex: "H", key: "soliton_H", unit: "m" },
    ],
  },
  length: {
    tex: String.raw`\begin{gathered} L = 2\,\Delta\,\operatorname{arcosh}\sqrt{2} \\ \Delta = h\,\sqrt{\frac{4h}{3H}} \end{gathered}`,
    symbols: [
      { tex: "L", key: "soliton_L", unit: "m" },
      { tex: String.raw`\Delta`, key: "soliton_D", unit: "m" },
      { tex: "h", key: "soliton_h", unit: "m" },
      { tex: "H", key: "soliton_H", unit: "m" },
    ],
  },
  balance: {
    tex: String.raw`\begin{gathered} c = c_0 + \frac{3c_0}{4h}\,H + \frac{c_0h^2}{6H}\,\eta'' \\ \eta'' = -\frac{2H}{\Delta^2} \end{gathered}`,
    symbols: [
      { tex: "c", key: "soliton_c", unit: "m/s" },
      { tex: "c_0", key: "soliton_c0", unit: "m/s" },
      { tex: "h", key: "soliton_h", unit: "m" },
      { tex: "H", key: "soliton_H", unit: "m" },
      { tex: String.raw`\eta''`, key: "soliton_bend", unit: "1/m" },
      { tex: String.raw`\Delta`, key: "soliton_D", unit: "m" },
    ],
  },
  meeting: {
    tex: String.raw`\eta = \frac{4h^3}{3}\left(\frac{F''}{F} - \frac{F'^2}{F^2}\right)`,
    symbols: [
      { tex: String.raw`\eta`, key: "soliton_eta", unit: "m" },
      { tex: "h", key: "soliton_h", unit: "m" },
      { tex: "F", key: "soliton_F" },
    ],
  },
  jump: {
    tex: String.raw`\delta_1 = \Delta_1\,\ln\frac{1/\Delta_1 + 1/\Delta_2}{1/\Delta_1 - 1/\Delta_2}`,
    symbols: [
      { tex: String.raw`\delta_1`, key: "soliton_d1", unit: "m" },
      { tex: String.raw`\Delta_1`, key: "soliton_D1", unit: "m" },
      { tex: String.raw`\Delta_2`, key: "soliton_D2", unit: "m" },
    ],
  },
  breaking: {
    tex: String.raw`\begin{gathered} t_b = \frac{-1}{\min f'(x)} \\ f = \frac{3c_0}{2h}\,H\,\operatorname{sech}^2\frac{x}{\Delta} \end{gathered}`,
    symbols: [
      { tex: "t_b", key: "soliton_tb", unit: "s" },
      { tex: "f", key: "soliton_f", unit: "m/s" },
      { tex: "x", key: "soliton_x", unit: "m" },
      { tex: "c_0", key: "soliton_c0", unit: "m/s" },
      { tex: "h", key: "soliton_h", unit: "m" },
      { tex: "H", key: "soliton_H", unit: "m" },
      { tex: String.raw`\Delta`, key: "soliton_D", unit: "m" },
    ],
  },
});
