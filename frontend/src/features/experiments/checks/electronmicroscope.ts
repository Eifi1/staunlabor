import { exhibitChecks } from "../check-types";
import cases from "./electronmicroscope.json";

export const CHECKS = exhibitChecks(cases, {
  wave: {
    tex: String.raw`\lambda = \frac{h}{\sqrt{2\,m\,e\,U\left(1 + \dfrac{e\,U}{2\,m\,c^2}\right)}}`,
    symbols: [
      { tex: String.raw`\lambda`, key: "electronmicroscope_lambda", unit: "m" },
      { tex: "h", key: "electronmicroscope_h", unit: "J·s" },
      { tex: "m", key: "electronmicroscope_m", unit: "kg" },
      { tex: "e", key: "electronmicroscope_e", unit: "C" },
      { tex: "U", key: "electronmicroscope_U", unit: "V" },
      { tex: "c", key: "electronmicroscope_c", unit: "m/s" },
    ],
  },
  forecast: {
    tex: String.raw`\lambda = d\,\alpha = 0.22\ \text{nm} \cdot 0.02`,
    symbols: [
      { tex: String.raw`\lambda`, key: "electronmicroscope_lambda", unit: "nm" },
      { tex: "d", key: "electronmicroscope_d", unit: "nm" },
      { tex: String.raw`\alpha`, key: "electronmicroscope_alpha", unit: "rad" },
    ],
  },
  light: {
    tex: String.raw`d = \frac{0.61\,\lambda}{n \sin\alpha} = \frac{0.61 \cdot 500\ \text{nm}}{1.4}`,
    symbols: [
      { tex: "d", key: "electronmicroscope_d", unit: "nm" },
      { tex: String.raw`\lambda`, key: "electronmicroscope_lambda", unit: "nm" },
      { tex: "n", key: "electronmicroscope_n" },
      { tex: String.raw`\alpha`, key: "electronmicroscope_alpha", unit: "rad" },
    ],
  },
  round_lens: {
    tex: String.raw`d^{*} = 0.69\,\left(C_s\,\lambda^3\right)^{1/4}`,
    symbols: [
      { tex: "d^{*}", key: "electronmicroscope_dbest", unit: "m" },
      { tex: "C_s", key: "electronmicroscope_Cs", unit: "m" },
      { tex: String.raw`\lambda`, key: "electronmicroscope_lambda", unit: "m" },
    ],
  },
  opening: {
    tex: String.raw`\alpha^{*} = \left(\frac{0.61\,\lambda}{C_s}\right)^{1/4}`,
    symbols: [
      { tex: String.raw`\alpha^{*}`, key: "electronmicroscope_abest", unit: "rad" },
      { tex: String.raw`\lambda`, key: "electronmicroscope_lambda", unit: "m" },
      { tex: "C_s", key: "electronmicroscope_Cs", unit: "m" },
    ],
  },
  crossing: {
    tex: String.raw`d^{*} = \min_{\alpha}\, \max\!\left(\tfrac{0.61\,\lambda}{\alpha},\, C_s\,\alpha^3\right)`,
    symbols: [
      { tex: "d^{*}", key: "electronmicroscope_dbest", unit: "m" },
      { tex: String.raw`\alpha`, key: "electronmicroscope_alpha", unit: "rad" },
      { tex: String.raw`\lambda`, key: "electronmicroscope_lambda", unit: "m" },
      { tex: "C_s", key: "electronmicroscope_Cs", unit: "m" },
    ],
  },
});
