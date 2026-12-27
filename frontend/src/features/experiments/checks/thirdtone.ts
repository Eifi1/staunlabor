import { exhibitChecks } from "../check-types";
import cases from "./thirdtone.json";

const LOWER = { tex: "f_1", key: "thirdtone_f1", unit: "Hz" };
const UPPER = { tex: "f_2", key: "thirdtone_f2", unit: "Hz" };
const DIFFERENCE = { tex: "f_D", key: "thirdtone_fD", unit: "Hz" };
const PLAYED = { tex: "L", key: "thirdtone_L", unit: "dB" };
const THIRD = { tex: "L_D", key: "thirdtone_LD", unit: "dB" };

export const CHECKS = exhibitChecks(cases, {
  piano_third: {
    tex: String.raw`\begin{aligned} f_D &= f_2 - f_1 \\ &= 1109 - 880 \end{aligned}`,
    symbols: [DIFFERENCE, LOWER, UPPER],
  },
  out_of_tune: {
    tex: String.raw`\begin{aligned} c &= 1200\,\log_2\frac{f_D}{220\ \text{Hz}} \\ f_D &= 880\,(2^{1/3} - 1)\ \text{Hz} \end{aligned}`,
    symbols: [{ tex: "c", key: "thirdtone_c", unit: "ct" }, DIFFERENCE],
  },
  cubic: {
    tex: String.raw`\begin{aligned} f_K &= 2f_1 - f_2 \\ &= 2\cdot 1000 - 1200 \end{aligned}`,
    symbols: [{ tex: "f_K", key: "thirdtone_fK", unit: "Hz" }, LOWER, UPPER],
  },
  heard_from: {
    tex: String.raw`\begin{gathered} 0 = 2L - 100 + 20\,\log_{10} 0.15 \\ L = 58.2\ \text{dB} \end{gathered}`,
    symbols: [PLAYED],
  },
  two_for_one: {
    tex: String.raw`\Delta L_D = 2\,\Delta L = 2\cdot 10\ \text{dB}`,
    symbols: [THIRD, PLAYED],
  },
  squared: {
    tex: String.raw`\begin{aligned} q &= \frac{2a}{A\,T}\int_0^T x^2\cos\frac{2\pi t}{T}\,\mathrm{d}t \\ aA &= 0.15\cdot 10^{-20/20} \end{aligned}`,
    symbols: [
      { tex: "q", key: "thirdtone_q" },
      { tex: "x", key: "thirdtone_x" },
      { tex: "a", key: "thirdtone_a" },
      { tex: "A", key: "thirdtone_A" },
      { tex: "T", key: "thirdtone_T", unit: "s" },
      { tex: "t", key: "thirdtone_t", unit: "s" },
    ],
  },
});
