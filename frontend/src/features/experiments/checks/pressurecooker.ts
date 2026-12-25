import { exhibitChecks } from "../check-types";
import cases from "./pressurecooker.json";

const tables = String.raw`\ln\frac{p}{p_\text{c}} &= \frac{T_\text{c}}{T}\,\bigl(-7.8595\,\tau \\ &\quad + 1.8441\,\tau^{1.5} \\ &\quad - 11.7866\,\tau^3 \\ &\quad + 22.6807\,\tau^{3.5} \\ &\quad - 15.9619\,\tau^4 \\ &\quad + 1.8012\,\tau^{7.5}\bigr) \\ \tau &= 1 - \frac{T}{T_\text{c}}`;
const steam = [
  { tex: "p", key: "pressurecooker_p", unit: "Pa" },
  { tex: String.raw`p_\text{c}`, key: "pressurecooker_pc", unit: "Pa" },
  { tex: "T", key: "pressurecooker_T", unit: "K" },
  { tex: String.raw`T_\text{c}`, key: "pressurecooker_Tc", unit: "K" },
  { tex: String.raw`\tau`, key: "pressurecooker_tau" },
];
const softening = [
  { tex: "x", key: "pressurecooker_x" },
  { tex: "t", key: "pressurecooker_t", unit: "min" },
  { tex: "T(t')", key: "pressurecooker_Tt", unit: "K" },
];

export const CHECKS = exhibitChecks(cases, {
  locked: { tex: String.raw`\begin{aligned} ${tables} \\ p &= 201\,325\ \text{Pa} \end{aligned}`, symbols: steam },
  summit: { tex: String.raw`\begin{aligned} ${tables} \\ p &= 55\,438\ \text{Pa} \end{aligned}`, symbols: steam },
  above: { tex: String.raw`\begin{aligned} ${tables} \\ p &= 155\,438\ \text{Pa} \end{aligned}`, symbols: steam },
  chemistry: {
    tex: String.raw`\begin{aligned} f &= \exp\left(\frac{17\,400}{T_0} - \frac{17\,400}{T_1}\right) \\ T_0 &= 373.15\ \text{K} \\ T_1 &= 393.78\ \text{K} \end{aligned}`,
    symbols: [
      { tex: "f", key: "pressurecooker_f" },
      { tex: "T_0", key: "pressurecooker_T0", unit: "K" },
      { tex: "T_1", key: "pressurecooker_T1", unit: "K" },
    ],
  },
  cube: {
    tex: String.raw`\begin{gathered} -\ln(1 - x) = \\ 7.49 \cdot 10^{19} \int_0^{t} e^{-17\,400/T(t')}\,\mathrm{d}t' \\ x = 0.9 \end{gathered}`,
    symbols: softening,
  },
  steps: {
    tex: String.raw`\begin{aligned} T &= T_\text{w} + (T_\text{s} - T_\text{w}) \\ &\quad \cdot u(X)\,u(0)^2 \\ u(X) &= 1 - \sum_{n=0}^{\infty} (-1)^n\,\Big( \\ &\quad \operatorname{erfc}\tfrac{(2n+1)A - X}{2\sqrt{a t}} \\ &\quad + \operatorname{erfc}\tfrac{(2n+1)A + X}{2\sqrt{a t}}\Big) \end{aligned}`,
    symbols: [
      { tex: "T", key: "pressurecooker_Tp", unit: "°C" },
      { tex: String.raw`T_\text{w}`, key: "pressurecooker_Tw", unit: "°C" },
      { tex: String.raw`T_\text{s}`, key: "pressurecooker_Ts", unit: "°C" },
      { tex: "u", key: "pressurecooker_u" },
      { tex: "X", key: "pressurecooker_X", unit: "cm" },
      { tex: "A", key: "pressurecooker_A", unit: "cm" },
      { tex: "a", key: "pressurecooker_a", unit: "cm²/min" },
      { tex: "t", key: "pressurecooker_t", unit: "min" },
      { tex: "n", key: "pressurecooker_n" },
    ],
  },
});
