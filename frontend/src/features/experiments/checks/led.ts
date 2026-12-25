import { exhibitChecks } from "../check-types";
import cases from "./led.json";

export const CHECKS = exhibitChecks(cases, {
  line: {
    tex: String.raw`\begin{gathered} h = e\,\frac{\sum (f_i - \bar f)(U_i - \bar U)}{\sum (f_i - \bar f)^2} \\[4pt] h = 6.41 \cdot 10^{-34}\ \mathrm{J\,s} \end{gathered}`,
    symbols: [
      { tex: "h", key: "led_h", unit: "J·s" },
      { tex: "e", key: "led_e", unit: "C" },
      { tex: "f_i", key: "led_f", unit: "Hz" },
      { tex: "U_i", key: "led_U", unit: "V" },
      { tex: String.raw`\bar f,\ \bar U`, key: "led_bar" },
    ],
  },
  circuit: {
    tex: String.raw`\begin{gathered} h = e\,\frac{\sum (f_i - \bar f)(U_i - \bar U)}{\sum (f_i - \bar f)^2} \\[4pt] h = 5.79 \cdot 10^{-34}\ \mathrm{J\,s} \end{gathered}`,
    symbols: [
      { tex: "h", key: "led_h", unit: "J·s" },
      { tex: "e", key: "led_e", unit: "C" },
      { tex: "f_i", key: "led_f", unit: "Hz" },
      { tex: "U_i", key: "led_U", unit: "V" },
      { tex: String.raw`\bar f,\ \bar U`, key: "led_bar" },
    ],
  },
  green: {
    tex: String.raw`\begin{aligned} h_1 &= \frac{e\,U\,\lambda}{c} \\[4pt] &= \frac{2.85 \cdot 10^{-19}\,\mathrm{J} \cdot 568\,\mathrm{nm}}{2.998 \cdot 10^{8}\,\mathrm{m/s}} \end{aligned}`,
    symbols: [
      { tex: "h_1", key: "led_h1", unit: "J·s" },
      { tex: "e", key: "led_e", unit: "C" },
      { tex: "U", key: "led_U", unit: "V" },
      { tex: String.raw`\lambda`, key: "led_lambda", unit: "m" },
      { tex: "c", key: "led_c", unit: "m/s" },
    ],
  },
  mean: {
    tex: String.raw`\begin{gathered} \frac{1}{4} \sum_{i=1}^{4} \frac{e\,U_i\,\lambda_i}{c} \\[4pt] = \frac{5.32 + 5.29 + 5.40 + 5.90}{4} \end{gathered}`,
    symbols: [
      { tex: "e", key: "led_e", unit: "C" },
      { tex: "U_i", key: "led_U", unit: "V" },
      { tex: String.raw`\lambda_i`, key: "led_lambda", unit: "m" },
      { tex: "c", key: "led_c", unit: "m/s" },
    ],
  },
  width: {
    tex: String.raw`\Delta\lambda = \frac{1.8\,k T}{h c}\,\lambda^2`,
    symbols: [
      { tex: String.raw`\Delta\lambda`, key: "led_dlambda", unit: "m" },
      { tex: "k", key: "led_k", unit: "J/K" },
      { tex: "T", key: "led_T", unit: "K" },
      { tex: "h", key: "led_h", unit: "J·s" },
      { tex: "c", key: "led_c", unit: "m/s" },
      { tex: String.raw`\lambda`, key: "led_lambda", unit: "m" },
    ],
  },
  red: {
    tex: String.raw`1.63\ \mathrm{V} < U < 2.03\ \mathrm{V}`,
    symbols: [{ tex: "U", key: "led_Ur", unit: "V" }],
  },
});
