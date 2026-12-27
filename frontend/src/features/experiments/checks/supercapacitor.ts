import { exhibitChecks } from "../check-types";
import cases from "./supercapacitor.json";

export const CHECKS = exhibitChecks(cases, {
  energy: {
    tex: String.raw`\begin{gathered} E = \frac{C\,U^2}{2} \\[0.4em] {} = \frac{3000 \cdot 2.7^2}{2 \cdot 3600}\ \text{Wh} \end{gathered}`,
    symbols: [
      { tex: "E", key: "supercapacitor_E", unit: "Wh" },
      { tex: "C", key: "supercapacitor_C", unit: "F" },
      { tex: "U", key: "supercapacitor_U", unit: "V" },
    ],
  },
  usable: {
    tex: String.raw`E = \frac{C}{2}\left(U_\text{max}^2 - U_\text{min}^2\right)`,
    symbols: [
      { tex: "E", key: "supercapacitor_E", unit: "Wh" },
      { tex: "C", key: "supercapacitor_C", unit: "F" },
      { tex: String.raw`U_\text{max}`, key: "supercapacitor_Umax", unit: "V" },
      { tex: String.raw`U_\text{min}`, key: "supercapacitor_Umin", unit: "V" },
    ],
  },
  matched: {
    tex: String.raw`p = \frac{U^2}{4\,R\,m}`,
    symbols: [
      { tex: "p", key: "supercapacitor_p", unit: "kW/kg" },
      { tex: "U", key: "supercapacitor_Umax", unit: "V" },
      { tex: "R", key: "supercapacitor_R", unit: "Ω" },
      { tex: "m", key: "supercapacitor_m", unit: "kg" },
    ],
  },
  battery: {
    tex: String.raw`E = n\,E_1 = 10 \cdot 10.3\ \text{Wh}`,
    symbols: [
      { tex: "E", key: "supercapacitor_E", unit: "Wh" },
      { tex: "n", key: "supercapacitor_n" },
      { tex: "E_1", key: "supercapacitor_E1", unit: "Wh" },
    ],
  },
  summed: {
    tex: String.raw`\begin{gathered} t = \sum \frac{C\,\Delta U}{I}, \\[0.4em] P = U\,I - R\,I^2 \end{gathered}`,
    symbols: [
      { tex: "t", key: "supercapacitor_t", unit: "s" },
      { tex: "C", key: "supercapacitor_C", unit: "F" },
      { tex: "U", key: "supercapacitor_U", unit: "V" },
      { tex: "I", key: "supercapacitor_I", unit: "A" },
      { tex: "P", key: "supercapacitor_P", unit: "W" },
      { tex: "R", key: "supercapacitor_R", unit: "Ω" },
    ],
  },
  charging: {
    tex: String.raw`t = \frac{Q}{I} = \frac{2.8\ \text{Ah}}{8.4\ \text{A}}`,
    symbols: [
      { tex: "t", key: "supercapacitor_t", unit: "h" },
      { tex: "Q", key: "supercapacitor_Q", unit: "Ah" },
      { tex: "I", key: "supercapacitor_I", unit: "A" },
    ],
  },
});
