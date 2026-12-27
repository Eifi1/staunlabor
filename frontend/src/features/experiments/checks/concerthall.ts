import { exhibitChecks } from "../check-types";
import cases from "./concerthall.json";

const DISTANCE = { tex: "r", key: "concerthall_r", unit: "m" };
const REVERB = { tex: "T", key: "concerthall_T", unit: "s" };
const VOLUME = { tex: "V", key: "concerthall_V", unit: "m³" };
const STRENGTH = { tex: "G", key: "concerthall_G", unit: "dB" };
const LG = { tex: String.raw`\lg`, key: "concerthall_lg" };
const SPEED = { tex: "c", key: "concerthall_c", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  albert: {
    tex: String.raw`\begin{gathered} \frac{100}{r^2} + \frac{31200\, T}{V}\, e^{-0.04\, r/T} = 1 \\ r = 17\ \mathrm{m} \end{gathered}`,
    symbols: [DISTANCE, REVERB, VOLUME],
  },
  forty: {
    tex: String.raw`\begin{aligned} G = {}& 10 \lg\!\biggl(\frac{100}{r^2} \\ & + 2.08\, e^{-0.02\, r}\biggr) \\ \approx {}& 0\ \mathrm{dB} \end{aligned}`,
    symbols: [STRENGTH, DISTANCE, LG],
  },
  decay: {
    tex: String.raw`N(0) - N(0.33\ \mathrm{s}) \approx 10\ \mathrm{dB}`,
    symbols: [{ tex: "N", key: "concerthall_N", unit: "dB" }],
  },
  clarity: {
    tex: String.raw`C_{80} = 10 \lg \frac{d + e_r}{l}`,
    symbols: [
      { tex: "C_{80}", key: "concerthall_C80", unit: "dB" },
      { tex: "d", key: "concerthall_d" },
      { tex: "e_r", key: "concerthall_er" },
      { tex: "l", key: "concerthall_l" },
      LG,
    ],
  },
  ceiling: {
    tex: String.raw`\begin{aligned} t &= \frac{\sqrt{r^2 + (2h)^2} - r}{c} \\ &= \frac{29 - 20}{343}\ \mathrm{s} \end{aligned}`,
    symbols: [
      { tex: "t", key: "concerthall_t", unit: "s" },
      DISTANCE,
      { tex: "h", key: "concerthall_h", unit: "m" },
      SPEED,
    ],
  },
  ellipse: {
    tex: String.raw`\begin{aligned} b &= \sqrt{a^2 - \left(\tfrac r2\right)^2} \\ a &= \tfrac12 \left(r + c \cdot 0.08\ \mathrm{s}\right) \end{aligned}`,
    symbols: [
      { tex: "b", key: "concerthall_b", unit: "m" },
      { tex: "a", key: "concerthall_a", unit: "m" },
      DISTANCE,
      SPEED,
    ],
  },
});
