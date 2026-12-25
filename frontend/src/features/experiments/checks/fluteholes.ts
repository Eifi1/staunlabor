import { exhibitChecks, type CheckSymbol } from "../check-types";
import cases from "./fluteholes.json";

const F: CheckSymbol = { tex: "f", key: "fluteholes_f", unit: "Hz" };
const FORKED: CheckSymbol[] = [
  { tex: String.raw`\mu`, key: "fluteholes_mu" },
  { tex: "L", key: "fluteholes_L", unit: "m" },
  { tex: "h", key: "fluteholes_h", unit: "m" },
  { tex: String.raw`\alpha`, key: "fluteholes_alpha" },
  F,
  { tex: "v", key: "fluteholes_v", unit: "m/s" },
];
const JOLY = String.raw`\frac{L}{h} &= \frac{-\mu\,\sin\mu}{\sin(\mu\alpha)\,\sin(\mu(1 - \alpha))} \\ f &= \frac{\mu\,v}{2\pi L}`;

export const CHECKS = exhibitChecks(cases, {
  whole: {
    tex: String.raw`\begin{aligned} f &= \frac{v}{2\,(l + 0.6133\,a + m)} \\ l &= 383\ \text{mm} \\ a &= 10.465\ \text{mm} \\ m &= 57.0\ \text{mm} \\ v &= 350\ \text{m/s} \end{aligned}`,
    symbols: [
      F,
      { tex: "v", key: "fluteholes_v", unit: "m/s" },
      { tex: "l", key: "fluteholes_l", unit: "mm" },
      { tex: "a", key: "fluteholes_a", unit: "mm" },
      { tex: "m", key: "fluteholes_m", unit: "mm" },
    ],
  },
  drilled: {
    tex: String.raw`\begin{gathered} x = 305\ \text{mm} \\ f = \text{A}_4 = 440\ \text{Hz} \end{gathered}`,
    symbols: [{ tex: "x", key: "fluteholes_x", unit: "mm" }, F],
  },
  all_open: {
    tex: String.raw`f = \text{F}\sharp_5 = 440 \cdot 2^{9/12}\ \text{Hz}`,
    symbols: [F],
  },
  coltman: {
    tex: String.raw`\begin{aligned} C &= \tfrac{s}{2}\,\Big(\sqrt{1 + 4\,\tfrac{t_e}{s}\big(\tfrac{d_t}{d_h}\big)^{2}} - 1\Big) \\ f &= \frac{v}{2\,(x + m + C)} \\ x &= 305\ \text{mm}, \quad s = 84.4\ \text{mm} \\ t_e &= 9.42\ \text{mm} \\ d_t &= 20.93\ \text{mm} \\ d_h &= 8.73\ \text{mm} \end{aligned}`,
    symbols: [
      { tex: "C", key: "fluteholes_C", unit: "mm" },
      { tex: "s", key: "fluteholes_s", unit: "mm" },
      { tex: "t_e", key: "fluteholes_te", unit: "mm" },
      { tex: "d_t", key: "fluteholes_dt", unit: "mm" },
      { tex: "d_h", key: "fluteholes_dh", unit: "mm" },
      F,
      { tex: "v", key: "fluteholes_v", unit: "m/s" },
      { tex: "x", key: "fluteholes_x", unit: "mm" },
      { tex: "m", key: "fluteholes_m", unit: "mm" },
    ],
  },
  forked: {
    tex: String.raw`\begin{aligned} ${JOLY} \\ \pi &< \mu < 2\pi \end{aligned}`,
    symbols: FORKED,
  },
  forked_high: {
    tex: String.raw`\begin{aligned} ${JOLY} \\ 2\pi &< \mu < 3\pi \end{aligned}`,
    symbols: FORKED,
  },
});
