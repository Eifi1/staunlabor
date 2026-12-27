import { exhibitChecks } from "../check-types";
import cases from "./harddisk.json";

export const CHECKS = exhibitChecks(cases, {
  average: {
    tex: String.raw`\bar t_\text{S} = 8.9\ \text{ms}`,
    symbols: [{ tex: String.raw`\bar t_\text{S}`, key: "harddisk_swing_mean", unit: "ms" }],
  },
  half: {
    tex: String.raw`\frac{t_\text{F}(100\,\%)}{t_\text{F}(50\,\%)} \approx 1.2`,
    symbols: [{ tex: String.raw`t_\text{F}`, key: "harddisk_find", unit: "ms" }],
  },
  middle: {
    tex: String.raw`\frac{t_\text{S}(w) + T}{T} = 2.47`,
    symbols: [
      { tex: String.raw`t_\text{S}`, key: "harddisk_swing", unit: "ms" },
      { tex: "w", key: "harddisk_way" },
      { tex: "T", key: "harddisk_turn", unit: "ms" },
    ],
  },
  bit: {
    tex: String.raw`b = \frac{\pi \cdot 91\ \text{mm}}{2937 \cdot 512 \cdot 8}`,
    symbols: [{ tex: "b", key: "harddisk_bit", unit: "nm" }],
  },
  spacing: {
    tex: String.raw`\begin{gathered} \frac{A}{A_0} = 10^{-L/20}, \\[0.4em] L = 54.6\,\frac{h}{\lambda} \end{gathered}`,
    symbols: [
      { tex: "A", key: "harddisk_A" },
      { tex: "A_0", key: "harddisk_A0" },
      { tex: "L", key: "harddisk_L", unit: "dB" },
      { tex: "h", key: "harddisk_h", unit: "nm" },
      { tex: String.raw`\lambda`, key: "harddisk_lambda", unit: "nm" },
    ],
  },
  pieces: {
    tex: String.raw`\begin{gathered} t = n\left(\bar t_\text{S} + \frac{T}{2}\right) + t_\text{L}, \\[0.4em] \bar t_\text{S} = \int_0^1 p(w)\,t_\text{S}(w)\,\text{d}w \end{gathered}`,
    symbols: [
      { tex: "t", key: "harddisk_total", unit: "s" },
      { tex: "n", key: "harddisk_n" },
      { tex: String.raw`\bar t_\text{S}`, key: "harddisk_swing_mean", unit: "ms" },
      { tex: "T", key: "harddisk_turn", unit: "ms" },
      { tex: String.raw`t_\text{L}`, key: "harddisk_read", unit: "ms" },
      { tex: "p", key: "harddisk_p" },
      { tex: "w", key: "harddisk_way" },
      { tex: String.raw`t_\text{S}`, key: "harddisk_swing", unit: "ms" },
    ],
  },
});
