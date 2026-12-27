import { exhibitChecks } from "../check-types";
import cases from "./speedyvoice.json";

export const CHECKS = exhibitChecks(cases, {
  tape: {
    tex: String.raw`\begin{aligned} f' &= r\,f_0 \\ r &= 2, \quad f_0 = 120\ \text{Hz} \end{aligned}`,
    symbols: [
      { tex: "f'", key: "speedyvoice_fp", unit: "Hz" },
      { tex: "r", key: "speedyvoice_r" },
      { tex: "f_0", key: "speedyvoice_f0", unit: "Hz" },
    ],
  },
  quarter: {
    tex: String.raw`\begin{aligned} T' &= \frac{T}{r}, \quad r = \frac{20}{15} \\ T &= 1.25\ \text{s} \end{aligned}`,
    symbols: [
      { tex: "T'", key: "speedyvoice_Tp", unit: "s" },
      { tex: "T", key: "speedyvoice_T", unit: "s" },
      { tex: "r", key: "speedyvoice_r" },
    ],
  },
  kept: {
    tex: String.raw`f' = f_0 = 120\ \text{Hz}`,
    symbols: [
      { tex: "f'", key: "speedyvoice_fp", unit: "Hz" },
      { tex: "f_0", key: "speedyvoice_f0", unit: "Hz" },
    ],
  },
  seam: {
    tex: String.raw`\begin{aligned} A &= \left|\tfrac12 + \tfrac12 e^{2\pi i n}\right| \\ n &= (r - 1)\,H\,f_0 \\ r &= 2, \quad H = 15\ \text{ms} \end{aligned}`,
    symbols: [
      { tex: "A", key: "speedyvoice_A" },
      { tex: "n", key: "speedyvoice_n" },
      { tex: "r", key: "speedyvoice_r" },
      { tex: "H", key: "speedyvoice_H", unit: "s" },
      { tex: "f_0", key: "speedyvoice_f0", unit: "Hz" },
    ],
  },
  hum: {
    tex: String.raw`\begin{aligned} f &= r\,h\,f_0 - \frac{j}{H} \\ &= (3h - j) \cdot 80\ \text{Hz} \end{aligned}`,
    symbols: [
      { tex: "f", key: "speedyvoice_f", unit: "Hz" },
      { tex: "r", key: "speedyvoice_r" },
      { tex: "h", key: "speedyvoice_h" },
      { tex: "f_0", key: "speedyvoice_f0", unit: "Hz" },
      { tex: "j", key: "speedyvoice_j" },
      { tex: "H", key: "speedyvoice_H", unit: "s" },
    ],
  },
  enough: {
    tex: String.raw`\Delta = \frac{1}{2 f_0}, \quad f_0 = 90\ \text{Hz}`,
    symbols: [
      { tex: String.raw`\Delta`, key: "speedyvoice_Delta", unit: "s" },
      { tex: "f_0", key: "speedyvoice_f0", unit: "Hz" },
    ],
  },
});
