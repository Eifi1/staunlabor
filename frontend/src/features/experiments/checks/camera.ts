import { exhibitChecks } from "../check-types";
import cases from "./camera.json";

export const CHECKS = exhibitChecks(cases, {
  table: {
    tex: String.raw`\begin{gathered} s_\text{far} = \frac{s\,(H - f)}{H - s} \\ H - f = \frac{85^2}{8 \cdot 0.025}\ \text{mm} \end{gathered}`,
    symbols: [
      { tex: String.raw`s_\text{far}`, key: "camera_far", unit: "m" },
      { tex: "s", key: "camera_s", unit: "m" },
      { tex: "H", key: "camera_H", unit: "m" },
      { tex: "f", key: "camera_f", unit: "mm" },
    ],
  },
  macro: {
    tex: String.raw`\begin{gathered} T = s_\text{far} - s_\text{near} \\ c = \frac{43.27\ \text{mm}}{1500} \end{gathered}`,
    symbols: [
      { tex: "T", key: "camera_T", unit: "cm" },
      { tex: String.raw`s_\text{far},\, s_\text{near}`, key: "camera_limits", unit: "m" },
      { tex: "c", key: "camera_c", unit: "mm" },
    ],
  },
  hyperfocal: {
    tex: String.raw`H = \frac{f^2}{N\,c} + f = \frac{50^2}{8 \cdot 0.03} + 50 = 10\,467\ \text{mm}`,
    symbols: [
      { tex: "H", key: "camera_H", unit: "m" },
      { tex: "f", key: "camera_f", unit: "mm" },
      { tex: "N", key: "camera_N" },
      { tex: "c", key: "camera_c", unit: "mm" },
    ],
  },
  lamps: {
    tex: String.raw`b = \frac{|d - s|}{d}\,\frac{f^2}{N\,(s - f)} = \frac{28}{30} \cdot \frac{85^2}{2 \cdot 1915}`,
    symbols: [
      { tex: "b", key: "camera_b", unit: "mm" },
      { tex: "d", key: "camera_d", unit: "mm" },
      { tex: "s", key: "camera_s", unit: "mm" },
      { tex: "f", key: "camera_f", unit: "mm" },
      { tex: "N", key: "camera_N" },
    ],
  },
  pinhole: {
    tex: String.raw`A = \sqrt{2.44\,f\,\lambda} = \sqrt{2.44 \cdot 50 \cdot 0.00055}\ \text{mm}`,
    symbols: [
      { tex: "A", key: "camera_A", unit: "mm" },
      { tex: "f", key: "camera_v", unit: "mm" },
      { tex: String.raw`\lambda`, key: "camera_lambda", unit: "mm" },
    ],
  },
  phone: {
    tex: String.raw`N_\text{large} = 6\,N_\text{phone} = 6 \cdot 1.41`,
    symbols: [
      { tex: String.raw`N_\text{large}`, key: "camera_large" },
      { tex: String.raw`N_\text{phone}`, key: "camera_phone" },
    ],
  },
});
