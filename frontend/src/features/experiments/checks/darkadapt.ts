import { exhibitChecks } from "../check-types";
import cases from "./darkadapt.json";

const TIME = { tex: "t", key: "darkadapt_t", unit: "min" };

export const CHECKS = exhibitChecks(cases, {
  slope: {
    tex: String.raw`s = \tfrac{\lg T(14\ \text{min})\, -\, \lg T(20\ \text{min})}{6\ \text{min}}`,
    symbols: [
      { tex: "s", key: "darkadapt_s", unit: "1/min" },
      { tex: "T", key: "darkadapt_T" },
    ],
  },
  takeover: {
    tex: String.raw`T_\mathrm{s}(t) = T_\mathrm{z}`,
    symbols: [
      { tex: String.raw`T_\mathrm{s}`, key: "darkadapt_Ts" },
      { tex: String.raw`T_\mathrm{z}`, key: "darkadapt_Tz" },
      TIME,
    ],
  },
  all_six: {
    tex: String.raw`T(t) = \frac{L_6}{L_0} = \frac{3\cdot10^{-5}}{10^{-5}}`,
    symbols: [
      { tex: "T", key: "darkadapt_T" },
      TIME,
      { tex: "L_6", key: "darkadapt_L6", unit: "cd/m²" },
      { tex: "L_0", key: "darkadapt_L0", unit: "cd/m²" },
    ],
  },
  fifth: {
    tex: String.raw`\begin{aligned} t &= \frac{(1 - O) + K\ln(1/O)}{(1 + K)\,v} \\ &= \frac{0.8 + 0.17\ln 5}{1.17 \cdot 0.094}\ \text{min} \end{aligned}`,
    symbols: [
      TIME,
      { tex: "O", key: "darkadapt_O" },
      { tex: "K", key: "darkadapt_K" },
      { tex: "v", key: "darkadapt_v", unit: "1/min" },
    ],
  },
  flash: {
    tex: String.raw`\begin{gathered} O = 1 - e^{-H/Q}, \\ H = 10^{4.7}\ \text{Td·s} \end{gathered}`,
    symbols: [
      { tex: "O", key: "darkadapt_O" },
      { tex: "H", key: "darkadapt_H", unit: "Td·s" },
      { tex: "Q", key: "darkadapt_Q", unit: "Td·s" },
    ],
  },
  red_lamp: {
    tex: String.raw`\begin{aligned} I &= R\,L\,\frac{\pi d^2}{4}, \\ R &= \frac{1.151}{73.081} \end{aligned}`,
    symbols: [
      { tex: "I", key: "darkadapt_I", unit: "Td" },
      { tex: "R", key: "darkadapt_R" },
      { tex: "L", key: "darkadapt_L", unit: "cd/m²" },
      { tex: "d", key: "darkadapt_d", unit: "mm" },
    ],
  },
});
