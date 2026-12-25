import { exhibitChecks } from "../check-types";
import cases from "./mri.json";

export const CHECKS = exhibitChecks(cases, {
  pitch: {
    tex: String.raw`\begin{gathered} f = 42.5781\ \text{MHz} \cdot 1.5 \\ = 63.867\ \text{MHz} \end{gathered}`,
    symbols: [{ tex: "f", key: "mri_f", unit: "MHz" }],
  },
  excess: {
    tex: String.raw`\begin{gathered} P = 10^6 \cdot \frac{1 - r}{1 + r} \\ r = e^{-hf/(kT)} \end{gathered}`,
    symbols: [
      { tex: "P", key: "mri_P" },
      { tex: "r", key: "mri_r" },
      { tex: "h", key: "mri_h", unit: "J·s" },
      { tex: "f", key: "mri_f", unit: "Hz" },
      { tex: "k", key: "mri_k", unit: "J/K" },
      { tex: "T", key: "mri_T", unit: "K" },
    ],
  },
  fan: {
    tex: String.raw`S = \frac{e^{-t/T_2}}{N} \sum_{i=1}^{N} \cos(2\pi\,\delta_i\,t)`,
    symbols: [
      { tex: "S", key: "mri_S" },
      { tex: "N", key: "mri_N" },
      { tex: String.raw`\delta_i`, key: "mri_d", unit: "Hz" },
      { tex: "t", key: "mri_t", unit: "ms" },
      { tex: "T_2", key: "mri_T2", unit: "ms" },
    ],
  },
  echo: {
    tex: String.raw`S = e^{-2\tau/T_2} = e^{-100/100}`,
    symbols: [
      { tex: "S", key: "mri_S" },
      { tex: String.raw`\tau`, key: "mri_tau", unit: "ms" },
      { tex: "T_2", key: "mri_T2", unit: "ms" },
    ],
  },
  half: {
    tex: String.raw`S = \tfrac{1}{2}\, e^{-2\tau/T_2} = \tfrac{1}{2}\, e^{-100/2200}`,
    symbols: [
      { tex: "S", key: "mri_S" },
      { tex: String.raw`\tau`, key: "mri_tau", unit: "ms" },
      { tex: "T_2", key: "mri_T2", unit: "ms" },
    ],
  },
  contrast: {
    tex: String.raw`H = \left(1 - e^{-T_R/T_1}\right) e^{-T_E/T_2}`,
    symbols: [
      { tex: "H", key: "mri_H" },
      { tex: "T_R", key: "mri_TR", unit: "ms" },
      { tex: "T_1", key: "mri_T1", unit: "ms" },
      { tex: "T_E", key: "mri_TE", unit: "ms" },
      { tex: "T_2", key: "mri_T2", unit: "ms" },
    ],
  },
});
