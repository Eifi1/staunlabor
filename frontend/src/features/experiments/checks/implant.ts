import { exhibitChecks } from "../check-types";
import cases from "./implant.json";

const PLACE = { tex: "x(f)", key: "implant_x" };
const PITCH = { tex: "f", key: "implant_f", unit: "Hz" };

export const CHECKS = exhibitChecks(cases, {
  wide: {
    tex: String.raw`\begin{gathered} \Delta = \tfrac{35\ \text{mm}}{4} \\ {} \cdot \bigl(x(8000) - x(100)\bigr) \\[4pt] x(f) = \tfrac{1}{2.1} \log_{10}\!\left(\tfrac{f}{165.4} + 0.88\right) \end{gathered}`,
    symbols: [{ tex: String.raw`\Delta`, key: "implant_Delta", unit: "mm" }, PLACE, PITCH],
  },
  ear: {
    tex: String.raw`n = 21.4 \log_{10}\frac{1 + 4.37 \cdot 8}{1 + 4.37 \cdot 0.1}`,
    symbols: [{ tex: "n", key: "implant_n" }],
  },
  sixth: {
    tex: String.raw`\begin{aligned} f &= 523.25\ \text{Hz} \cdot 2^{9/12} \\ &= 880\ \text{Hz} \end{aligned}`,
    symbols: [PITCH],
  },
  changes: {
    tex: String.raw`\begin{gathered} k = \left\lfloor 20\,\frac{x(f) - x(100)}{x(8000) - x(100)} \right\rfloor \\[4pt] 5,\,7,\,8,\,7,\,7,\,6,\,6,\,5 \end{gathered}`,
    symbols: [{ tex: "k", key: "implant_k" }, PLACE, PITCH],
  },
  off: {
    tex: String.raw`\delta = 12 \log_2\frac{767.4\ \text{Hz}}{523.3\ \text{Hz}}`,
    symbols: [{ tex: String.raw`\delta`, key: "implant_delta" }],
  },
  power: {
    tex: String.raw`p = \frac{\int_0^T s_2(t)^2\,\mathrm{d}t}{\int_0^T s(t)^2\,\mathrm{d}t}`,
    symbols: [
      { tex: "p", key: "implant_p" },
      { tex: "s_2(t)", key: "implant_s2" },
      { tex: "s(t)", key: "implant_s" },
      { tex: "T", key: "implant_T", unit: "s" },
    ],
  },
});
