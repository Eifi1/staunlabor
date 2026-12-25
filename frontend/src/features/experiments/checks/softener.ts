import { exhibitChecks } from "../check-types";
import cases from "./softener.json";

export const CHECKS = exhibitChecks(cases, {
  sodium: {
    tex: String.raw`\begin{gathered} m = 4.6\ \frac{\text{mg/L}}{°\text{fH}} \cdot h \\ h = 30\ °\text{fH} \end{gathered}`,
    symbols: [
      { tex: "m", key: "softener_m", unit: "mg/L" },
      { tex: "h", key: "softener_h", unit: "°fH" },
    ],
  },
  brine: {
    tex: String.raw`\begin{aligned} \frac{y}{(1-y)^2} &= K\,\frac{Q}{C}\,\frac{x}{(1-x)^2} \\ K &= 3, \quad x = 0.01879 \\ Q &= 2\ \text{eq/L} \\ C &= 1.709\ \text{eq/L} \end{aligned}`,
    symbols: [
      { tex: "y", key: "softener_y" },
      { tex: "x", key: "softener_x" },
      { tex: "K", key: "softener_K" },
      { tex: "Q", key: "softener_Q", unit: "eq/L" },
      { tex: "C", key: "softener_C", unit: "eq/L" },
    ],
  },
  leak: {
    tex: String.raw`\begin{aligned} 0.0685 &= K\,\frac{Q}{C}\,\frac{x}{(1-x)^2} \\ C &= 0.12\ \text{eq/L} \\ r &= 6000\ \text{mg/L} \cdot x \end{aligned}`,
    symbols: [
      { tex: "x", key: "softener_x" },
      { tex: "K", key: "softener_K" },
      { tex: "Q", key: "softener_Q", unit: "eq/L" },
      { tex: "C", key: "softener_C", unit: "eq/L" },
      { tex: "r", key: "softener_r", unit: "mg/L" },
    ],
  },
  lasts: {
    tex: String.raw`\begin{aligned} L &= \frac{Q\,V}{2\,c} \\ Q &= 2\ \text{eq/L}, \quad V = 0.5\ \text{L} \\ c &= 3\ \text{mmol/L} \end{aligned}`,
    symbols: [
      { tex: "L", key: "softener_L", unit: "L" },
      { tex: "Q", key: "softener_Q", unit: "eq/L" },
      { tex: "V", key: "softener_V", unit: "L" },
      { tex: "c", key: "softener_c", unit: "mol/L" },
    ],
  },
  freed: {
    tex: String.raw`\begin{aligned} f &= T\,x + 1 - y(x) \\ \frac{\mathrm{d}y}{\mathrm{d}x} &= T = 1.71 \end{aligned}`,
    symbols: [
      { tex: "f", key: "softener_f" },
      { tex: "T", key: "softener_T" },
      { tex: "x", key: "softener_x" },
      { tex: "y", key: "softener_y" },
    ],
  },
});
