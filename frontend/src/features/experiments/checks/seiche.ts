import { exhibitChecks } from "../check-types";
import cases from "./seiche.json";

const T = { tex: "T", key: "seiche_T", unit: "s" };
const L = { tex: "L", key: "seiche_L", unit: "m" };
const G = { tex: "g", key: "seiche_g", unit: "m/s²" };
const H = { tex: "h", key: "seiche_h", unit: "m" };
const LENGTHS = { tex: "L_1,\\, L_2", key: "seiche_L1", unit: "m" };
const SPEEDS = { tex: "c_1,\\, c_2", key: "seiche_c1", unit: "m/s" };

export const CHECKS = exhibitChecks(cases, {
  even: {
    tex: String.raw`T = \frac{2L}{\sqrt{g h}}`,
    symbols: [T, L, G, H],
  },
  second: {
    tex: String.raw`T_2 = \frac{L}{\sqrt{g h}}`,
    symbols: [{ tex: "T_2", key: "seiche_T2", unit: "s" }, L, G, H],
  },
  basins: {
    tex: String.raw`T = 2\left(\frac{L_1}{c_1} + \frac{L_2}{c_2}\right)`,
    symbols: [T, LENGTHS, SPEEDS],
  },
  erie: {
    tex: String.raw`S = \frac{\kappa\,U^2}{g\,h}\,L`,
    symbols: [
      { tex: "S", key: "seiche_S", unit: "m" },
      { tex: String.raw`\kappa`, key: "seiche_kappa" },
      { tex: "U", key: "seiche_U", unit: "m/s" },
      G,
      H,
      L,
    ],
  },
  matched: {
    tex: String.raw`\begin{gathered} c_1 b_1 \tan\frac{\omega L_1}{c_1} \\ {} + c_2 b_2 \tan\frac{\omega L_2}{c_2} = 0 \end{gathered}`,
    symbols: [
      LENGTHS,
      SPEEDS,
      { tex: "b_1,\\, b_2", key: "seiche_b1", unit: "m" },
      { tex: String.raw`\omega`, key: "seiche_omega1", unit: "1/s" },
    ],
  },
  fading: {
    tex: String.raw`\begin{gathered} \frac{\mathrm{d}a}{\mathrm{d}t} = \frac{\pi h}{L}\,u \\ \frac{\mathrm{d}u}{\mathrm{d}t} = -\frac{\pi g}{L}\,a - \lambda u \end{gathered}`,
    symbols: [
      { tex: "a", key: "seiche_a", unit: "m" },
      { tex: "u", key: "seiche_um", unit: "m/s" },
      H,
      L,
      G,
      { tex: String.raw`\lambda`, key: "seiche_lambda", unit: "1/s" },
    ],
  },
});
