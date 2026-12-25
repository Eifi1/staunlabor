import { exhibitChecks } from "../check-types";
import cases from "./wobble.json";

export const CHECKS = exhibitChecks(cases, {
  pegasi: {
    tex: String.raw`K = \sqrt[3]{\frac{2\pi G}{P}}\;\frac{m\,\sin i}{(M + m)^{2/3}}`,
    symbols: [
      { tex: "K", key: "wobble_K", unit: "m/s" },
      { tex: "G", key: "wobble_G", unit: "m³/(kg·s²)" },
      { tex: "P", key: "wobble_P", unit: "s" },
      { tex: "m", key: "wobble_m", unit: "kg" },
      { tex: "M", key: "wobble_M", unit: "kg" },
      { tex: "i", key: "wobble_i", unit: "°" },
    ],
  },
  jupiter: {
    tex: String.raw`\begin{aligned} K = \sqrt[3]{\frac{2\pi G}{P}}\;&\frac{m\,\sin i}{(M + m)^{2/3}} \\ \cdot\;&\frac{1}{\sqrt{1 - e^2}} \end{aligned}`,
    symbols: [
      { tex: "K", key: "wobble_K", unit: "m/s" },
      { tex: "G", key: "wobble_G", unit: "m³/(kg·s²)" },
      { tex: "P", key: "wobble_P", unit: "s" },
      { tex: "m", key: "wobble_m", unit: "kg" },
      { tex: "M", key: "wobble_M", unit: "kg" },
      { tex: "i", key: "wobble_i", unit: "°" },
      { tex: "e", key: "wobble_e" },
    ],
  },
  earth: {
    tex: String.raw`\begin{aligned} K = \sqrt[3]{\frac{2\pi G}{P}}\;&\frac{m\,\sin i}{(M + m)^{2/3}} \\ \cdot\;&\frac{1}{\sqrt{1 - e^2}} \end{aligned}`,
    symbols: [
      { tex: "K", key: "wobble_K", unit: "m/s" },
      { tex: "G", key: "wobble_G", unit: "m³/(kg·s²)" },
      { tex: "P", key: "wobble_P", unit: "s" },
      { tex: "m", key: "wobble_m", unit: "kg" },
      { tex: "M", key: "wobble_M", unit: "kg" },
      { tex: "i", key: "wobble_i", unit: "°" },
      { tex: "e", key: "wobble_e" },
    ],
  },
  drawn: {
    tex: String.raw`\begin{aligned} K = \sqrt[3]{\frac{2\pi G}{P}}\;&\frac{m\,\sin i}{(M + m)^{2/3}} \\ \cdot\;&\frac{1}{\sqrt{1 - e^2}} \end{aligned}`,
    symbols: [
      { tex: "K", key: "wobble_K", unit: "m/s" },
      { tex: "G", key: "wobble_G", unit: "m³/(kg·s²)" },
      { tex: "P", key: "wobble_P", unit: "s" },
      { tex: "m", key: "wobble_m", unit: "kg" },
      { tex: "M", key: "wobble_M", unit: "kg" },
      { tex: "i", key: "wobble_i", unit: "°" },
      { tex: "e", key: "wobble_e" },
    ],
  },
  least: {
    tex: String.raw`m\,\sin i \approx K\,\sqrt[3]{\frac{P\,M^2}{2\pi G}}`,
    symbols: [
      { tex: "m", key: "wobble_m", unit: "kg" },
      { tex: "i", key: "wobble_i", unit: "°" },
      { tex: "K", key: "wobble_K", unit: "m/s" },
      { tex: "P", key: "wobble_P", unit: "s" },
      { tex: "M", key: "wobble_M", unit: "kg" },
      { tex: "G", key: "wobble_G", unit: "m³/(kg·s²)" },
    ],
  },
  circle: {
    tex: String.raw`r_* = \frac{K\,P}{2\pi\,\sin i}`,
    symbols: [
      { tex: "r_*", key: "wobble_r", unit: "m" },
      { tex: "K", key: "wobble_K", unit: "m/s" },
      { tex: "P", key: "wobble_P", unit: "s" },
      { tex: "i", key: "wobble_i", unit: "°" },
    ],
  },
});
