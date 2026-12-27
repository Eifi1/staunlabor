import { exhibitChecks } from "../check-types";
import cases from "./wirelesscharge.json";

export const CHECKS = exhibitChecks(cases, {
  turns: {
    tex: String.raw`\begin{gathered} M = \frac{\mu_0}{4\pi} \oint\!\!\oint \frac{\mathrm{d}\boldsymbol{l}_1 \cdot \mathrm{d}\boldsymbol{l}_2}{s} \\[4pt] r = 60.96\ \text{cm}, \quad z = 38.1\ \text{cm} \\ d = 121.158\ \text{cm} \end{gathered}`,
    symbols: [
      { tex: "M", key: "wirelesscharge_M", unit: "H" },
      { tex: String.raw`\mu_0`, key: "wirelesscharge_mu0", unit: "N/A²" },
      { tex: String.raw`\boldsymbol{l}_1, \boldsymbol{l}_2`, key: "wirelesscharge_l", unit: "m" },
      { tex: "s", key: "wirelesscharge_s", unit: "m" },
      { tex: "r", key: "wirelesscharge_r", unit: "m" },
      { tex: "z", key: "wirelesscharge_z", unit: "m" },
      { tex: "d", key: "wirelesscharge_d", unit: "m" },
    ],
  },
  share: {
    tex: String.raw`\begin{gathered} \eta = \frac{U^2}{\left(1 + \sqrt{1 + U^2}\right)^2} \\[4pt] U = |k|\,Q = 10.35 \end{gathered}`,
    symbols: [
      { tex: String.raw`\eta`, key: "wirelesscharge_eta" },
      { tex: "U", key: "wirelesscharge_U" },
      { tex: "k", key: "wirelesscharge_k" },
      { tex: "Q", key: "wirelesscharge_Q" },
    ],
  },
  coils: {
    tex: String.raw`\begin{gathered} k = \frac{1}{L} \sum_{i,j} M_{ij} \\[4pt] z = 10\ \text{mm}, \quad d = 15\ \text{mm} \end{gathered}`,
    symbols: [
      { tex: "k", key: "wirelesscharge_k" },
      { tex: "L", key: "wirelesscharge_L", unit: "H" },
      { tex: "M_{ij}", key: "wirelesscharge_Mij", unit: "H" },
      { tex: "z", key: "wirelesscharge_z", unit: "m" },
      { tex: "d", key: "wirelesscharge_d", unit: "m" },
    ],
  },
  bare: {
    tex: String.raw`\begin{gathered} I_2^2 = \left|\frac{\omega M\,I_1}{R + R_L + \mathrm{i}\,\omega L}\right|^2 \\[4pt] \eta = \max_{R_L} \frac{I_2^2\,R_L}{I_1^2\,R + I_2^2\,(R + R_L)} \end{gathered}`,
    symbols: [
      { tex: "I_2", key: "wirelesscharge_I2", unit: "A" },
      { tex: String.raw`\omega`, key: "wirelesscharge_omega", unit: "1/s" },
      { tex: "M", key: "wirelesscharge_M", unit: "H" },
      { tex: "I_1", key: "wirelesscharge_I1", unit: "A" },
      { tex: "R", key: "wirelesscharge_R", unit: "Ω" },
      { tex: "R_L", key: "wirelesscharge_RL", unit: "Ω" },
      { tex: "L", key: "wirelesscharge_L", unit: "H" },
      { tex: String.raw`\eta`, key: "wirelesscharge_eta" },
    ],
  },
  measured: {
    tex: String.raw`\begin{gathered} z = 5\ \text{mm} \cdot \frac{40}{30} = 6.7\ \text{mm} \\[4pt] d = 0, \quad k = 0.43 \end{gathered}`,
    symbols: [
      { tex: "z", key: "wirelesscharge_z", unit: "m" },
      { tex: "d", key: "wirelesscharge_d", unit: "m" },
      { tex: "k", key: "wirelesscharge_k" },
    ],
  },
});
