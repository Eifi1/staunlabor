import { exhibitChecks } from "../check-types";
import cases from "./sleep.json";

export const CHECKS = exhibitChecks(cases, {
  sleepiest: {
    tex: String.raw`M(t) = S(t) - H(t) \ \to\ \max, \qquad 5 \le t \le 7`,
    symbols: [
      { tex: "M", key: "sleep_M" },
      { tex: "S", key: "sleep_S" },
      { tex: "H", key: "sleep_H" },
      { tex: "t", key: "sleep_hour", unit: "h" },
    ],
  },
  morning: {
    tex: String.raw`\frac{D(24\,\text{h})}{D(16\,\text{h})} \approx \frac{1}{2}`,
    symbols: [{ tex: "D", key: "sleep_D", unit: "h" }],
  },
  evening: {
    tex: String.raw`D(36\,\text{h}) = \frac{672\,\text{min}}{60\,\text{min/h}}`,
    symbols: [{ tex: "D", key: "sleep_D", unit: "h" }],
  },
  engineers: {
    tex: String.raw`D_{\text{N}} - D_{\text{T}} = 3.3\ \text{h}`,
    symbols: [
      { tex: String.raw`D_{\text{N}}`, key: "sleep_DN", unit: "h" },
      { tex: String.raw`D_{\text{T}}`, key: "sleep_DT", unit: "h" },
    ],
  },
  clockless: {
    tex: String.raw`T = 18.18\,\ln\frac{1 - 0.17}{1 - 0.67} + 4.2\,\ln\frac{0.67}{0.17}`,
    symbols: [{ tex: "T", key: "sleep_T", unit: "h" }],
  },
  usual: {
    tex: String.raw`L(w) = H(b)\,e^{-(w-b)/\tau_s}, \qquad 1 - H(b) = \bigl(1 - L(w)\bigr)\,e^{-(24\,\text{h}-w+b)/\tau_w}`,
    symbols: [
      { tex: "b, w", key: "sleep_bw", unit: "h" },
      { tex: "H, L", key: "sleep_HL" },
      { tex: String.raw`\tau_w, \tau_s`, key: "sleep_taus", unit: "h" },
    ],
  },
});
