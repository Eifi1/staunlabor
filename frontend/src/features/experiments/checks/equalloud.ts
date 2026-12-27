import { exhibitChecks } from "../check-types";
import cases from "./equalloud.json";

const LEVEL = { tex: "L_f", key: "equalloud_Lf", unit: "dB" };
const PHON = { tex: "L_N", key: "equalloud_LN", unit: "phon" };
const THRESHOLD = { tex: "T_f", key: "equalloud_Tf", unit: "dB" };
const HELPER = { tex: "A", key: "equalloud_A" };
const WEIGHT = { tex: "W", key: "equalloud_W", unit: "dB" };
const PITCH = { tex: "f", key: "equalloud_f", unit: "Hz" };

export const CHECKS = exhibitChecks(cases, {
  contour: {
    tex: String.raw`\begin{gathered} L_f = \tfrac{10}{0.432} \lg A + 94 + 15.9 \\ A = 4.47 \cdot 10^{-3}\,(10 - 1.15) \\ {} + \left[0.4 \cdot 10^{\,(44.0 - 15.9)/10 - 9}\right]^{0.432} \end{gathered}`,
    symbols: [LEVEL, HELPER],
  },
  threshold: {
    tex: String.raw`L_f = T_f \;\Rightarrow\; L_N = 2.4`,
    symbols: [LEVEL, THRESHOLD, PHON],
  },
  weight: {
    tex: String.raw`\begin{gathered} W = 20 \lg R + 2.00 \\ R = \frac{12194^2 f^4}{(f^2 + 20.6^2)\,N} \\ {} \cdot \frac{1}{f^2 + 12194^2} \\ N^2 = (f^2 + 107.7^2) \\ {} \cdot (f^2 + 737.9^2) \end{gathered}`,
    symbols: [WEIGHT, { tex: "R", key: "equalloud_R" }, { tex: "N", key: "equalloud_N", unit: "Hz²" }, PITCH],
  },
  sixty: {
    tex: String.raw`L_f - 60 \approx -W`,
    symbols: [LEVEL, WEIGHT],
  },
  million: {
    tex: String.raw`\frac{P_f}{P} = 10^{\,(L_f - 40)/10}`,
    symbols: [{ tex: "P_f,\\ P", key: "equalloud_P", unit: "W/m²" }, LEVEL],
  },
  turned: {
    tex: String.raw`\begin{gathered} L_f(L_N) = L_f(80) - 30 \\ L_N \approx 30.7 \end{gathered}`,
    symbols: [LEVEL, PHON],
  },
});
