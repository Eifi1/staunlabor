import { exhibitChecks } from "../check-types";
import cases from "./shrew.json";

export const CHECKS = exhibitChecks(cases, {
  food: {
    tex: String.raw`\begin{aligned} \log(q + 1) &= 0.4773 \\ &\quad - 0.0141\,W \end{aligned}`,
    symbols: [
      { tex: "q", key: "shrew_q" },
      { tex: "W", key: "shrew_W", unit: "g" },
    ],
  },
  elephant: {
    tex: String.raw`m \le 150\ \mathrm{kg}`,
    symbols: [{ tex: "m", key: "shrew_m", unit: "kg" }],
  },
  mouse: {
    tex: String.raw`T_\mathrm{k} = 29\ {}^\circ\mathrm{C}`,
    symbols: [{ tex: String.raw`T_\mathrm{k}`, key: "shrew_Tk", unit: "°C" }],
  },
  loss: {
    tex: String.raw`\begin{gathered} \log c = 0.691 - 0.505\,\log W \\ V = c\,W\,(37\ {}^\circ\mathrm{C} - T_\mathrm{L}) \end{gathered}`,
    symbols: [
      { tex: "c", key: "shrew_c", unit: "cal/(g h °C)" },
      { tex: "W", key: "shrew_W", unit: "g" },
      { tex: "V", key: "shrew_V", unit: "cal/h" },
      { tex: String.raw`T_\mathrm{L}`, key: "shrew_TL", unit: "°C" },
    ],
  },
  fast: {
    tex: String.raw`t = \frac{f\,W\,e_\mathrm{F}}{V}`,
    symbols: [
      { tex: "t", key: "shrew_t", unit: "s" },
      { tex: "f", key: "shrew_f" },
      { tex: "W", key: "shrew_W", unit: "g" },
      { tex: String.raw`e_\mathrm{F}`, key: "shrew_eF", unit: "J/g" },
      { tex: "V", key: "shrew_V", unit: "W" },
    ],
  },
  crossing: {
    tex: String.raw`M_\mathrm{w} = \left(\frac{V_1}{3.4\ \mathrm{W}}\right)^{1/0.255}\,\mathrm{kg}`,
    symbols: [
      { tex: String.raw`M_\mathrm{w}`, key: "shrew_Mw", unit: "kg" },
      { tex: "V_1", key: "shrew_V1", unit: "W" },
    ],
  },
});
