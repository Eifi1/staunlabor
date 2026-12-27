import { exhibitChecks } from "../check-types";
import cases from "./fuse.json";

export const CHECKS = exhibitChecks(cases, {
  preece: {
    tex: String.raw`\begin{gathered} I_0 = 10244 \cdot d^{\,3/2}, \\[0.4em] d = \tfrac{0.5}{25.4}\ \text{in} \end{gathered}`,
    symbols: [
      { tex: "I_0", key: "fuse_I0", unit: "A" },
      { tex: "d", key: "fuse_d_inch", unit: "in" },
    ],
  },
  onderdonk: {
    tex: String.raw`\begin{gathered} t = 0.0346\left(\frac{A}{I}\right)^2, \\[0.4em] A = 304\ \text{mil}^2, \quad I = 1000\ \text{A} \end{gathered}`,
    symbols: [
      { tex: "t", key: "fuse_t", unit: "s" },
      { tex: "A", key: "fuse_A_mil", unit: "mil²" },
      { tex: "I", key: "fuse_I", unit: "A" },
    ],
  },
  second: {
    tex: String.raw`\begin{gathered} t = \left(\frac{j\,S}{I}\right)^2 \cdot 1\ \text{s}, \\[0.4em] j = 150\ \text{A/mm}^2 \end{gathered}`,
    symbols: [
      { tex: "t", key: "fuse_t_cable", unit: "s" },
      { tex: "j", key: "fuse_j", unit: "A/mm²" },
      { tex: "S", key: "fuse_S", unit: "mm²" },
      { tex: "I", key: "fuse_I", unit: "A" },
    ],
  },
  sixteen: {
    tex: String.raw`\frac{t_2}{t_1} = \left(\frac{A_2}{A_1}\right)^2 = 4^2`,
    symbols: [
      { tex: "t_1, t_2", key: "fuse_t12", unit: "s" },
      { tex: "A_1, A_2", key: "fuse_A12", unit: "mm²" },
    ],
  },
  lasting: {
    tex: String.raw`\begin{gathered} I = I_Z\sqrt{\frac{140}{40}\cdot\frac{1 + 50\,\alpha}{1 + 140\,\alpha}}, \\[0.4em] I_Z = 19.5\ \text{A} \end{gathered}`,
    symbols: [
      { tex: "I", key: "fuse_I_hold", unit: "A" },
      { tex: "I_Z", key: "fuse_IZ", unit: "A" },
      { tex: String.raw`\alpha`, key: "fuse_alpha", unit: "1/K" },
    ],
  },
  double: {
    tex: String.raw`\begin{gathered} t = \int_0^{\vartheta_S} \frac{C\,\text{d}\vartheta}{P(\vartheta)}, \\[0.4em] P = I^2 R\,(1 + \alpha\vartheta) - G\,\vartheta \end{gathered}`,
    symbols: [
      { tex: "t", key: "fuse_t", unit: "s" },
      { tex: String.raw`\vartheta`, key: "fuse_theta", unit: "K" },
      { tex: String.raw`\vartheta_S`, key: "fuse_theta_melt", unit: "K" },
      { tex: "C", key: "fuse_C", unit: "J/(K·m)" },
      { tex: "P", key: "fuse_P", unit: "W/m" },
      { tex: "I", key: "fuse_I", unit: "A" },
      { tex: "R", key: "fuse_R", unit: "Ω/m" },
      { tex: "G", key: "fuse_G", unit: "W/(K·m)" },
      { tex: String.raw`\alpha`, key: "fuse_alpha", unit: "1/K" },
    ],
  },
});
