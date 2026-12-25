import { exhibitChecks } from "../check-types";
import cases from "./cochlea.json";

export const CHECKS = exhibitChecks(cases, {
  implant: {
    tex: String.raw`\begin{aligned} x &= L - 10\ \text{mm} = 25\ \text{mm} \\ f_0(x) &= 513\ \text{Hz} \end{aligned}`,
    symbols: [
      { tex: "x", key: "cochlea_x", unit: "mm" },
      { tex: "L", key: "cochlea_L", unit: "mm" },
      { tex: "f_0", key: "cochlea_f0", unit: "Hz" },
    ],
  },
  erb: {
    tex: String.raw`\begin{aligned} B &= 24.7\ \text{Hz} \cdot (4.37\,F + 1) \\ F &= 1 \end{aligned}`,
    symbols: [
      { tex: "B", key: "cochlea_B", unit: "Hz" },
      { tex: "F", key: "cochlea_F", unit: "kHz" },
    ],
  },
  octave: {
    tex: String.raw`\Delta x = \frac{L \log_{10} 2}{2.1}`,
    symbols: [
      { tex: String.raw`\Delta x`, key: "cochlea_dx", unit: "mm" },
      { tex: "L", key: "cochlea_L", unit: "mm" },
    ],
  },
  step: {
    tex: String.raw`\begin{aligned} n &= \frac{N}{L} \cdot \frac{\Delta f}{\left|\mathrm{d}f_0/\mathrm{d}x\right|} \\ \Delta f &= 3.6\ \text{Hz}, \quad N = 3500 \end{aligned}`,
    symbols: [
      { tex: "n", key: "cochlea_n" },
      { tex: "N", key: "cochlea_N" },
      { tex: "L", key: "cochlea_L", unit: "mm" },
      { tex: String.raw`\Delta f`, key: "cochlea_df", unit: "Hz" },
      { tex: "f_0", key: "cochlea_f0", unit: "Hz" },
      { tex: "x", key: "cochlea_x", unit: "mm" },
    ],
  },
  peak: {
    tex: String.raw`\begin{gathered} 2.1 \left(1 - \frac{x}{L}\right) \\ {} = \log_{10}\!\left(\frac{f}{165.4} + 0.88\right) \\ f = 2000 \end{gathered}`,
    symbols: [
      { tex: "x", key: "cochlea_x", unit: "mm" },
      { tex: "L", key: "cochlea_L", unit: "mm" },
      { tex: "f", key: "cochlea_f", unit: "Hz" },
    ],
  },
  periods: {
    tex: String.raw`\begin{aligned} m &= \frac{1}{2\pi} \left(\int_0^{x_m} \operatorname{Re} k \,\mathrm{d}x - \varphi\right) \\ \varphi &= \tfrac{3}{2} \left(\arg k(x_m) - \arg k(0)\right) \end{aligned}`,
    symbols: [
      { tex: "m", key: "cochlea_m" },
      { tex: "k", key: "cochlea_k", unit: "1/mm" },
      { tex: "x_m", key: "cochlea_xm", unit: "mm" },
      { tex: String.raw`\varphi`, key: "cochlea_phi" },
    ],
  },
});
