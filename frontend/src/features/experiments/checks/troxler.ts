import { exhibitChecks } from "../check-types";
import cases from "./troxler.json";

export const CHECKS = exhibitChecks(cases, {
  study: {
    tex: String.raw`\begin{gathered} T = t_0 + \frac{e^{f g} - 1}{f} - g \\ f = 0.89\ \text{s}^{-1}, \quad g = 2.05\ \text{s} \end{gathered}`,
    symbols: [
      { tex: "T", key: "troxler_T", unit: "s" },
      { tex: "t_0", key: "troxler_t0", unit: "s" },
      { tex: "f", key: "troxler_f", unit: "1/s" },
      { tex: "g", key: "troxler_g", unit: "s" },
    ],
  },
  near: {
    tex: String.raw`\begin{gathered} g = \tau \ln(k\,q) - s\,(d - 4°) \\ s = 0.079\ \text{s}/°, \quad d = 2° \end{gathered}`,
    symbols: [
      { tex: "g", key: "troxler_g", unit: "s" },
      { tex: String.raw`\tau`, key: "troxler_tau", unit: "s" },
      { tex: "k", key: "troxler_k" },
      { tex: "q", key: "troxler_q" },
      { tex: "s", key: "troxler_s", unit: "s/°" },
      { tex: "d", key: "troxler_d", unit: "°" },
    ],
  },
  still: {
    tex: String.raw`t_0 = \tau \ln k = 6\ \text{s} \cdot \ln 3`,
    symbols: [
      { tex: "t_0", key: "troxler_t0", unit: "s" },
      { tex: String.raw`\tau`, key: "troxler_tau", unit: "s" },
      { tex: "k", key: "troxler_k" },
    ],
  },
  jump: {
    tex: String.raw`q = \frac{a}{w} = \frac{0.375°}{1.5°}`,
    symbols: [
      { tex: "q", key: "troxler_q" },
      { tex: "a", key: "troxler_a", unit: "°" },
      { tex: "w", key: "troxler_w", unit: "°" },
    ],
  },
  limit: {
    tex: String.raw`\begin{gathered} k\,\frac{a}{w^*} = 1 \\ w^* = k\,a = 3 \cdot 0.375° \end{gathered}`,
    symbols: [
      { tex: "w^*", key: "troxler_wstar", unit: "°" },
      { tex: "k", key: "troxler_k" },
      { tex: "a", key: "troxler_a", unit: "°" },
    ],
  },
  wait: {
    tex: String.raw`\begin{gathered} p = e^{-f g}, \quad N = \frac{1}{p} - 1 \\ m = \frac{1}{f} - \frac{g\,p}{1 - p} \\ T = N\,m + t_0 \end{gathered}`,
    symbols: [
      { tex: "p", key: "troxler_p" },
      { tex: "N", key: "troxler_N" },
      { tex: "m", key: "troxler_m", unit: "s" },
      { tex: "f", key: "troxler_f", unit: "1/s" },
      { tex: "g", key: "troxler_g", unit: "s" },
      { tex: "T", key: "troxler_T", unit: "s" },
      { tex: "t_0", key: "troxler_t0", unit: "s" },
    ],
  },
});
