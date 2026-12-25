import { exhibitChecks } from "../check-types";
import cases from "./moire.json";

export const CHECKS = exhibitChecks(cases, {
  rotated: {
    tex: String.raw`D = \frac{p/2}{\sin(\alpha/2)}`,
    symbols: [
      { tex: "D", key: "moire_D", unit: "mm" },
      { tex: "p", key: "moire_p", unit: "mm" },
      { tex: String.raw`\alpha`, key: "moire_alpha", unit: "°" },
    ],
  },
  parallel: {
    tex: String.raw`2d = \frac{p^2}{\delta p} + p`,
    symbols: [
      { tex: "2d", key: "moire_2d", unit: "mm" },
      { tex: "p", key: "moire_p", unit: "mm" },
      { tex: String.raw`\delta p`, key: "moire_dp", unit: "mm" },
    ],
  },
  speedup: {
    tex: String.raw`\frac{v_m}{v_r} = \frac{p_m}{p_r} = \frac{p_b}{p_b - p_r}`,
    symbols: [
      { tex: "v_m", key: "moire_vm", unit: "mm/s" },
      { tex: "v_r", key: "moire_vr", unit: "mm/s" },
      { tex: "p_m", key: "moire_pm", unit: "mm" },
      { tex: "p_b", key: "moire_pb", unit: "mm" },
      { tex: "p_r", key: "moire_pr", unit: "mm" },
    ],
  },
  inclined: {
    tex: String.raw`T_m = \frac{T_b T_r}{\sqrt{T_b^2 + T_r^2 - 2 T_b T_r \cos(\alpha_r - \alpha_b)}}, \qquad \alpha_m = \arctan\frac{T_b \sin\alpha_r - T_r \sin\alpha_b}{T_b \cos\alpha_r - T_r \cos\alpha_b}`,
    symbols: [
      { tex: "T_m", key: "moire_Tm", unit: "mm" },
      { tex: "T_b", key: "moire_Tb", unit: "mm" },
      { tex: "T_r", key: "moire_Tr", unit: "mm" },
      { tex: String.raw`\alpha_b`, key: "moire_ab", unit: "°" },
      { tex: String.raw`\alpha_r`, key: "moire_ar", unit: "°" },
      { tex: String.raw`\alpha_m`, key: "moire_am", unit: "°" },
    ],
  },
  beat: {
    tex: String.raw`f_3 = \frac{1 + \sin(Ax)\cos(Bx)}{2},\quad B = \frac{k_1 - k_2}{2}; \qquad f_{\mathrm{beat}} = f_1 - f_2 \;\Rightarrow\; \frac{1}{D} = \left|\frac{1}{a_1} - \frac{1}{a_2}\right|`,
    symbols: [
      { tex: "f_3", key: "moire_f3" },
      { tex: "k_1, k_2", key: "moire_k12", unit: "1/m" },
      { tex: "A, B", key: "moire_AB", unit: "1/m" },
      { tex: "x", key: "moire_x", unit: "m" },
      { tex: "f_1, f_2", key: "moire_f12", unit: "Hz" },
      { tex: String.raw`f_{\mathrm{beat}}`, key: "f_beat", unit: "Hz" },
      { tex: "D", key: "moire_D", unit: "mm" },
      { tex: "a_1, a_2", key: "moire_a12", unit: "mm" },
    ],
  },
});
