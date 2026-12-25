import { exhibitChecks } from "../check-types";
import cases from "./fundy.json";

export const CHECKS = exhibitChecks(cases, {
  shelf: {
    tex: String.raw`\frac{\Lambda}{4} = \frac{\sqrt{g h}\;T}{4}`,
    symbols: [
      { tex: String.raw`\Lambda`, key: "fundy_wave", unit: "m" },
      { tex: "g", key: "fundy_g", unit: "m/s²" },
      { tex: "h", key: "fundy_h", unit: "m" },
      { tex: "T", key: "fundy_T", unit: "s" },
    ],
  },
  own: {
    tex: String.raw`T_0 = \frac{4L}{\sqrt{g h}}`,
    symbols: [
      { tex: "T_0", key: "fundy_T0", unit: "s" },
      { tex: "L", key: "fundy_L", unit: "m" },
      { tex: "g", key: "fundy_g", unit: "m/s²" },
      { tex: "h", key: "fundy_h", unit: "m" },
    ],
  },
  geneva: {
    tex: String.raw`T_\mathrm{S} = \frac{2L}{\sqrt{g h}}`,
    symbols: [
      { tex: String.raw`T_\mathrm{S}`, key: "fundy_TS", unit: "s" },
      { tex: "L", key: "fundy_L", unit: "m" },
      { tex: "g", key: "fundy_g", unit: "m/s²" },
      { tex: "h", key: "fundy_h", unit: "m" },
    ],
  },
  alone: {
    tex: String.raw`V = \frac{1}{\left|\cos \kappa L\right|}`,
    symbols: [
      { tex: "V", key: "fundy_V" },
      { tex: String.raw`\kappa`, key: "fundy_kappa", unit: "1/m" },
      { tex: "L", key: "fundy_L", unit: "m" },
    ],
  },
  echoes: {
    tex: String.raw`\begin{gathered} V = \left|2q\,(1 - q^2 + q^4 - \dots)\right| \\ q = e^{-i\kappa L} \end{gathered}`,
    symbols: [
      { tex: "V", key: "fundy_V" },
      { tex: "q", key: "fundy_q" },
      { tex: String.raw`\kappa`, key: "fundy_kappa", unit: "1/m" },
      { tex: "L", key: "fundy_L", unit: "m" },
      { tex: "i", key: "fundy_i" },
    ],
  },
  once: {
    tex: String.raw`\begin{gathered} g\,\frac{\mathrm{d}\eta}{\mathrm{d}y} = (i\omega + \lambda)\,u \\ h\,\frac{\mathrm{d}u}{\mathrm{d}y} = i\omega\,\eta \end{gathered}`,
    symbols: [
      { tex: String.raw`\eta`, key: "fundy_eta", unit: "m" },
      { tex: "u", key: "fundy_u", unit: "m/s" },
      { tex: "y", key: "fundy_y", unit: "m" },
      { tex: String.raw`\omega`, key: "fundy_omega", unit: "1/s" },
      { tex: String.raw`\lambda`, key: "fundy_lambda", unit: "1/s" },
      { tex: "i", key: "fundy_i" },
      { tex: "g", key: "fundy_g", unit: "m/s²" },
      { tex: "h", key: "fundy_h", unit: "m" },
    ],
  },
});
