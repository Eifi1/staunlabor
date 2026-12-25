import { exhibitChecks } from "../check-types";
import cases from "./tubelight.json";

const LINE = String.raw`\lambda`;

export const CHECKS = exhibitChecks(cases, {
  frequency: {
    tex: String.raw`f = \frac{E}{h} = \frac{c}{\lambda}`,
    symbols: [
      { tex: "f", key: "tubelight_f", unit: "THz" },
      { tex: "E", key: "tubelight_E", unit: "eV" },
      { tex: "h", key: "tubelight_h", unit: "eV·s" },
      { tex: "c", key: "tubelight_c", unit: "m/s" },
      { tex: LINE, key: "tubelight_lambda", unit: "nm" },
    ],
  },
  stokes: {
    tex: String.raw`\frac{\bar E_\mathrm{L}}{\bar E_\mathrm{UV}} = 0.45`,
    symbols: [
      { tex: String.raw`\bar E_\mathrm{L}`, key: "tubelight_El", unit: "eV" },
      { tex: String.raw`\bar E_\mathrm{UV}`, key: "tubelight_Euv", unit: "eV" },
    ],
  },
  output: {
    tex: String.raw`\Phi = K\,P \sum_\lambda a_\lambda\,V(\lambda)`,
    symbols: [
      { tex: String.raw`\Phi`, key: "tubelight_Phi", unit: "lm" },
      { tex: "K", key: "tubelight_K", unit: "lm/W" },
      { tex: "P", key: "tubelight_P", unit: "W" },
      { tex: String.raw`a_\lambda`, key: "tubelight_a" },
      { tex: String.raw`V(\lambda)`, key: "tubelight_V" },
    ],
  },
  optimum: {
    tex: String.raw`(1 - e^{-n})\,e^{-b\,n} \to \max`,
    symbols: [
      { tex: "n", key: "tubelight_n" },
      { tex: "b", key: "tubelight_b" },
    ],
  },
  colour: {
    tex: String.raw`x = \frac{X}{X + Y + Z}`,
    symbols: [
      { tex: "x", key: "tubelight_x" },
      { tex: "X, Y, Z", key: "tubelight_XYZ" },
    ],
  },
  red: {
    tex: String.raw`\begin{aligned} s &= \Bigl(s_1\tfrac{\lambda_1}{\lambda_\mathrm{r}} + s_2\tfrac{\lambda_2}{\lambda_\mathrm{r}}\Bigr)\,\eta\,g\,d + s_0\,d \\ g &= 1 - e^{-n}, \quad d = e^{-b\,n} \end{aligned}`,
    symbols: [
      { tex: "s", key: "tubelight_s" },
      { tex: "s_1, s_2", key: "tubelight_s12" },
      { tex: "s_0", key: "tubelight_s0" },
      { tex: String.raw`\lambda_1, \lambda_2`, key: "tubelight_l12", unit: "nm" },
      { tex: String.raw`\lambda_\mathrm{r}`, key: "tubelight_lr", unit: "nm" },
      { tex: String.raw`\eta`, key: "tubelight_eta" },
      { tex: "g", key: "tubelight_g" },
      { tex: "d", key: "tubelight_d" },
      { tex: "n", key: "tubelight_n" },
      { tex: "b", key: "tubelight_b" },
    ],
  },
});
